import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger } from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Report Generator - Creates monitoring reports in various formats
 */
export class ReportGenerator {
  constructor(config) {
    this.config = config;
    this.reportsDir = path.join(__dirname, '..', 'reports');
  }

  /**
   * Ensure reports directory exists
   */
  async ensureReportsDir() {
    try {
      await fs.mkdir(this.reportsDir, { recursive: true });
    } catch (error) {
      logger.error('Failed to create reports directory:', error);
    }
  }

  /**
   * Generate report in specified format
   */
  async generate(format = 'json', data) {
    await this.ensureReportsDir();

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    let filename, content;

    switch (format.toLowerCase()) {
      case 'json':
        filename = `report-${timestamp}.json`;
        content = this.generateJSON(data);
        break;
      case 'html':
        filename = `report-${timestamp}.html`;
        content = this.generateHTML(data);
        break;
      case 'text':
      case 'txt':
        filename = `report-${timestamp}.txt`;
        content = this.generateText(data);
        break;
      case 'csv':
        filename = `report-${timestamp}.csv`;
        content = this.generateCSV(data);
        break;
      case 'markdown':
      case 'md':
        filename = `report-${timestamp}.md`;
        content = this.generateMarkdown(data);
        break;
      default:
        throw new Error(`Unsupported report format: ${format}`);
    }

    const filepath = path.join(this.reportsDir, filename);
    await fs.writeFile(filepath, content);

    logger.info(`Report generated: ${filepath}`);
    return { path: filepath, format, timestamp };
  }

  /**
   * Generate JSON report
   */
  generateJSON(data) {
    const report = {
      generated: new Date().toISOString(),
      summary: this.generateSummary(data.stats),
      endpoints: data.stats,
      latestResults: data.results
    };

    return JSON.stringify(report, null, 2);
  }

