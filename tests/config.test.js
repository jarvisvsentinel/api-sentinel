import { test } from 'node:test';
import assert from 'node:assert';
import { loadConfig } from '../src/config.js';
import fs from 'fs/promises';
import path from 'path';

test('Config - load valid configuration', async () => {
  const testConfig = {
    interval: 60000,
    endpoints: [
      {
        name: 'Test API',
        url: 'https://api.example.com/health'
      }
    ]
  };

  const tempFile = path.join('/tmp', `test-config-${Date.now()}.json`);
  await fs.writeFile(tempFile, JSON.stringify(testConfig));

  try {
    const config = await loadConfig(tempFile);
    assert.strictEqual(config.interval, 60000);
    assert.strictEqual(config.endpoints.length, 1);
    assert.strictEqual(config.endpoints[0].name, 'Test API');
  } finally {
    await fs.unlink(tempFile);
  }
});

test('Config - validate missing endpoints', async () => {
  const testConfig = {
    interval: 60000
    // Missing endpoints array
  };

  const tempFile = path.join('/tmp', `test-config-${Date.now()}.json`);
  await fs.writeFile(tempFile, JSON.stringify(testConfig));

  try {
    await assert.rejects(
      async () => await loadConfig(tempFile),
      {
        message: 'Configuration must have "endpoints" array'
      }
    );
  } finally {
    await fs.unlink(tempFile);
  }
});

test('Config - validate endpoint missing name', async () => {
  const testConfig = {
    endpoints: [
      {
        url: 'https://api.example.com/health'
        // Missing name
      }
    ]
  };

  const tempFile = path.join('/tmp', `test-config-${Date.now()}.json`);
  await fs.writeFile(tempFile, JSON.stringify(testConfig));

  try {
    await assert.rejects(
      async () => await loadConfig(tempFile),
      /missing required field: name/
    );
  } finally {
    await fs.unlink(tempFile);
  }
});

test('Config - validate invalid URL', async () => {
  const testConfig = {
    endpoints: [
      {
        name: 'Test API',
        url: 'not-a-valid-url'
      }
    ]
  };

  const tempFile = path.join('/tmp', `test-config-${Date.now()}.json`);
  await fs.writeFile(tempFile, JSON.stringify(testConfig));

  try {
    await assert.rejects(
      async () => await loadConfig(tempFile),
      /invalid URL/
    );
  } finally {
    await fs.unlink(tempFile);
  }
});

test('Config - process environment variables', async () => {
  process.env.TEST_TOKEN = 'secret-token-123';
  
  const testConfig = {
    endpoints: [
      {
        name: 'Test API',
        url: 'https://api.example.com/health',
        auth: {
          type: 'bearer',
          token: '${TEST_TOKEN}'
        }
      }
    ]
  };

  const tempFile = path.join('/tmp', `test-config-${Date.now()}.json`);
  await fs.writeFile(tempFile, JSON.stringify(testConfig));

  try {
    const config = await loadConfig(tempFile);
    assert.strictEqual(config.endpoints[0].auth.token, 'secret-token-123');
  } finally {
    await fs.unlink(tempFile);
    delete process.env.TEST_TOKEN;
  }
});

test('Config - validate auth types', async () => {
  const testConfig = {
    endpoints: [
      {
        name: 'Test API',
        url: 'https://api.example.com/health',
        auth: {
          type: 'invalid-auth-type',
          token: 'test'
        }
      }
    ]
  };

  const tempFile = path.join('/tmp', `test-config-${Date.now()}.json`);
  await fs.writeFile(tempFile, JSON.stringify(testConfig));

  try {
    await assert.rejects(
      async () => await loadConfig(tempFile),
      /invalid auth type/
    );
  } finally {
    await fs.unlink(tempFile);
  }
});
