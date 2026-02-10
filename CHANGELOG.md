# Changelog

All notable changes to API Sentinel will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-02-10

### Initial Release

#### Added
- Core monitoring engine with configurable check intervals
- Support for multiple HTTP methods (GET, POST, PUT, PATCH, DELETE, etc.)
- Three authentication methods: Bearer Token, Basic Auth, API Key
- Response validation: status codes, response time, content matching
- JSON schema validation for API responses
- Multi-channel alerting system:
  - Email (SMTP)
  - Webhook (POST)
  - Slack (webhook)
  - Telegram (bot API)
  - Console output
- Report generation in 5 formats:
  - JSON (machine-readable)
  - HTML (interactive, styled)
  - Markdown (GitHub-friendly)
  - CSV (spreadsheet-compatible)
  - Plain text (terminal-friendly)
- CLI interface with 6 commands:
  - `monitor` - Continuous monitoring
  - `check` - One-time health check
  - `report` - Generate reports
  - `stats` - View current statistics
  - `init` - Create example config
  - `validate` - Validate config file
- Comprehensive logging with Winston (file + console)
- Alert cooldown to prevent spam
- Recovery notifications when endpoints come back online
- Degraded status detection (uptime below threshold)
- Environment variable substitution in config
- Uptime percentage calculation
- Average response time tracking
- Success/failure ratio tracking
- Structured error handling
- Graceful shutdown handling
- Test suite with 11 passing tests
- Complete documentation (README, QUICKSTART, examples)
- MIT License

#### Technical Details
- Node.js 18+ required
- Pure JavaScript (ES Modules)
- Minimal dependencies (axios, winston, chalk, commander, nodemailer, dotenv)
- Event-driven architecture
- Configurable timeouts and intervals per endpoint
- Custom HTTP headers support
- Request body support for POST/PUT
- Log rotation (5MB max, 5 files)
- Reports saved to `reports/` directory
- Logs saved to `logs/` directory

#### Configuration
- JSON-based configuration
- Global settings (interval, thresholds, cooldown)
- Per-endpoint overrides
- Alert channel configuration
- SMTP configuration for email
- Webhook URL and headers
- Slack webhook integration
- Telegram bot token and chat ID

#### Use Cases Supported
- Production API monitoring
- Third-party service tracking
- Multi-environment monitoring (dev/staging/prod)
- Performance benchmarking
- API health dashboards
- SLA compliance tracking
- Incident detection and alerting

### Future Enhancements (Roadmap)
- [ ] Web dashboard with real-time monitoring
- [ ] Historical data storage (PostgreSQL/MongoDB)
- [ ] Custom alert rules and thresholds per endpoint
- [ ] Integration with monitoring services (Datadog, New Relic)
- [ ] Advanced analytics and trending
- [ ] Multi-region monitoring
- [ ] REST API for programmatic control
- [ ] Mobile app for alerts
- [ ] Distributed monitoring (agent architecture)
- [ ] Custom alert templates
- [ ] Status page generation
- [ ] Incident management workflow
- [ ] Integration tests with mock servers
- [ ] Docker image and Kubernetes manifests
- [ ] Terraform/CloudFormation templates
- [ ] Prometheus exporter
- [ ] Grafana dashboard templates

---

[1.0.0]: https://github.com/shaynhornik/api-sentinel/releases/tag/v1.0.0
