# ⚡ Quick Start Guide

Get up and running with API Sentinel in 5 minutes!

## Installation

```bash
git clone https://github.com/shaynhornik/api-sentinel.git
cd api-sentinel
npm install
```

## Basic Configuration

1. **Create your config file:**
```bash
cp config.example.json config.json
```

2. **Edit `config.json` and add your endpoints:**
```json
{
  "interval": 60000,
  "endpoints": [
    {
      "name": "My Website",
      "url": "https://example.com",
      "method": "GET",
      "expectedStatus": [200]
    }
  ],
  "alerts": {
    "console": true
  }
}
```

## Run Your First Check

```bash
# One-time check
node src/cli.js check

# Start continuous monitoring
node src/cli.js monitor

# Generate HTML report
node src/cli.js report -f html
```

## Example Output

```
🛡️  API Sentinel - Running Check

Results:

✓ My Website          UP              123ms

Summary:
  Total:    1
  Success:  1
  Failed:   0
  Avg Time: 123ms
```

## Add Alerts

### Email Alerts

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
          "user": "your-email@gmail.com",
          "pass": "your-app-password"
        }
      },
      "from": "alerts@example.com",
      "to": "admin@example.com"
    }
  }
}
```

### Slack Alerts

1. Create a Slack Incoming Webhook: https://api.slack.com/messaging/webhooks
2. Add to config:

```json
{
  "alerts": {
    "slack": {
      "enabled": true,
      "webhookUrl": "https://hooks.slack.com/services/YOUR/WEBHOOK/URL"
    }
  }
}
```

### Telegram Alerts

1. Create a bot with @BotFather
2. Get your chat ID with @userinfobot
3. Add to config:

```json
{
  "alerts": {
    "telegram": {
      "enabled": true,
      "botToken": "YOUR_BOT_TOKEN",
      "chatId": "YOUR_CHAT_ID"
    }
  }
}
```

## Run as Background Service

### Using PM2 (Recommended)

```bash
npm install -g pm2
pm2 start src/index.js --name api-sentinel
pm2 logs api-sentinel
pm2 save
pm2 startup
```

### Using systemd (Linux)

```bash
sudo cp api-sentinel.service /etc/systemd/system/
sudo systemctl enable api-sentinel
sudo systemctl start api-sentinel
```

## Common Use Cases

### Monitor Production API

```json
{
  "name": "Production API",
  "url": "https://api.yoursite.com/health",
  "interval": 30000,
  "maxResponseTime": 1000,
  "expectedStatus": [200],
  "auth": {
    "type": "bearer",
    "token": "${API_TOKEN}"
  }
}
```

### Check Multiple Environments

```json
{
  "endpoints": [
    {
      "name": "Prod",
      "url": "https://api.example.com"
    },
    {
      "name": "Staging",
      "url": "https://staging.api.example.com"
    },
    {
      "name": "Dev",
      "url": "https://dev.api.example.com"
    }
  ]
}
```

### Validate API Response Structure

```json
{
  "name": "User API",
  "url": "https://api.example.com/users/1",
  "expectedSchema": {
    "type": "object",
    "required": ["id", "name", "email"]
  }
}
```

## Tips

1. **Use environment variables for secrets:**
   - Create `.env` file
   - Reference as `${VAR_NAME}` in config
   - Never commit `.env` or `config.json`

2. **Start small:**
   - Monitor 1-2 critical endpoints first
   - Add more once stable
   - Tune intervals to balance coverage vs load

3. **Set realistic thresholds:**
   - `maxResponseTime`: 2-3x typical response
   - `degradedThreshold`: 95-99% uptime
   - `alertCooldown`: 5-15 minutes

4. **Review logs:**
   - Logs are in `logs/` directory
   - Use `tail -f logs/combined.log` to watch live

## Troubleshooting

**"Configuration file not found"**
- Run: `node src/cli.js init` to create example config

**"Connection timeout"**
- Increase `timeout` in endpoint config
- Check if URL is accessible from your server

**"Too many alerts"**
- Increase `alertCooldown` in global config
- Reduce check frequency with longer `interval`

## Next Steps

- Read full [README.md](README.md) for advanced features
- Check out [example configurations](config.example.json)
- Join discussions on GitHub Issues

---

**Need help?** Open an issue on GitHub: https://github.com/shaynhornik/api-sentinel/issues
