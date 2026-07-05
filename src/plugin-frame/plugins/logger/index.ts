/**
 * Logger 插件实现
 */

import { definePlugin } from '../../contracts';
import { LoggerServiceName, LoggerService, LoggerConfig, ConsoleLogHandler, FileLogHandler, LogEntry, LogLevel } from './types';
import manifest from './manifest.json';

/**
 * Logger 服务实现
 */
class LoggerServiceImpl implements LoggerService {
  private handlers: Array<{ handler: ConsoleLogHandler | FileLogHandler; level: string }> = [];
  private config: LoggerConfig;

  constructor(config: LoggerConfig) {
    this.config = config;
    this.setupHandlers();
  }

  private setupHandlers(): void {
    if (this.config.output === 'console' || this.config.output === 'both') {
      const consoleHandler = new ConsoleLogHandler(this.config.level);
      this.handlers.push({ handler: consoleHandler, level: this.config.level });
    }

    if (this.config.output === 'file' || this.config.output === 'both') {
      const fileHandler = new FileLogHandler(
        this.config.filePath || './logs/app.log',
        this.config.level,
        this.config.maxFileSize,
        this.config.maxFiles
      );
      this.handlers.push({ handler: fileHandler, level: this.config.level });
    }
  }

  private createLogEntry(level: string, plugin: string, message: string, args: any[], context?: string): LogEntry {
    return {
      timestamp: new Date(),
      level: level as any,
      plugin,
      message,
      args,
      context
    };
  }

  private log(level: string, plugin: string, message: string, ...args: any[]): void {
    const entry = this.createLogEntry(level, plugin, message, args);
    
    this.handlers.forEach(({ handler }) => {
      handler.handle(entry);
    });
  }

  debug(plugin: string, message: string, ...args: any[]): void {
    this.log('debug', plugin, message, ...args);
  }

  info(plugin: string, message: string, ...args: any[]): void {
    this.log('info', plugin, message, ...args);
  }

  warn(plugin: string, message: string, ...args: any[]): void {
    this.log('warn', plugin, message, ...args);
  }

  error(plugin: string, message: string, ...args: any[]): void {
    this.log('error', plugin, message, ...args);
  }

  child(context: string): LoggerService {
    return {
      debug: (plugin: string, message: string, ...args: any[]) => 
        this.debug(plugin, message, ...args),
      info: (plugin: string, message: string, ...args: any[]) => 
        this.info(plugin, message, ...args),
      warn: (plugin: string, message: string, ...args: any[]) => 
        this.warn(plugin, message, ...args),
      error: (plugin: string, message: string, ...args: any[]) => 
        this.error(plugin, message, ...args),
      child: (childContext: string) => this.child(`${context}:${childContext}`),
      setLevel: (level) => this.setLevel(level),
      getLevel: () => this.getLevel()
    };
  }

  setLevel(level: LogLevel): void {
    this.config.level = level;
    this.handlers.forEach(({ handler }) => {
      handler.setLevel(level);
    });
  }

  getLevel(): LogLevel {
    return this.config.level;
  }
}

/**
 * Logger 插件定义
 */
export default definePlugin<LoggerConfig>({
  manifest: manifest as any,
  lifecycle: {
    onLoad: async (core) => {
      // 获取配置
      const config = core.getConfig();
      
      // 创建Logger服务实例
      const loggerInstance: LoggerService = new LoggerServiceImpl(config);
      
      // 注册服务到全局注册表
      // 类型安全：'core:logger' 和 loggerInstance 的类型被自动校验
      const registered = core.services.register(LoggerServiceName, loggerInstance);
      
      if (!registered) {
        throw new Error('Failed to register logger service');
      }

      // 记录日志
      loggerInstance.info('logger', 'Logger service registered successfully');
    },

    onEnable: async (core) => {
      // 获取logger服务并记录启用日志
      const logger = core.services.get(LoggerServiceName);
      if (logger && 'info' in logger) {
        (logger as any).info('logger', 'Logger plugin enabled');
      }
    },

    onDisable: async (core) => {
      // 获取logger服务并记录禁用日志
      const logger = core.services.get(LoggerServiceName);
      if (logger && 'info' in logger) {
        (logger as any).info('logger', 'Logger plugin disabled');
      }
    }
  },

  configValidator: (config: LoggerConfig) => {
    const errors: string[] = [];

    if (!config.level || !['debug', 'info', 'warn', 'error'].includes(config.level)) {
      errors.push('Invalid log level');
    }

    if (!config.output || !['console', 'file', 'both'].includes(config.output)) {
      errors.push('Invalid output target');
    }

    if ((config.output === 'file' || config.output === 'both') && !config.filePath) {
      errors.push('File path is required when output includes file');
    }

    if (config.maxFileSize && config.maxFileSize < 1024) {
      errors.push('Max file size must be at least 1024 bytes');
    }

    if (config.maxFiles && config.maxFiles < 1) {
      errors.push('Max files must be at least 1');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
});
