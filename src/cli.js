#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { APISentinel } from './index.js';
import { createExampleConfig } from './config.js';
import { logger } from './logger.js';
import fs from 'fs/promises';
import path from 'path';

const program = new Command();

program
  .name('api-sentinel')
  .description('Comprehensive API monitoring, testing, and alerting system')
  .version('1.0.0');

/**
 * Monitor command - Start continuous monitoring
 */
program
  .command('monitor')
  .description('Start continuous monitoring of configured endpoints')
  .option('-c, --config <path>', 'Path to configuration file', './config.json')
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('\n🛡️  API Sentinel - Starting Monitor\n'));
      
      const sentinel = new APISentinel(options.config);
      await sentinel.initialize();
      sentinel.start();

      console.log(chalk.green('✓ Monitor started successfully'));
      console.log(chalk.gray('Press Ctrl+C to stop\n'));

      // Keep process alive
      process.stdin.resume();

    } catch (error) {
      console.error(chalk.red('✗ Failed to start monitor:'), error.message);
      process.exit(1);
    }
  });

/**
 * Check command - Run one-time check
 */
program
  .command('check')
  .description('Run a one-time check on all endpoints')
  .option('-c, --config <path>', 'Path to configuration file', './config.json')
  .option('-f, --format <format>', 'Output format (table, json, text)', 'table')
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('\n🛡️  API Sentinel - Running Check\n'));
      
      const sentinel = new APISentinel(options.config);
      await sentinel.initialize();
      
      const results = await sentinel.check();
      
      // Calculate success/failure
      const failedChecks = results.filter(r => !r.success).length;

      // Display results
      if (options.format === 'json') {
        console.log(JSON.stringify(results, null, 2));
      } else if (options.format === 'text') {
        results.forEach(result => {
          const statusEmoji = result.success ? '🟢' : '🔴';
          console.log(`${statusEmoji} ${result.endpoint}`);
          console.log(`   Status: ${result.status}`);
          console.log(`   Response Time: ${result.responseTime}ms`);
          if (result.error) {
            console.log(`   Error: ${result.error}`);
          }
          console.log();
        });
      } else {
        // Table format
        console.log(chalk.bold('Results:\n'));
        
        results.forEach(result => {
          const statusEmoji = result.success ? chalk.green('✓') : chalk.red('✗');
          const status = result.success ? chalk.green('UP') : chalk.red('DOWN');
          const responseTime = result.responseTime < 1000 ? 
            chalk.green(`${result.responseTime}ms`) : 
            chalk.yellow(`${result.responseTime}ms`);

          console.log(`${statusEmoji} ${chalk.bold(result.endpoint.padEnd(30))} ${status.padEnd(15)} ${responseTime}`);
          
          if (!result.success && result.error) {
            console.log(chalk.gray(`   └─ ${result.error}`));
          }
        });
        
        console.log();
        
        // Summary
        const totalChecks = results.length;
        const successfulChecks = results.filter(r => r.success).length;
        const failedChecks = totalChecks - successfulChecks;
        const avgResponseTime = Math.round(
          results.reduce((sum, r) => sum + r.responseTime, 0) / totalChecks
        );

        console.log(chalk.bold('Summary:'));
        console.log(`  Total:    ${totalChecks}`);
        console.log(`  Success:  ${chalk.green(successfulChecks)}`);
        console.log(`  Failed:   ${chalk.red(failedChecks)}`);
        console.log(`  Avg Time: ${avgResponseTime}ms\n`);
      }
      
      // Exit with appropriate code based on failures
      process.exit(failedChecks > 0 ? 1 : 0);

    } catch (error) {
      console.error(chalk.red('✗ Check failed:'), error.message);
      process.exit(1);
    }
  });

/**
 * Report command - Generate monitoring report
 */
program
  .command('report')
  .description('Generate a monitoring report')
  .option('-c, --config <path>', 'Path to configuration file', './config.json')
  .option('-f, --format <format>', 'Report format (json, html, text, csv, markdown)', 'html')
  .option('-o, --output <path>', 'Output file path')
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('\n📊 API Sentinel - Generating Report\n'));
      
      const sentinel = new APISentinel(options.config);
      await sentinel.initialize();
      
      // Run checks first to get fresh data
      console.log(chalk.gray('Running checks to gather data...\n'));
      await sentinel.check();
      
      // Generate report
      const report = await sentinel.generateReport(options.format);
      
      console.log(chalk.green('✓ Report generated successfully'));
      console.log(chalk.gray(`  Format: ${report.format}`));
      console.log(chalk.gray(`  Path: ${report.path}\n`));

      // Copy to custom output path if specified
      if (options.output) {
        await fs.copyFile(report.path, options.output);
        console.log(chalk.green(`✓ Report copied to: ${options.output}\n`));
      }

    } catch (error) {
      console.error(chalk.red('✗ Report generation failed:'), error.message);
      process.exit(1);
    }
  });

