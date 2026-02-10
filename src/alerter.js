import nodemailer from 'nodemailer';
import axios from 'axios';
import { logger } from './logger.js';

/**
 * Alert Manager - Handles notifications when issues are detected
 */
export class AlertManager {
  constructor(config) {
    this.config = config;
    this.alertChannels = config.alerts || {};
    this.alertHistory = new Map();
    this.cooldownPeriod = config.alertCooldown || 300000; // 5 minutes default
    
    // Initialize email transporter if configured
    if (this.alertChannels.email && this.alertChannels.email.enabled) {
      try {
        this.emailTransporter = nodemailer.createTransporter(this.alertChannels.email.smtp);
      } catch (error) {
        logger.warn('Failed to initialize email transporter:', error.message);
      }
    }
  }

  /**
   * Send alert through all configured channels
   */
  async sendAlert(type, data) {
    const alertKey = `${data.endpoint.name}-${type}`;
    
    // Check if we're in cooldown period for this alert
    if (this.isInCooldown(alertKey)) {
      logger.debug(`Alert cooldown active for ${alertKey}, skipping`);
      return;
    }

    const alert = this.buildAlert(type, data);
    const results = [];

    // Send through all enabled channels
    if (this.alertChannels.email && this.alertChannels.email.enabled) {
      results.push(await this.sendEmailAlert(alert));
    }

    if (this.alertChannels.webhook && this.alertChannels.webhook.enabled) {
      results.push(await this.sendWebhookAlert(alert));
    }

    if (this.alertChannels.slack && this.alertChannels.slack.enabled) {
      results.push(await this.sendSlackAlert(alert));
    }

    if (this.alertChannels.telegram && this.alertChannels.telegram.enabled) {
      results.push(await this.sendTelegramAlert(alert));
    }

    if (this.alertChannels.console !== false) {
      this.logConsoleAlert(alert);
    }

    // Record alert timestamp for cooldown
    this.alertHistory.set(alertKey, Date.now());

    return results;
  }

  /**
   * Build alert object with all relevant information
   */
  buildAlert(type, data) {
    const endpoint = data.endpoint;
    const stats = data.stats;

    let severity = 'info';
    let title = '';
    let message = '';

    switch (type) {
      case 'failure':
        severity = 'error';
        title = `🔴 ${endpoint.name} is DOWN`;
        message = `Endpoint: ${endpoint.url}\n`;
        message += `Status: ${data.response?.status || 'Error'}\n`;
        message += `Response Time: ${data.responseTime}ms\n`;
        message += `Reason: ${data.reason || data.error?.message || 'Unknown'}\n`;
        message += `Uptime: ${stats.uptime.toFixed(2)}%\n`;
        message += `Failed Checks: ${stats.failedChecks}/${stats.totalChecks}`;
        break;

      case 'recovery':
        severity = 'success';
        title = `🟢 ${endpoint.name} has RECOVERED`;
        message = `Endpoint: ${endpoint.url}\n`;
        message += `Status: ${data.response?.status}\n`;
        message += `Response Time: ${data.responseTime}ms\n`;
        message += `Uptime: ${stats.uptime.toFixed(2)}%`;
        break;

      case 'slow':
        severity = 'warning';
        title = `🟡 ${endpoint.name} is SLOW`;
        message = `Endpoint: ${endpoint.url}\n`;
        message += `Response Time: ${data.responseTime}ms\n`;
        message += `Threshold: ${endpoint.maxResponseTime}ms\n`;
        message += `Average: ${stats.avgResponseTime}ms`;
        break;

      case 'degraded':
        severity = 'warning';
        title = `🟡 ${endpoint.name} is DEGRADED`;
        message = `Endpoint: ${endpoint.url}\n`;
        message += `Uptime: ${stats.uptime.toFixed(2)}%\n`;
        message += `Recent Failures: ${stats.failedChecks}`;
        break;
    }

    return {
      type,
      severity,
      title,
      message,
      timestamp: new Date().toISOString(),
      endpoint: {
        name: endpoint.name,
        url: endpoint.url,
        method: endpoint.method || 'GET'
      },
      data,
      stats
    };
  }

  /**
   * Send email alert
   */
  async sendEmailAlert(alert) {
    try {
      const config = this.alertChannels.email;
      
      const mailOptions = {
        from: config.from,
        to: config.to,
        subject: `[API Sentinel] ${alert.title}`,
        text: alert.message,
        html: this.buildEmailHTML(alert)
      };

      const info = await this.emailTransporter.sendMail(mailOptions);
      logger.info(`Email alert sent: ${info.messageId}`);
      return { channel: 'email', success: true, messageId: info.messageId };
    } catch (error) {
      logger.error('Failed to send email alert:', error);
      return { channel: 'email', success: false, error: error.message };
    }
  }

