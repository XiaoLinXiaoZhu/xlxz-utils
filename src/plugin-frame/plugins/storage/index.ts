/**
 * Storage 插件实现
 */

import { definePlugin } from '../../contracts';
import { 
  StorageServiceName, 
  StorageService, 
  StorageConfig, 
  StorageItem,
  MemoryStorageDriver,
  LocalStorageDriver
} from './types';
import manifest from './manifest.json';

/**
 * Storage 服务实现
 */
class StorageServiceImpl implements StorageService {
  private driver: MemoryStorageDriver | LocalStorageDriver;
  private config: StorageConfig;
  private logger: any; // Logger service will be injected

  constructor(config: StorageConfig, logger?: any) {
    this.config = config;
    this.logger = logger;
    
    // 根据配置选择存储驱动
    switch (config.driver) {
      case 'memory':
        this.driver = new MemoryStorageDriver();
        break;
      case 'localStorage':
        this.driver = new LocalStorageDriver(config.prefix);
        break;
      default:
        throw new Error(`Unsupported storage driver: ${config.driver}`);
    }
  }

  private async init(): Promise<void> {
    await this.driver.init();
    this.logger?.info('storage', 'Storage service initialized', { driver: this.config.driver });
  }

  private createStorageItem<T>(key: string, value: T): StorageItem<T> {
    const now = new Date();
    return {
      key,
      value,
      createdAt: now,
      updatedAt: now,
      expiresAt: this.config.ttl ? new Date(now.getTime() + this.config.ttl) : undefined,
      version: this.config.versioning ? this.config.version : undefined,
      compressed: this.config.compress,
      encrypted: this.config.encrypt
    };
  }

  private isExpired(item: StorageItem): boolean {
    if (!item.expiresAt) return false;
    return new Date() > item.expiresAt;
  }

  private async getStorageItem<T>(key: string): Promise<StorageItem<T> | undefined> {
    try {
      const item = await this.driver.get(key);
      if (!item) return undefined;

      const storageItem = item as StorageItem<T>;
      
      // 检查是否过期
      if (this.isExpired(storageItem)) {
        await this.driver.delete(key);
        return undefined;
      }

      return storageItem;
    } catch (error) {
      this.logger?.error('storage', 'Failed to get storage item', { key, error });
      return undefined;
    }
  }

  async set<T = any>(key: string, value: T): Promise<void> {
    try {
      const item = this.createStorageItem(key, value);
      await this.driver.set(key, item);
      this.logger?.debug('storage', 'Storage item set', { key });
    } catch (error) {
      this.logger?.error('storage', 'Failed to set storage item', { key, error });
      throw error;
    }
  }

  async get<T = any>(key: string, defaultValue?: T): Promise<T | undefined> {
    try {
      const item = await this.getStorageItem<T>(key);
      if (!item) return defaultValue;
      return item.value;
    } catch (error) {
      this.logger?.error('storage', 'Failed to get storage item', { key, error });
      return defaultValue;
    }
  }

  async delete(key: string): Promise<boolean> {
    try {
      const result = await this.driver.delete(key);
      this.logger?.debug('storage', 'Storage item deleted', { key, result });
      return result;
    } catch (error) {
      this.logger?.error('storage', 'Failed to delete storage item', { key, error });
      return false;
    }
  }

  async has(key: string): Promise<boolean> {
    try {
      const item = await this.getStorageItem(key);
      return item !== undefined;
    } catch (error) {
      this.logger?.error('storage', 'Failed to check storage item', { key, error });
      return false;
    }
  }

  async clear(): Promise<void> {
    try {
      await this.driver.clear();
      this.logger?.info('storage', 'Storage cleared');
    } catch (error) {
      this.logger?.error('storage', 'Failed to clear storage', { error });
      throw error;
    }
  }

  async keys(): Promise<string[]> {
    try {
      return await this.driver.keys();
    } catch (error) {
      this.logger?.error('storage', 'Failed to get storage keys', { error });
      return [];
    }
  }

