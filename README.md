# 🛡️ API Sentinel

**Comprehensive API monitoring, testing, and alerting system for production environments.**

API Sentinel is a robust, production-ready tool that continuously monitors your APIs, tracks uptime and performance, and sends alerts when issues are detected. Perfect for ensuring your critical services stay online.

## ✨ Features

### 🎯 Core Monitoring
- **Continuous Health Checks** - Monitor multiple endpoints simultaneously
- **Flexible Intervals** - Configure check frequency per endpoint (default: 1 minute)
- **Smart Validation** - Validate HTTP status codes, response times, and content
- **Schema Validation** - Verify JSON response structure
- **Performance Tracking** - Track response times and calculate averages
- **Uptime Calculation** - Real-time uptime percentage for each endpoint

### 🔐 Authentication Support
- **Bearer Token** - For OAuth and JWT-based APIs
- **Basic Auth** - Username/password authentication
- **API Key** - Custom header-based authentication

### 📢 Multi-Channel Alerts
- **Email** - SMTP-based email notifications
- **Webhook** - POST alerts to custom endpoints
- **Slack** - Native Slack webhook integration
- **Telegram** - Bot-based Telegram notifications
- **Console** - Colorful console output

### 📊 Reporting
- **JSON** - Machine-readable data export
- **HTML** - Beautiful, interactive reports
- **Markdown** - GitHub-friendly documentation
- **CSV** - Spreadsheet-compatible format
- **Plain Text** - Terminal-friendly output

### 🛠️ Advanced Features
- **Environment Variables** - Use `${VAR_NAME}` in config for secrets
- **Alert Cooldown** - Prevent alert spam (default: 5 minutes)
- **Recovery Alerts** - Get notified when endpoints come back online
- **Degraded Status** - Alert when uptime falls below threshold
- **Custom Headers** - Add any HTTP headers to requests
- **Request Timeout** - Configure per-endpoint timeouts
- **Structured Logging** - Winston-based logging with rotation

## 🚀 Quick Start

### Installation

```bash
# Clone the repository
git clone https://github.com/jarvisvsentinel/api-sentinel.git
cd api-sentinel

# Install dependencies
npm install

# Create configuration file
npm run init

# Start monitoring
npm start
```

### Basic Usage

```bash
# Run one-time check
npm run check

# Start continuous monitoring
npm run monitor

# Generate HTML report
npm run report

# View current statistics
node src/cli.js stats
```

## 📖 Configuration

### Configuration File Structure

Create a `config.json` file (use `config.example.json` as a template):

```json
{
  "interval": 60000,
  "degradedThreshold": 95,
  "alertCooldown": 300000,
  "endpoints": [...],
  "alerts": {...}
}
```

### Global Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `interval` | number | 60000 | Default check interval in milliseconds |
| `degradedThreshold` | number | 95 | Uptime percentage below which to alert |
| `alertCooldown` | number | 300000 | Minimum time between alerts (ms) |

### Endpoint Configuration

Each endpoint in the `endpoints` array can have:

```json
{
  "name": "My API",
  "url": "https://api.example.com/health",
  "method": "GET",
  "interval": 30000,
  "timeout": 10000,
  "expectedStatus": [200, 204],
  "maxResponseTime": 2000,
  "expectedContent": "OK",
  "expectedSchema": {
    "type": "object",
    "required": ["status", "version"]
  },
  "headers": {
    "User-Agent": "API-Sentinel/1.0",
    "Accept": "application/json"
  },
  "auth": {
    "type": "bearer",
    "token": "${API_TOKEN}"
  },
  "captureResponse": false
}
```

#### Endpoint Options

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `name` | string | ✅ | Unique identifier for the endpoint |
| `url` | string | ✅ | Full URL to monitor |
| `method` | string | ❌ | HTTP method (default: GET) |
| `interval` | number | ❌ | Check interval in ms (overrides global) |
| `timeout` | number | ❌ | Request timeout in ms (default: 30000) |
| `expectedStatus` | number[] | ❌ | Valid status codes (default: 200-299) |
| `maxResponseTime` | number | ❌ | Max acceptable response time in ms |
| `expectedContent` | string | ❌ | String that must be in response body |
| `expectedSchema` | object | ❌ | JSON schema for validation |
| `headers` | object | ❌ | Custom HTTP headers |
| `auth` | object | ❌ | Authentication configuration |
| `body` | any | ❌ | Request body for POST/PUT |
| `captureResponse` | boolean | ❌ | Save response data (default: false) |