  /**
   * Build HTML email template
   */
  buildEmailHTML(alert) {
    const severityColors = {
      error: '#dc3545',
      warning: '#ffc107',
      success: '#28a745',
      info: '#17a2b8'
    };

    const color = severityColors[alert.severity] || '#6c757d';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: ${color}; color: white; padding: 20px; border-radius: 5px 5px 0 0; }
          .content { background: #f8f9fa; padding: 20px; border: 1px solid #dee2e6; }
          .footer { background: #e9ecef; padding: 10px; text-align: center; font-size: 12px; color: #6c757d; }
          .stat { margin: 10px 0; padding: 10px; background: white; border-left: 3px solid ${color}; }
          pre { background: #fff; padding: 10px; border: 1px solid #ddd; overflow-x: auto; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h2>${alert.title}</h2>
            <p>${alert.timestamp}</p>
          </div>
          <div class="content">
            <pre>${alert.message}</pre>
            ${alert.data.error ? `<div class="stat"><strong>Error:</strong> ${alert.data.error.message || alert.data.error}</div>` : ''}
          </div>
          <div class="footer">
            <p>API Sentinel - Automated API Monitoring</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Send webhook alert
   */
  async sendWebhookAlert(alert) {
    try {
      const config = this.alertChannels.webhook;
      
      const response = await axios.post(config.url, {
        ...alert,
        source: 'api-sentinel'
      }, {
        headers: config.headers || {},
        timeout: 10000
      });

      logger.info(`Webhook alert sent to ${config.url}`);
      return { channel: 'webhook', success: true, status: response.status };
    } catch (error) {
      logger.error('Failed to send webhook alert:', error);
      return { channel: 'webhook', success: false, error: error.message };
    }
  }

  /**
   * Send Slack alert
   */
  async sendSlackAlert(alert) {
    try {
      const config = this.alertChannels.slack;
      
      const severityColors = {
        error: 'danger',
        warning: 'warning',
        success: 'good',
        info: '#17a2b8'
      };

      const payload = {
        text: alert.title,
        attachments: [{
          color: severityColors[alert.severity],
          text: alert.message,
          ts: Math.floor(Date.now() / 1000)
        }]
      };

      const response = await axios.post(config.webhookUrl, payload, {
        timeout: 10000
      });

      logger.info('Slack alert sent');
      return { channel: 'slack', success: true, status: response.status };
    } catch (error) {
      logger.error('Failed to send Slack alert:', error);
      return { channel: 'slack', success: false, error: error.message };
    }
  }

  /**
   * Send Telegram alert
   */
  async sendTelegramAlert(alert) {
    try {
      const config = this.alertChannels.telegram;
      
      const severityEmoji = {
        error: '🔴',
        warning: '🟡',
        success: '🟢',
        info: '🔵'
      };

      const text = `${severityEmoji[alert.severity]} *${alert.title}*\n\n${alert.message}`;

      const response = await axios.post(
        `https://api.telegram.org/bot${config.botToken}/sendMessage`,
        {
          chat_id: config.chatId,
          text: text,
          parse_mode: 'Markdown'
        },
        { timeout: 10000 }
      );

      logger.info('Telegram alert sent');
      return { channel: 'telegram', success: true };
    } catch (error) {
      logger.error('Failed to send Telegram alert:', error);
      return { channel: 'telegram', success: false, error: error.message };
    }
  }

  /**
   * Log alert to console
   */
  logConsoleAlert(alert) {
    const separator = '='.repeat(60);
    console.log('\n' + separator);
    console.log(`ALERT: ${alert.title}`);
    console.log(`Severity: ${alert.severity.toUpperCase()}`);
    console.log(`Time: ${alert.timestamp}`);
    console.log(separator);
    console.log(alert.message);
    console.log(separator + '\n');
  }

  /**
   * Check if alert is in cooldown period
   */
  isInCooldown(alertKey) {
    const lastAlert = this.alertHistory.get(alertKey);
    if (!lastAlert) {
      return false;
    }
    
    const timeSinceLastAlert = Date.now() - lastAlert;
    return timeSinceLastAlert < this.cooldownPeriod;
  }

  /**
   * Clear alert cooldown for specific endpoint
   */
  clearCooldown(endpointName) {
    for (const key of this.alertHistory.keys()) {
      if (key.startsWith(endpointName)) {
        this.alertHistory.delete(key);
      }
    }
  }

  /**
   * Get alert history
   */
  getHistory() {
    const history = [];
    for (const [key, timestamp] of this.alertHistory.entries()) {
      history.push({ key, timestamp: new Date(timestamp) });
    }
    return history;
  }
}
