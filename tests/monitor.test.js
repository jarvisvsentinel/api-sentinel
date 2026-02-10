import { test } from 'node:test';
import assert from 'node:assert';
import { APIMonitor } from '../src/monitor.js';

test('APIMonitor - initialization', () => {
  const config = {
    endpoints: [
      {
        name: 'Test API',
        url: 'https://jsonplaceholder.typicode.com/posts/1'
      }
    ],
    interval: 60000
  };

  const monitor = new APIMonitor(config);
  
  assert.strictEqual(monitor.endpoints.length, 1);
  assert.strictEqual(monitor.interval, 60000);
  assert.strictEqual(monitor.running, false);
});

test('APIMonitor - check public endpoint', async () => {
  const config = {
    endpoints: [
      {
        name: 'JSONPlaceholder',
        url: 'https://jsonplaceholder.typicode.com/posts/1',
        expectedStatus: [200],
        expectedSchema: {
          type: 'object',
          required: ['userId', 'id', 'title']
        }
      }
    ]
  };

  const monitor = new APIMonitor(config);
  const result = await monitor.checkEndpoint(config.endpoints[0]);
  
  assert.strictEqual(result.success, true);
  assert.strictEqual(result.status, 200);
  assert(result.responseTime > 0);
});

test('APIMonitor - handle failed endpoint', async () => {
  const config = {
    endpoints: [
      {
        name: 'Invalid Endpoint',
        url: 'https://invalid-domain-that-does-not-exist-12345.com',
        timeout: 5000
      }
    ]
  };

  const monitor = new APIMonitor(config);
  const result = await monitor.checkEndpoint(config.endpoints[0]);
  
  assert.strictEqual(result.success, false);
  assert(result.error);
});

test('APIMonitor - validate response time threshold', async () => {
  const config = {
    endpoints: [
      {
        name: 'Fast API',
        url: 'https://jsonplaceholder.typicode.com/posts/1',
        maxResponseTime: 1 // Impossibly fast to trigger failure
      }
    ]
  };

  const monitor = new APIMonitor(config);
  const result = await monitor.checkEndpoint(config.endpoints[0]);
  
  // Should fail because response time exceeds threshold
  assert.strictEqual(result.success, false);
});

test('APIMonitor - stats tracking', async () => {
  const config = {
    endpoints: [
      {
        name: 'Test Stats',
        url: 'https://jsonplaceholder.typicode.com/posts/1'
      }
    ]
  };

  const monitor = new APIMonitor(config);
  
  // Initialize stats by starting monitor briefly
  monitor.start();
  
  // Wait for initial check
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  const stats = monitor.getStats();
  assert.strictEqual(stats.length, 1);
  assert(stats[0].totalChecks > 0);
  assert(stats[0].lastCheck !== null);
  
  monitor.stop();
});