### Authentication Configuration

#### Bearer Token
```json
{
  "auth": {
    "type": "bearer",
    "token": "your-jwt-token"
  }
}
```

#### Basic Auth
```json
{
  "auth": {
    "type": "basic",
    "username": "admin",
    "password": "secret"
  }
}
```

#### API Key
```json
{
  "auth": {
    "type": "apikey",
    "header": "X-API-Key",
    "key": "your-api-key"
  }
}
```

### Alert Configuration

#### Email Alerts
```json
{
  "alerts": {
    "email": {
      "enabled": true,
      "smtp": {
        "host": "smtp.gmail.com",
        "port": 587,
        "secure": false,
        "auth": {
          "user": "${EMAIL_USER}",
          "pass": "${EMAIL_PASS}"
        }
      },
      "from": "alerts@example.com",
      "to": "admin@example.com"
    }
  }
}
```

#### Webhook Alerts
```json
{
  "alerts": {
    "webhook": {
      "enabled": true,
      "url": "https://hooks.example.com/api-sentinel",
      "headers": {
        "Authorization": "Bearer ${WEBHOOK_TOKEN}"
      }
    }
  }
}
```

#### Slack Alerts
```json
{
  "alerts": {
    "slack": {
      "enabled": true,
      "webhookUrl": "${SLACK_WEBHOOK_URL}"
    }
  }
}
```

#### Telegram Alerts
```json
{
  "alerts": {
    "telegram": {
      "enabled": true,
      "botToken": "${TELEGRAM_BOT_TOKEN}",
      "chatId": "${TELEGRAM_CHAT_ID}"
    }
  }
}
```

## 🔧 CLI Commands

### Monitor
Start continuous monitoring of all configured endpoints.

```bash
node src/cli.js monitor [options]

Options:
  -c, --config <path>  Path to configuration file (default: ./config.json)
```

### Check
Run a one-time check on all endpoints.

```bash
node src/cli.js check [options]

Options:
  -c, --config <path>    Path to configuration file (default: ./config.json)
  -f, --format <format>  Output format: table, json, text (default: table)
```

### Report
Generate a monitoring report.

```bash
node src/cli.js report [options]

Options:
  -c, --config <path>    Path to configuration file (default: ./config.json)
  -f, --format <format>  Report format: json, html, text, csv, markdown (default: html)
  -o, --output <path>    Output file path
```

### Stats
Display current monitoring statistics.

```bash
node src/cli.js stats [options]

Options:
  -c, --config <path>  Path to configuration file (default: ./config.json)
```

### Init
Create an example configuration file.

```bash
node src/cli.js init [options]

Options:
  -o, --output <path>  Output path for config file (default: ./config.json)
```

### Validate
Validate configuration file syntax and structure.

```bash
node src/cli.js validate [options]

Options:
  -c, --config <path>  Path to configuration file (default: ./config.json)
```

## 🔒 Security Best Practices

### Environment Variables
Store sensitive data in environment variables:

