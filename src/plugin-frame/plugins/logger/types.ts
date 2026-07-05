/**
 * Logger 插件类型定义
 */

import type { ServiceName } from '../../contracts/brands';

/**
 * Logger 服务名称
 */
export const LoggerServiceName = 'core:logger' as ServiceName;

/**
 * Logger 服务接口
 */
export interface LoggerService {
  /**
   * 调试日志
   */
  debug(plugin: string, message: string, ...args: any[]): void;
  
  /**
   * 信息日志
   */
  info(plugin: string, message: string, ...args: any[]): void;
  
  /**
   * 警告日志
   */
  warn(plugin: string, message: string, ...args: any[]): void;
  
  /**
   * 错误日志
   */
  error(plugin: string, message: string, ...args: any[]): void;
  
  /**
   * 创建子日志器
   */
  child(context: string): LoggerService;
  
  /**
   * 设置日志级别
   */
  setLevel(level: LogLevel): void;
  
  /**
   * 获取当前日志级别
   */
  getLevel(): LogLevel;
}

/**
 * 日志级别
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * Logger 插件配置
 */
export interface LoggerConfig {
  /** 日志级别 */
  level: LogLevel;
  /** 输出目标 */
  output: 'console' | 'file' | 'both';
  /** 是否包含时间戳 */
  timestamp: boolean;
  /** 是否包含插件名称 */
  includePlugin: boolean;
  /** 文件路径（当output为file或both时） */
  filePath?: string;
  /** 最大文件大小（字节） */
  maxFileSize?: number;
  /** 最大文件数量 */
  maxFiles?: number;
}

/**
 * 日志条目
 */
export interface LogEntry {
  /** 时间戳 */
  timestamp: Date;
  /** 日志级别 */
  level: LogLevel;
  /** 插件名称 */
  plugin: string;
  /** 消息 */
  message: string;
  /** 额外参数 */
  args: any[];
  /** 上下文 */
  context?: string;
}

/**
 * 日志处理器接口
 */
export interface LogHandler {
  /**
   * 处理日志条目
   */
  handle(entry: LogEntry): void;
  
  /**
   * 设置日志级别
   */
  setLevel(level: LogLevel): void;
  
  /**
   * 获取日志级别
   */
  getLevel(): LogLevel;
  
  /**
   * 销毁处理器
   */
  destroy(): void;
}

/**
 * 控制台日志处理器
 */
export class ConsoleLogHandler implements LogHandler {
  private level: LogLevel = 'info';
  private levelPriority = { debug: 0, info: 1, warn: 2, error: 3 };

  constructor(level: LogLevel = 'info') {
    this.level = level;
  }

  handle(entry: LogEntry): void {
    if (this.levelPriority[entry.level] < this.levelPriority[this.level]) {
      return;
    }

    const timestamp = entry.timestamp.toISOString();
    const prefix = `[${timestamp}] [${entry.level.toUpperCase()}] [${entry.plugin}]`;
    const message = entry.context ? `${prefix} [${entry.context}] ${entry.message}` : `${prefix} ${entry.message}`;

    const consoleMethod = console[entry.level as keyof Console] as Function;
    if (consoleMethod) {
      consoleMethod(message, ...entry.args);
    }
  }

  setLevel(level: LogLevel): void {
    this.level = level;
  }

  getLevel(): LogLevel {
    return this.level;
  }

  destroy(): void {
    // 控制台处理器无需清理
  }
}

/**
 * 文件日志处理器
 */
export class FileLogHandler implements LogHandler {
  private level: LogLevel = 'info';
  private levelPriority = { debug: 0, info: 1, warn: 2, error: 3 };
  private filePath: string;
  private maxFileSize: number;
  private maxFiles: number;

  constructor(
    filePath: string,
    level: LogLevel = 'info',
    maxFileSize: number = 10 * 1024 * 1024, // 10MB
    maxFiles: number = 5
  ) {
    this.filePath = filePath;
    this.level = level;
    this.maxFileSize = maxFileSize;
    this.maxFiles = maxFiles;
  }

  handle(entry: LogEntry): void {
    if (this.levelPriority[entry.level] < this.levelPriority[this.level]) {
      return;
    }

    // 简化实现，实际项目中可以使用文件系统API
    const timestamp = entry.timestamp.toISOString();
    const logLine = `[${timestamp}] [${entry.level.toUpperCase()}] [${entry.plugin}] ${entry.message}\n`;
    
    // 这里应该写入文件，简化实现
    console.log('File log:', logLine.trim());
  }

  setLevel(level: LogLevel): void {
    this.level = level;
  }

  getLevel(): LogLevel {
    return this.level;
  }

  destroy(): void {
    // 文件处理器清理逻辑
  }
}

// 【关键】使用模块增强，向全局 ServiceMap "注册" 自己的服务类型
declare module '../../contracts/registry' {
  interface ServiceMap {
    [LoggerServiceName]: LoggerService;
  }
  
  interface PluginConfigMap {
    'logger': LoggerConfig;
  }
}