  async size(): Promise<number> {
    try {
      const keys = await this.keys();
      return keys.length;
    } catch (error) {
      this.logger?.error('storage', 'Failed to get storage size', { error });
      return 0;
    }
  }

  async setMany(items: Record<string, any>): Promise<void> {
    try {
      const promises = Object.entries(items).map(([key, value]) => this.set(key, value));
      await Promise.all(promises);
      this.logger?.debug('storage', 'Multiple storage items set', { count: Object.keys(items).length });
    } catch (error) {
      this.logger?.error('storage', 'Failed to set multiple storage items', { error });
      throw error;
    }
  }

  async getMany<T = any>(keys: string[]): Promise<Record<string, T>> {
    try {
      const promises = keys.map(async (key) => {
        const value = await this.get<T>(key);
        return [key, value] as [string, T | undefined];
      });
      
      const results = await Promise.all(promises);
      const result: Record<string, T> = {};
      
      results.forEach(([key, value]) => {
        if (value !== undefined) {
          result[key] = value;
        }
      });
      
      return result;
    } catch (error) {
      this.logger?.error('storage', 'Failed to get multiple storage items', { error });
      return {};
    }
  }

  async deleteMany(keys: string[]): Promise<string[]> {
    try {
      const promises = keys.map(async (key) => {
        const deleted = await this.delete(key);
        return deleted ? key : null;
      });
      
      const results = await Promise.all(promises);
      const deletedKeys = results.filter((key): key is string => key !== null);
      
      this.logger?.debug('storage', 'Multiple storage items deleted', { 
        requested: keys.length, 
        deleted: deletedKeys.length 
      });
      
      return deletedKeys;
    } catch (error) {
      this.logger?.error('storage', 'Failed to delete multiple storage items', { error });
      return [];
    }
  }
}

/**
 * Storage 插件定义
 */
export default definePlugin<StorageConfig>({
  manifest: manifest as any,
  lifecycle: {
    onLoad: async (core) => {
      // 获取配置
      const config = core.getConfig();
      
      // 获取logger服务（依赖）
      const logger = core.services.get('core:logger' as any);
      
      // 创建Storage服务实例
      const storageInstance = new StorageServiceImpl(config, logger);
      // 初始化存储实例
      await (storageInstance as any).init();
      
      // 注册服务到全局注册表
      // 类型安全：'core:storage' 和 storageInstance 的类型被自动校验
      const registered = core.services.register(StorageServiceName, storageInstance);
      
      if (!registered) {
        throw new Error('Failed to register storage service');
      }

      // 记录日志
      if (logger && 'info' in logger) {
        (logger as any).info('storage', 'Storage service registered successfully', { 
          driver: config.driver,
          prefix: config.prefix 
        });
      }
    },

    onEnable: async (core) => {
      // 获取logger服务并记录启用日志
      const logger = core.services.get('core:logger' as any);
      if (logger && 'info' in logger) {
        (logger as any).info('storage', 'Storage plugin enabled');
      }
    },

    onDisable: async (core) => {
      // 获取logger服务并记录禁用日志
      const logger = core.services.get('core:logger' as any);
      if (logger && 'info' in logger) {
        (logger as any).info('storage', 'Storage plugin disabled');
      }
    }
  },

  configValidator: (config: StorageConfig) => {
    const errors: string[] = [];

    if (!config.driver || !['memory', 'localStorage', 'indexedDB', 'file'].includes(config.driver)) {
      errors.push('Invalid storage driver');
    }

    if (!config.prefix || typeof config.prefix !== 'string') {
      errors.push('Storage prefix is required');
    }

    if (config.encrypt && !config.encryptionKey) {
      errors.push('Encryption key is required when encryption is enabled');
    }

    if (config.encryptionKey && config.encryptionKey.length < 16) {
      errors.push('Encryption key must be at least 16 characters long');
    }

    if (config.maxSize && config.maxSize < 1024) {
      errors.push('Max size must be at least 1024 bytes');
    }

    if (config.ttl && config.ttl < 1000) {
      errors.push('TTL must be at least 1000 milliseconds');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
});