1. Create a `.env` file:
```bash
API_TOKEN=your-secret-token
EMAIL_PASS=your-email-password
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

2. Reference in config:
```json
{
  "auth": {
    "token": "${API_TOKEN}"
  }
}
```

3. Load with dotenv:
```bash
# Add to package.json scripts
"start": "node -r dotenv/config src/index.js"
```

### Configuration Files
- **Never** commit `config.json` with real credentials
- Use `config.example.json` as a template
- Add `config.json` to `.gitignore`

## 📊 Use Cases

### 1. Production API Monitoring
Monitor critical APIs and receive instant alerts when they go down.

```json
{
  "endpoints": [
    {
      "name": "Payment Gateway",
      "url": "https://api.stripe.com/v1",
      "interval": 30000,
      "maxResponseTime": 1000,
      "auth": {
        "type": "bearer",
        "token": "${STRIPE_KEY}"
      }
    }
  ]
}
```

### 2. Third-Party Service Monitoring
Track uptime of external services your application depends on.

```json
{
  "endpoints": [
    {
      "name": "AWS Status",
      "url": "https://status.aws.amazon.com/data.json",
      "interval": 120000
    },
    {
      "name": "Twilio Status",
      "url": "https://status.twilio.com/api/v2/status.json",
      "interval": 120000
    }
  ]
}
```

### 3. Multi-Environment Monitoring
Monitor development, staging, and production environments.

```json
{
  "endpoints": [
    {
      "name": "Production API",
      "url": "https://api.example.com/health"
    },
    {
      "name": "Staging API",
      "url": "https://staging.api.example.com/health"
    },
    {
      "name": "Development API",
      "url": "https://dev.api.example.com/health"
    }
  ]
}
```

### 4. Performance Benchmarking
Track API performance over time.

```json
{
  "endpoints": [
    {
      "name": "User Service",
      "url": "https://api.example.com/users",
      "maxResponseTime": 500,
      "expectedSchema": {
        "type": "array"
      }
    }
  ]
}
```

## 🧪 Testing

Run the test suite:

```bash
npm test
```

## 📁 Project Structure

```
api-sentinel/
├── src/
│   ├── index.js       # Main application
│   ├── monitor.js     # Core monitoring engine
│   ├── alerter.js     # Alert management
│   ├── reporter.js    # Report generation
│   ├── logger.js      # Logging configuration
│   ├── config.js      # Configuration loader
│   └── cli.js         # Command-line interface
├── logs/              # Log files (auto-generated)
├── reports/           # Generated reports (auto-generated)
├── tests/             # Test files
├── config.example.json # Example configuration
├── package.json       # Dependencies
└── README.md         # This file
```

## 🔄 Continuous Monitoring

### Running as a Service

#### systemd (Linux)
Create `/etc/systemd/system/api-sentinel.service`:

```ini
[Unit]
Description=API Sentinel Monitoring Service
After=network.target

[Service]
Type=simple
User=youruser
WorkingDirectory=/path/to/api-sentinel
ExecStart=/usr/bin/node src/index.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable api-sentinel
sudo systemctl start api-sentinel
sudo systemctl status api-sentinel
```

#### PM2 (Cross-platform)
```bash
# Install PM2
npm install -g pm2

# Start monitoring
pm2 start src/index.js --name api-sentinel

# View logs
pm2 logs api-sentinel

# Auto-start on boot
pm2 startup
pm2 save
```

#### Docker
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --production

COPY . .

CMD ["node", "src/index.js"]
```

Build and run:
```bash
docker build -t api-sentinel .
docker run -d --name api-sentinel -v $(pwd)/config.json:/app/config.json api-sentinel
```

## 🐛 Troubleshooting

### Common Issues

**Configuration file not found**
```bash
# Specify config path explicitly
node src/cli.js monitor -c /path/to/config.json
```

**Email alerts not working**
- Check SMTP credentials
- Enable "Less secure app access" for Gmail
- Use app-specific password for 2FA accounts

**High memory usage**
- Reduce check frequency (increase `interval`)
- Set `captureResponse: false` for large responses
- Limit number of monitored endpoints

**False positive alerts**
- Increase `maxResponseTime` threshold
- Add `expectedStatus` with acceptable codes
- Adjust `timeout` for slow endpoints

### Debug Mode

Enable verbose logging:
```bash
LOG_LEVEL=debug node src/index.js
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 🙋 Support

- **Issues**: [GitHub Issues](https://github.com/jarvisvsentinel/api-sentinel/issues)
- **Email**: jarvis.v.sentinel@gmail.com

## 🎯 Roadmap

Future enhancements planned:

- [ ] Web dashboard with real-time monitoring
- [ ] Historical data storage (PostgreSQL/MongoDB)
- [ ] Custom alert rules and thresholds
- [ ] Integration with monitoring services (Datadog, New Relic)
- [ ] Advanced analytics and trending
- [ ] Multi-region monitoring
- [ ] API for programmatic control
- [ ] Mobile app for alerts

## 🌟 Why API Sentinel?

Unlike basic uptime monitors, API Sentinel provides:

✅ **Production-Ready** - Built for real-world use cases  
✅ **Comprehensive** - Monitor endpoints, performance, and content  
✅ **Flexible** - Configure every aspect of monitoring  
✅ **Reliable** - Robust error handling and recovery  
✅ **Observable** - Detailed logging and reporting  
✅ **Open Source** - Free to use and modify  

---

**Built with ❤️ by Jarvis Vane Sentinel**

*Keeping your APIs online, one check at a time.*