/**
 * Init command - Create example configuration
 */
program
  .command('init')
  .description('Create an example configuration file')
  .option('-o, --output <path>', 'Output path for config file', './config.json')
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('\n🛡️  API Sentinel - Initialize Configuration\n'));
      
      // Check if file already exists
      try {
        await fs.access(options.output);
        console.log(chalk.yellow('⚠ Configuration file already exists at:'), options.output);
        console.log(chalk.gray('Delete it first if you want to regenerate it.\n'));
        process.exit(0);
      } catch {
        // File doesn't exist, continue
      }

      await createExampleConfig(options.output);
      
      console.log(chalk.green('✓ Example configuration created at:'), options.output);
      console.log(chalk.gray('\nEdit the configuration file to add your endpoints and alert settings.'));
      console.log(chalk.gray('Then run: api-sentinel monitor -c'), options.output);
      console.log();

    } catch (error) {
      console.error(chalk.red('✗ Initialization failed:'), error.message);
      process.exit(1);
    }
  });

/**
 * Validate command - Validate configuration file
 */
program
  .command('validate')
  .description('Validate configuration file')
  .option('-c, --config <path>', 'Path to configuration file', './config.json')
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('\n🛡️  API Sentinel - Validating Configuration\n'));
      
      const sentinel = new APISentinel(options.config);
      await sentinel.initialize();
      
      console.log(chalk.green('✓ Configuration is valid'));
      console.log(chalk.gray(`  Endpoints: ${sentinel.config.endpoints.length}`));
      console.log(chalk.gray(`  Check Interval: ${sentinel.config.interval || 60000}ms\n`));

    } catch (error) {
      console.error(chalk.red('✗ Configuration validation failed:'), error.message);
      process.exit(1);
    }
  });

/**
 * Stats command - Show current statistics
 */
program
  .command('stats')
  .description('Display current monitoring statistics')
  .option('-c, --config <path>', 'Path to configuration file', './config.json')
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('\n📊 API Sentinel - Current Statistics\n'));
      
      const sentinel = new APISentinel(options.config);
      await sentinel.initialize();
      
      // Run a check to get fresh stats
      await sentinel.check();
      
      const stats = sentinel.getStats();
      
      if (stats.length === 0) {
        console.log(chalk.yellow('No statistics available yet. Run a check first.\n'));
        process.exit(0);
      }

      // Display stats for each endpoint
      stats.forEach(stat => {
        const statusEmoji = stat.lastStatus === 'up' ? chalk.green('🟢') : chalk.red('🔴');
        const uptimeColor = stat.uptime >= 99 ? chalk.green : 
                           stat.uptime >= 95 ? chalk.yellow : chalk.red;
        
        console.log(`${statusEmoji} ${chalk.bold(stat.name)}`);
        console.log(`   Status:       ${stat.lastStatus.toUpperCase()}`);
        console.log(`   Uptime:       ${uptimeColor(stat.uptime.toFixed(2) + '%')}`);
        console.log(`   Avg Response: ${stat.avgResponseTime}ms`);
        console.log(`   Total Checks: ${stat.totalChecks}`);
        console.log(`   Success:      ${stat.successfulChecks}`);
        console.log(`   Failed:       ${stat.failedChecks}`);
        console.log(`   Last Check:   ${stat.lastCheck ? new Date(stat.lastCheck).toLocaleString() : 'Never'}`);
        console.log();
      });

      // Overall summary
      const totalEndpoints = stats.length;
      const endpointsUp = stats.filter(s => s.lastStatus === 'up').length;
      const avgUptime = stats.reduce((sum, s) => sum + s.uptime, 0) / totalEndpoints;

      console.log(chalk.bold('Summary:'));
      console.log(`  Total Endpoints: ${totalEndpoints}`);
      console.log(`  Up:              ${chalk.green(endpointsUp)}`);
      console.log(`  Down:            ${chalk.red(totalEndpoints - endpointsUp)}`);
      console.log(`  Avg Uptime:      ${avgUptime >= 99 ? chalk.green(avgUptime.toFixed(2) + '%') : chalk.yellow(avgUptime.toFixed(2) + '%')}`);
      console.log();

    } catch (error) {
      console.error(chalk.red('✗ Failed to get statistics:'), error.message);
      process.exit(1);
    }
  });

// Parse command line arguments
program.parse(process.argv);

// Show help if no command specified
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
