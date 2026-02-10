import axios from 'axios';
import { EventEmitter } from 'events';
import { logger } from './logger.js';

/**
 * API Monitor - Core monitoring engine
 * Performs health checks on configured endpoints
 */
export class APIMonitor extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.endpoints = config.endpoints || [];
    this.interval = config.interval || 60000; // Default 1 minute
    this.results = new Map();
    this.stats = new Map();
    this.running = false;
    this.timers = [];
  }

  /**
   * Start monitoring all configured endpoints
   */
  start() {
    if (this.running) {
      logger.warn('Monitor already running');
      return;
    }

    this.running = true;
    logger.info(`Starting API Sentinel - monitoring ${this.endpoints.length} endpoints`);

    this.endpoints.forEach(endpoint => {
      // Initialize stats
      this.stats.set(endpoint.name, {
        totalChecks: 0,
        successfulChecks: 0,
        failedChecks: 0,
        avgResponseTime: 0,
        lastCheck: null,
        lastStatus: 'unknown',
        uptime: 100,
        responseTimes: []
      });

      // Perform initial check immediately
      this.checkEndpoint(endpoint);

      // Schedule periodic checks
      const timer = setInterval(() => {
        this.checkEndpoint(endpoint);
      }, endpoint.interval || this.interval);

      this.timers.push(timer);
    });

    this.emit('started');
  }

  /**
   * Stop monitoring
   */
  stop() {
    if (!this.running) {
      return;
    }

    this.running = false;
    this.timers.forEach(timer => clearInterval(timer));
    this.timers = [];
    logger.info('API Sentinel stopped');
    this.emit('stopped');
  }

  /**
   * Check a single endpoint
   */
  async checkEndpoint(endpoint) {
    const startTime = Date.now();
    
    // Ensure stats exist for this endpoint
    if (!this.stats.has(endpoint.name)) {
      this.stats.set(endpoint.name, {
        totalChecks: 0,
        successfulChecks: 0,
        failedChecks: 0,
        avgResponseTime: 0,
        lastCheck: null,
        lastStatus: 'unknown',
        uptime: 100,
        responseTimes: []
      });
    }
    
    const stats = this.stats.get(endpoint.name);

    try {
      logger.debug(`Checking endpoint: ${endpoint.name} (${endpoint.url})`);

      const config = {
        method: endpoint.method || 'GET',
        url: endpoint.url,
        timeout: endpoint.timeout || 30000,
        validateStatus: () => true, // Don't throw on any status
        headers: endpoint.headers || {}
      };

      if (endpoint.body) {
        config.data = endpoint.body;
      }

      // Add authentication if configured
      if (endpoint.auth) {
        if (endpoint.auth.type === 'bearer') {
          config.headers.Authorization = `Bearer ${endpoint.auth.token}`;
        } else if (endpoint.auth.type === 'basic') {
          config.auth = {
            username: endpoint.auth.username,
            password: endpoint.auth.password
          };
        } else if (endpoint.auth.type === 'apikey') {
          config.headers[endpoint.auth.header || 'X-API-Key'] = endpoint.auth.key;
        }
      }

      const response = await axios(config);
      const responseTime = Date.now() - startTime;

      // Update stats
      stats.totalChecks++;
      stats.lastCheck = new Date();
      stats.responseTimes.push(responseTime);
      
      // Keep only last 100 response times
      if (stats.responseTimes.length > 100) {
        stats.responseTimes.shift();
      }

      // Calculate average response time
      stats.avgResponseTime = Math.round(
        stats.responseTimes.reduce((a, b) => a + b, 0) / stats.responseTimes.length
      );

      // Validate response
      const isSuccess = this.validateResponse(endpoint, response, responseTime);

      if (isSuccess) {
        stats.successfulChecks++;
        stats.lastStatus = 'up';
        
        // Calculate uptime percentage
        stats.uptime = (stats.successfulChecks / stats.totalChecks) * 100;

        logger.info(`✓ ${endpoint.name}: ${response.status} in ${responseTime}ms`);
        
        this.emit('check:success', {
          endpoint,
          response,
          responseTime,
          stats: { ...stats }
        });
      } else {
        stats.failedChecks++;
        stats.lastStatus = 'down';
        stats.uptime = (stats.successfulChecks / stats.totalChecks) * 100;

        logger.error(`✗ ${endpoint.name}: Validation failed (${response.status}) in ${responseTime}ms`);
        
        this.emit('check:failure', {
          endpoint,
          response,
          responseTime,
          stats: { ...stats },
          reason: 'Validation failed'
        });
      }

      const result = {
        timestamp: new Date(),
        status: response.status,
        responseTime,
        success: isSuccess,
        data: endpoint.captureResponse ? response.data : null
      };

      this.results.set(endpoint.name, result);
      return result;

    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      stats.totalChecks++;
      stats.failedChecks++;
      stats.lastCheck = new Date();
      stats.lastStatus = 'down';
      stats.uptime = (stats.successfulChecks / stats.totalChecks) * 100;

      logger.error(`✗ ${endpoint.name}: ${error.message}`);

      this.emit('check:error', {
        endpoint,
        error,
        responseTime,
        stats: { ...stats }
      });

      const result = {
        timestamp: new Date(),
        status: 'error',
        responseTime,
        success: false,
        error: error.message
      };

      this.results.set(endpoint.name, result);
      return result;
    }
  }

  /**
   * Validate response against endpoint expectations
   */
  validateResponse(endpoint, response, responseTime) {
    // Check expected status codes
    if (endpoint.expectedStatus) {
      const expected = Array.isArray(endpoint.expectedStatus) 
        ? endpoint.expectedStatus 
        : [endpoint.expectedStatus];
      
      if (!expected.includes(response.status)) {
        return false;
      }
    } else {
      // Default: 2xx status codes are success
      if (response.status < 200 || response.status >= 300) {
        return false;
      }
    }

    // Check response time threshold
    if (endpoint.maxResponseTime && responseTime > endpoint.maxResponseTime) {
      logger.warn(`${endpoint.name}: Response time ${responseTime}ms exceeds threshold ${endpoint.maxResponseTime}ms`);
      return false;
    }

    // Check response body contains expected content
    if (endpoint.expectedContent) {
      const bodyStr = typeof response.data === 'string' 
        ? response.data 
        : JSON.stringify(response.data);
      
      if (!bodyStr.includes(endpoint.expectedContent)) {
        return false;
      }
    }

    // Check JSON schema if specified
    if (endpoint.expectedSchema) {
      try {
        const isValid = this.validateSchema(response.data, endpoint.expectedSchema);
        if (!isValid) {
          return false;
        }
      } catch (error) {
        logger.error(`Schema validation error for ${endpoint.name}:`, error);
        return false;
      }
    }

    return true;
  }

  /**
   * Basic JSON schema validation
   */
  validateSchema(data, schema) {
    if (schema.type) {
      const actualType = Array.isArray(data) ? 'array' : typeof data;
      if (actualType !== schema.type) {
        return false;
      }
    }

    if (schema.required && schema.type === 'object') {
      for (const field of schema.required) {
        if (!(field in data)) {
          return false;
        }
      }
    }

    if (schema.properties && schema.type === 'object') {
      for (const [key, propSchema] of Object.entries(schema.properties)) {
        if (key in data) {
          if (!this.validateSchema(data[key], propSchema)) {
            return false;
          }
        }
      }
    }

    return true;
  }

  /**
   * Get current stats for all endpoints
   */
  getStats() {
    const statsArray = [];
    for (const [name, stats] of this.stats.entries()) {
      statsArray.push({ name, ...stats });
    }
    return statsArray;
  }

  /**
   * Get latest result for a specific endpoint
   */
  getResult(endpointName) {
    return this.results.get(endpointName);
  }

  /**
   * Get all latest results
   */
  getAllResults() {
    const results = {};
    for (const [name, result] of this.results.entries()) {
      results[name] = result;
    }
    return results;
  }

  /**
   * Run a one-time check on all endpoints
   */
  async checkAll() {
    logger.info('Running one-time check on all endpoints...');
    const results = [];
    
    for (const endpoint of this.endpoints) {
      const result = await this.checkEndpoint(endpoint);
      results.push({ endpoint: endpoint.name, ...result });
    }
    
    return results;
  }
}