  /**
   * Generate HTML report
   */
  generateHTML(data) {
    const summary = this.generateSummary(data.stats);

    const endpointRows = data.stats.map(stat => {
      const statusColor = stat.lastStatus === 'up' ? '#28a745' : 
                         stat.lastStatus === 'down' ? '#dc3545' : '#6c757d';
      
      const statusEmoji = stat.lastStatus === 'up' ? '🟢' : 
                         stat.lastStatus === 'down' ? '🔴' : '⚪';

      return `
        <tr>
          <td><strong>${stat.name}</strong></td>
          <td style="color: ${statusColor};">${statusEmoji} ${stat.lastStatus.toUpperCase()}</td>
          <td>${stat.uptime.toFixed(2)}%</td>
          <td>${stat.avgResponseTime}ms</td>
          <td>${stat.successfulChecks}/${stat.totalChecks}</td>
          <td>${stat.lastCheck ? new Date(stat.lastCheck).toLocaleString() : 'Never'}</td>
        </tr>
      `;
    }).join('');

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>API Sentinel Report</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
            line-height: 1.6;
            color: #333;
            background: #f5f5f5;
            padding: 20px;
          }
          .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          h1 { color: #2c3e50; margin-bottom: 10px; }
          .subtitle { color: #7f8c8d; margin-bottom: 30px; }
          .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
          .summary-card { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px; }
          .summary-card.success { background: linear-gradient(135deg, #56ab2f 0%, #a8e063 100%); }
          .summary-card.warning { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }
          .summary-card h3 { font-size: 14px; opacity: 0.9; margin-bottom: 10px; }
          .summary-card .value { font-size: 32px; font-weight: bold; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background: #34495e; color: white; padding: 12px; text-align: left; font-weight: 600; }
          td { padding: 12px; border-bottom: 1px solid #ecf0f1; }
          tr:hover { background: #f8f9fa; }
          .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ecf0f1; text-align: center; color: #7f8c8d; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>📊 API Sentinel Report</h1>
          <p class="subtitle">Generated: ${new Date().toLocaleString()}</p>
          
          <div class="summary">
            <div class="summary-card">
              <h3>Total Endpoints</h3>
              <div class="value">${summary.totalEndpoints}</div>
            </div>
            <div class="summary-card success">
              <h3>Endpoints Up</h3>
              <div class="value">${summary.endpointsUp}</div>
            </div>
            <div class="summary-card warning">
              <h3>Endpoints Down</h3>
              <div class="value">${summary.endpointsDown}</div>
            </div>
            <div class="summary-card">
              <h3>Average Uptime</h3>
              <div class="value">${summary.averageUptime.toFixed(1)}%</div>
            </div>
          </div>

          <h2>Endpoint Status</h2>
          <table>
            <thead>
              <tr>
                <th>Endpoint</th>
                <th>Status</th>
                <th>Uptime</th>
                <th>Avg Response Time</th>
                <th>Checks</th>
                <th>Last Check</th>
              </tr>
            </thead>
            <tbody>
              ${endpointRows}
            </tbody>
          </table>

          <div class="footer">
            <p>API Sentinel - Automated API Monitoring System</p>
            <p>Visit <a href="https://github.com/jarvisvsentinel/api-sentinel">GitHub</a> for more information</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generate plain text report
   */
  generateText(data) {
    const summary = this.generateSummary(data.stats);
    
    let report = '═'.repeat(70) + '\n';
    report += '  API SENTINEL REPORT\n';
    report += '═'.repeat(70) + '\n\n';
    report += `Generated: ${new Date().toLocaleString()}\n\n`;
    
    report += 'SUMMARY\n';
    report += '─'.repeat(70) + '\n';
    report += `Total Endpoints:    ${summary.totalEndpoints}\n`;
    report += `Endpoints Up:       ${summary.endpointsUp}\n`;
    report += `Endpoints Down:     ${summary.endpointsDown}\n`;
    report += `Average Uptime:     ${summary.averageUptime.toFixed(2)}%\n`;
    report += `Avg Response Time:  ${summary.averageResponseTime.toFixed(0)}ms\n\n`;

    report += 'ENDPOINT DETAILS\n';
    report += '─'.repeat(70) + '\n\n';

    data.stats.forEach(stat => {
      const statusEmoji = stat.lastStatus === 'up' ? '🟢' : 
                         stat.lastStatus === 'down' ? '🔴' : '⚪';
      
      report += `${statusEmoji} ${stat.name}\n`;
      report += `   Status:          ${stat.lastStatus.toUpperCase()}\n`;
      report += `   Uptime:          ${stat.uptime.toFixed(2)}%\n`;
      report += `   Avg Response:    ${stat.avgResponseTime}ms\n`;
      report += `   Checks:          ${stat.successfulChecks} success / ${stat.failedChecks} failed (${stat.totalChecks} total)\n`;
      report += `   Last Check:      ${stat.lastCheck ? new Date(stat.lastCheck).toLocaleString() : 'Never'}\n\n`;
    });

    report += '═'.repeat(70) + '\n';
    
    return report;
  }

  /**
   * Generate CSV report
   */
  generateCSV(data) {
    let csv = 'Endpoint,Status,Uptime,Avg Response Time (ms),Successful Checks,Failed Checks,Total Checks,Last Check\n';
    
    data.stats.forEach(stat => {
      csv += `"${stat.name}",`;
      csv += `${stat.lastStatus},`;
      csv += `${stat.uptime.toFixed(2)},`;
      csv += `${stat.avgResponseTime},`;
      csv += `${stat.successfulChecks},`;
      csv += `${stat.failedChecks},`;
      csv += `${stat.totalChecks},`;
      csv += `${stat.lastCheck ? new Date(stat.lastCheck).toISOString() : ''}\n`;
    });

    return csv;
  }

  /**
   * Generate Markdown report
   */
  generateMarkdown(data) {
    const summary = this.generateSummary(data.stats);
    
    let md = '# 📊 API Sentinel Report\n\n';
    md += `**Generated:** ${new Date().toLocaleString()}\n\n`;
    
    md += '## Summary\n\n';
    md += `| Metric | Value |\n`;
    md += `|--------|-------|\n`;
    md += `| Total Endpoints | ${summary.totalEndpoints} |\n`;
    md += `| Endpoints Up | ${summary.endpointsUp} 🟢 |\n`;
    md += `| Endpoints Down | ${summary.endpointsDown} 🔴 |\n`;
    md += `| Average Uptime | ${summary.averageUptime.toFixed(2)}% |\n`;
    md += `| Average Response Time | ${summary.averageResponseTime.toFixed(0)}ms |\n\n`;

    md += '## Endpoint Status\n\n';
    md += '| Endpoint | Status | Uptime | Avg Response | Checks | Last Check |\n';
    md += '|----------|--------|--------|--------------|--------|------------|\n';

    data.stats.forEach(stat => {
      const statusEmoji = stat.lastStatus === 'up' ? '🟢' : 
                         stat.lastStatus === 'down' ? '🔴' : '⚪';
      
      md += `| ${stat.name} | ${statusEmoji} ${stat.lastStatus.toUpperCase()} | `;
      md += `${stat.uptime.toFixed(2)}% | ${stat.avgResponseTime}ms | `;
      md += `${stat.successfulChecks}/${stat.totalChecks} | `;
      md += `${stat.lastCheck ? new Date(stat.lastCheck).toLocaleString() : 'Never'} |\n`;
    });

    md += '\n---\n\n';
    md += '*Generated by API Sentinel - Automated API Monitoring System*\n';

    return md;
  }

  /**
   * Generate summary statistics
   */
  generateSummary(stats) {
    const totalEndpoints = stats.length;
    const endpointsUp = stats.filter(s => s.lastStatus === 'up').length;
    const endpointsDown = stats.filter(s => s.lastStatus === 'down').length;
    
    const totalUptime = stats.reduce((sum, s) => sum + s.uptime, 0);
    const averageUptime = totalEndpoints > 0 ? totalUptime / totalEndpoints : 0;

    const totalResponseTime = stats.reduce((sum, s) => sum + s.avgResponseTime, 0);
    const averageResponseTime = totalEndpoints > 0 ? totalResponseTime / totalEndpoints : 0;

    return {
      totalEndpoints,
      endpointsUp,
      endpointsDown,
      averageUptime,
      averageResponseTime
    };
  }
}
