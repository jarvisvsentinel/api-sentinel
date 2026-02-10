import { APIMonitor } from './monitor.js';
import { AlertManager } from './alerter.js';
import { ReportGenerator } from './reporter.js';
import { logger } from './logger.js';
import { loadConfig } from './config.js';
import fs from 'fs';
import path from 'path';

/**
 * API Sentinel - Main Application
 */
export class APISentinel {
  constructor(configPath) {
    this.configPath = configPath;
    this.config = null;
    this.monitor = null;
    this.alerter = null;
    this.reporter = null;
    this.endpointStates = new Map(); // Track up/down state for recovery alerts
  }

  /**
   * Initialize and load configuration
   */
  async initialize() {
    try {
      this.config = await loadConfig(this.configPath);
      logger.info('Configuration loaded successfully');

      // Initialize components
      this.monitor = new APIMonitor(this.config);
      this.alerter = new AlertManager(this.config);
      this.reporter = new ReportGenerator(this.config);

      // Set up event listeners
      this.setupEventHandlers();

      logger.info('API Sentinel initialized');
      return true;
    } catch (error) {
      logger.error('Failed to initialize API Sentinel:', error);
      throw error;
    }
  }

  /**
   * Set up event handlers for monitoring events
   */
  setupEventHandlers() {
    // Handle successful checks
    this.monitor.on('check:success', async (data) => {
      const wasDown = this.endpointStates.get(data.endpoint.name) === 'down';
      
      // If endpoint was previously down, send recovery alert
      if (wasDown) {
        await this.alerter.sendAlert('recovery', data);
      }
      
      this.endpointStates.set(data.endpoint.name, 'up');
    });

    // Handle failed checks
    this.monitor.on('check:failure', async (data) => {
      const wasUp = this.endpointStates.get(data.endpoint.name) !== 'down';
      
      // Send failure alert
      if (wasUp) {
        await this.alerter.sendAlert('failure', data);
      }
      
      this.endpointStates.set(data.endpoint.name, 'down');
      
      // Check if uptime is degraded (below threshold)
      if (data.stats.uptime < (this.config.degradedThreshold || 95)) {
        await this.alerter.sendAlert('degraded', data);
      }
    });

    // Handle errors
    this.monitor.on('check:error', async (data) => {
      const wasUp = this.endpointStates.get(data.endpoint.name) !== 'down';
      
      if (wasUp) {
        await this.alerter.sendAlert('failure', data);
      }
      
      this.endpointStates.set(data.endpoint.name, 'down');
    });

    // Handle monitor lifecycle events
    this.monitor.on('started', () => {
      logger.info('Monitor started successfully');
    });

    this.monitor.on('stopped', () => {
      logger.info('Monitor stopped');
    });
  }

  /**
   * Start monitoring
   */
  start() {
    if (!this.monitor) {
      throw new Error('API Sentinel not initialized. Call initialize() first.');
    }
    
    this.monitor.start();
  }

  /**
   * Stop monitoring
   */
  stop() {
    if (this.monitor) {
      this.monitor.stop();
    }
  }

  /**
   * Run one-time check on all endpoints
   */
  async check() {
    if (!this.monitor) {
      await this.initialize();
    }
    
    return await this.monitor.checkAll();
  }

  /**
   * Get current stats
   */
  getStats() {
    if (!this.monitor) {
      return [];
    }
    return this.monitor.getStats();
  }

  /**
   * Generate and save report
   */
  async generateReport(format = 'json') {
    if (!this.reporter || !this.monitor) {
      throw new Error('API Sentinel not initialized');
    }

    const stats = this.monitor.getStats();
    const results = this.monitor.getAllResults();
    
    return await this.reporter.generate(format, { stats, results });
  }
}

/**
 * Main entry point when run directly
 */
if (import.meta.url === `file://${process.argv[1]}`) {
  (async () => {
    try {
      // Look for config file
      const configPath = process.env.CONFIG_PATH || 
                        process.argv[2] || 
                        './config.json';

      logger.info(`Starting API Sentinel with config: ${configPath}`);

      const sentinel = new APISentinel(configPath);
      await sentinel.initialize();
      sentinel.start();

      // Graceful shutdown
      const shutdown = async () => {
        logger.info('Shutting down gracefully...');
        sentinel.stop();
        
        // Generate final report
        try {
          const report = await sentinel.generateReport('json');
          logger.info(`Final report saved to: ${report.path}`);
        } catch (error) {
          logger.error('Failed to generate final report:', error);
        }
        
        process.exit(0);
      };

      process.on('SIGINT', shutdown);
      process.on('SIGTERM', shutdown);

    } catch (error) {
      logger.error('Fatal error:', error);
      process.exit(1);
    }
  })();
}

export default APISentinel;
