import fs from 'fs/promises';
import path from 'path';
import { logger } from './logger.js';

/**
 * Load and validate configuration
 */
export async function loadConfig(configPath) {
  try {
    const absolutePath = path.resolve(configPath);
    const configContent = await fs.readFile(absolutePath, 'utf-8');
    const config = JSON.parse(configContent);

    // Validate configuration
    validateConfig(config);

    // Process environment variables in config
    processEnvVars(config);

    logger.info(`Configuration loaded from ${absolutePath}`);
    return config;
  } catch (error) {
    if (error.code === 'ENOENT') {
      logger.error(`Configuration file not found: ${configPath}`);
      throw new Error(`Configuration file not found: ${configPath}`);
    }
    throw error;
  }
}

/**
 * Validate configuration structure
 */
function validateConfig(config) {
  // Check required fields
  if (!config.endpoints || !Array.isArray(config.endpoints)) {
    throw new Error('Configuration must have "endpoints" array');
  }

  if (config.endpoints.length === 0) {
    throw new Error('At least one endpoint must be configured');
  }

  // Validate each endpoint
  config.endpoints.forEach((endpoint, index) => {
    if (!endpoint.name) {
      throw new Error(`Endpoint at index ${index} missing required field: name`);
    }
    if (!endpoint.url) {
      throw new Error(`Endpoint "${endpoint.name}" missing required field: url`);
    }

    // Validate URL format
    try {
      new URL(endpoint.url);
    } catch (error) {
      throw new Error(`Endpoint "${endpoint.name}" has invalid URL: ${endpoint.url}`);
    }

    // Validate method if specified
    if (endpoint.method) {
      const validMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];
      if (!validMethods.includes(endpoint.method.toUpperCase())) {
        throw new Error(`Endpoint "${endpoint.name}" has invalid method: ${endpoint.method}`);
      }
    }

    // Validate timeout if specified
    if (endpoint.timeout && (typeof endpoint.timeout !== 'number' || endpoint.timeout <= 0)) {
      throw new Error(`Endpoint "${endpoint.name}" has invalid timeout: ${endpoint.timeout}`);
    }

    // Validate auth configuration
    if (endpoint.auth) {
      const validAuthTypes = ['bearer', 'basic', 'apikey'];
      if (!validAuthTypes.includes(endpoint.auth.type)) {
        throw new Error(`Endpoint "${endpoint.name}" has invalid auth type: ${endpoint.auth.type}`);
      }

      switch (endpoint.auth.type) {
        case 'bearer':
          if (!endpoint.auth.token) {
            throw new Error(`Endpoint "${endpoint.name}" bearer auth missing token`);
          }
          break;
        case 'basic':
          if (!endpoint.auth.username || !endpoint.auth.password) {
            throw new Error(`Endpoint "${endpoint.name}" basic auth missing username or password`);
          }
          break;
        case 'apikey':
          if (!endpoint.auth.key) {
            throw new Error(`Endpoint "${endpoint.name}" API key auth missing key`);
          }
          break;
      }
    }
  });

  // Validate alert configuration if present
  if (config.alerts) {
    if (config.alerts.email && config.alerts.email.enabled) {
      if (!config.alerts.email.smtp || !config.alerts.email.from || !config.alerts.email.to) {
        throw new Error('Email alerts enabled but missing required fields (smtp, from, to)');
      }
    }

    if (config.alerts.webhook && config.alerts.webhook.enabled) {
      if (!config.alerts.webhook.url) {
        throw new Error('Webhook alerts enabled but missing url');
      }
    }

    if (config.alerts.slack && config.alerts.slack.enabled) {
      if (!config.alerts.slack.webhookUrl) {
        throw new Error('Slack alerts enabled but missing webhookUrl');
      }
    }

    if (config.alerts.telegram && config.alerts.telegram.enabled) {
      if (!config.alerts.telegram.botToken || !config.alerts.telegram.chatId) {
        throw new Error('Telegram alerts enabled but missing botToken or chatId');
      }
    }
  }

  logger.debug('Configuration validation passed');
}

/**
 * Process environment variables in configuration
 * Replaces ${ENV_VAR} with actual environment variable values
 */
function processEnvVars(obj) {
  const envVarRegex = /\$\{([^}]+)\}/g;

  function processValue(value) {
    if (typeof value === 'string') {
      return value.replace(envVarRegex, (match, envVar) => {
        const envValue = process.env[envVar];
        if (envValue === undefined) {
          logger.warn(`Environment variable ${envVar} not found, keeping placeholder`);
          return match;
        }
        return envValue;
      });
    } else if (Array.isArray(value)) {
      return value.map(processValue);
    } else if (typeof value === 'object' && value !== null) {
      return processEnvVars(value);
    }
    return value;
  }

  for (const key in obj) {
    obj[key] = processValue(obj[key]);
  }

  return obj;
}

/**
 * Create example configuration file
 */
export async function createExampleConfig(outputPath = './config.example.json') {
  const exampleConfig = {
    interval: 60000,
    degradedThreshold: 95,
    alertCooldown: 300000,
    endpoints: [
      {
        name: 'Example API',
        url: 'https://api.example.com/health',
        method: 'GET',
        interval: 30000,
        timeout: 10000,
        expectedStatus: [200, 204],
        maxResponseTime: 2000,
        expectedContent: 'ok',
        headers: {
          'User-Agent': 'API-Sentinel/1.0'
        },
        auth: {
          type: 'bearer',
          token: '${API_TOKEN}'
        }
      },
      {
        name: 'Public API',
        url: 'https://jsonplaceholder.typicode.com/posts/1',
        method: 'GET',
        expectedSchema: {
          type: 'object',
          required: ['userId', 'id', 'title']
        }
      }
    ],
    alerts: {
      console: true,
      email: {
        enabled: false,
        smtp: {
          host: 'smtp.gmail.com',
          port: 587,
          secure: false,
          auth: {
            user: '${EMAIL_USER}',
            pass: '${EMAIL_PASS}'
          }
        },
        from: 'alerts@example.com',
        to: 'admin@example.com'
      },
      webhook: {
        enabled: false,
        url: 'https://hooks.example.com/api-sentinel',
        headers: {
          'Authorization': 'Bearer ${WEBHOOK_TOKEN}'
        }
      },
      slack: {
        enabled: false,
        webhookUrl: '${SLACK_WEBHOOK_URL}'
      },
      telegram: {
        enabled: false,
        botToken: '${TELEGRAM_BOT_TOKEN}',
        chatId: '${TELEGRAM_CHAT_ID}'
      }
    }
  };

  await fs.writeFile(outputPath, JSON.stringify(exampleConfig, null, 2));
  logger.info(`Example configuration created at ${outputPath}`);
  return outputPath;
}
