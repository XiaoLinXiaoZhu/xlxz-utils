/**
 * Storage 插件类型定义
 */

import type { ServiceName } from '../../contracts/brands';

/**
 * Storage 服务名称
 */
export const StorageServiceName = 'core:storage' as ServiceName;

/**
 * Storage 服务接口
 */
export interface StorageService {
  /**
   * 设置存储项
   */
  set<T = any>(key: string, value: T): Promise<void>;
  
  /**
   * 获取存储项
   */
  get<T = any>(key: string, defaultValue?: T): Promise<T | undefined>;
  
  /**
   * 删除存储项
   */
  delete(key: string): Promise<boolean>;
  
  /**
   * 检查存储项是否存在
   */
  has(key: string): Promise<boolean>;
  
  /**
   * 清空所有存储项
   */
  clear(): Promise<void>;
  
  /**
   * 获取所有存储项的键
   */
  keys(): Promise<string[]>;
  
  /**
   * 获取存储项数量
   */
  size(): Promise<number>;
  
  /**
   * 批量设置存储项
   */
  setMany(items: Record<string, any>): Promise<void>;
  
  /**
   * 批量获取存储项
   */
  getMany<T = any>(keys: string[]): Promise<Record<string, T>>;
  
  /**
   * 批量删除存储项
   */
  deleteMany(keys: string[]): Promise<string[]>;
}

/**
 * Storage 插件配置
 */
export interface StorageConfig {
  /** 存储驱动 */
  driver: 'memory' | 'localStorage' | 'indexedDB' | 'file';
  /** 存储前缀 */
  prefix: string;
  /** 是否启用压缩 */
  compress: boolean;
  /** 是否启用加密 */
  encrypt: boolean;
  /** 加密密钥（当encrypt为true时必需） */
  encryptionKey?: string;
  /** 最大存储大小（字节） */
  maxSize?: number;
  /** 存储过期时间（毫秒） */
  ttl?: number;
  /** 是否启用版本控制 */
  versioning: boolean;
  /** 当前版本 */
  version?: string;
}

/**
 * 存储项接口
 */
export interface StorageItem<T = any> {
  /** 键 */
  key: string;
  /** 值 */
  value: T;
  /** 创建时间 */
  createdAt: Date;
  /** 更新时间 */
  updatedAt: Date;
  /** 过期时间 */
  expiresAt?: Date;
  /** 版本 */
  version?: string;
  /** 是否压缩 */
  compressed?: boolean;
  /** 是否加密 */
  encrypted?: boolean;
}

/**
 * 存储驱动接口
 */
export interface StorageDriver {
  /**
   * 初始化驱动
   */
  init(): Promise<void>;
  
  /**
   * 设置存储项
   */
  set(key: string, value: any): Promise<void>;
  
  /**
   * 获取存储项
   */
  get(key: string): Promise<any>;
  
  /**
   * 删除存储项
   */
  delete(key: string): Promise<boolean>;
  
  /**
   * 检查存储项是否存在
   */
  has(key: string): Promise<boolean>;
  
  /**
   * 清空所有存储项
   */
  clear(): Promise<void>;
  
  /**
   * 获取所有键
   */
  keys(): Promise<string[]>;
  
  /**
   * 销毁驱动
   */
  destroy(): Promise<void>;
}

/**
 * 内存存储驱动
 */
export class MemoryStorageDriver implements StorageDriver {
  private storage = new Map<string, any>();

  async init(): Promise<void> {
    // 内存存储无需初始化
  }

  async set(key: string, value: any): Promise<void> {
    this.storage.set(key, value);
  }

  async get(key: string): Promise<any> {
    return this.storage.get(key);
  }

  async delete(key: string): Promise<boolean> {
    return this.storage.delete(key);
  }

  async has(key: string): Promise<boolean> {
    return this.storage.has(key);
  }

  async clear(): Promise<void> {
    this.storage.clear();
  }

  async keys(): Promise<string[]> {
    return Array.from(this.storage.keys());
  }

  async destroy(): Promise<void> {
    this.storage.clear();
  }
}

/**
 * LocalStorage 存储驱动
 */
export class LocalStorageDriver implements StorageDriver {
  private prefix: string;

  constructor(prefix: string = '') {
    this.prefix = prefix;
  }

  private getKey(key: string): string {
    return this.prefix ? `${this.prefix}:${key}` : key;
  }

  async init(): Promise<void> {
    // LocalStorage 无需初始化
  }

  async set(key: string, value: any): Promise<void> {
    const fullKey = this.getKey(key);
    localStorage.setItem(fullKey, JSON.stringify(value));
  }

  async get(key: string): Promise<any> {
    const fullKey = this.getKey(key);
    const item = localStorage.getItem(fullKey);
    return item ? JSON.parse(item) : undefined;
  }

  async delete(key: string): Promise<boolean> {
    const fullKey = this.getKey(key);
    if (localStorage.getItem(fullKey)) {
      localStorage.removeItem(fullKey);
      return true;
    }
    return false;
  }

  async has(key: string): Promise<boolean> {
    const fullKey = this.getKey(key);
    return localStorage.getItem(fullKey) !== null;
  }

  async clear(): Promise<void> {
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith(this.prefix + ':')) {
        localStorage.removeItem(key);
      }
    });
  }

  async keys(): Promise<string[]> {
    const keys = Object.keys(localStorage);
    return keys
      .filter(key => key.startsWith(this.prefix + ':'))
      .map(key => key.substring(this.prefix.length + 1));
  }

  async destroy(): Promise<void> {
    await this.clear();
  }
}

// 【关键】使用模块增强，向全局 ServiceMap "注册" 自己的服务类型
declare module '../../contracts/registry' {
  interface ServiceMap {
    [StorageServiceName]: StorageService;
  }
  
  interface PluginConfigMap {
    'storage': StorageConfig;
  }
  
  interface PluginDependencyMap {
    'storage': ['logger'];
  }
}
