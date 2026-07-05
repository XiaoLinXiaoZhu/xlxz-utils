/**
 * 插件定义和类型
 */

import type { CoreAPI, Lifecycle, PluginDef, definePlugin } from './core-api';
import type { Manifest } from './manifest';

// 重新导出核心类型
export type { CoreAPI, Lifecycle, PluginDef, definePlugin } from './core-api';
export type { Manifest } from './manifest';

/**
 * 插件状态枚举
 */
export enum PluginStatus {
  /** 未加载 */
  UNLOADED = 'unloaded',
  /** 已加载 */
  LOADED = 'loaded',
  /** 已启用 */
  ENABLED = 'enabled',
  /** 已禁用 */
  DISABLED = 'disabled',
  /** 已卸载 */
  UNLOADED_FINAL = 'unloaded_final'
}

/**
 * 插件实例接口
 */
export interface PluginInstance<TConfig = unknown> {
  /** 插件定义 */
  definition: PluginDef<TConfig>;
  /** 插件状态 */
  status: PluginStatus;
  /** 插件配置 */
  config: TConfig;
  /** 插件错误 */
  error?: Error;
  /** 插件加载时间 */
  loadTime?: Date;
  /** 插件启用时间 */
  enableTime?: Date;
}

/**
 * 插件管理器接口
 */
export interface PluginManager {
  /**
   * 注册插件
   * @param definition 插件定义
   */
  register<TConfig = unknown>(definition: PluginDef<TConfig>): Promise<void>;
  
  /**
   * 卸载插件
   * @param name 插件名称
   */
  unregister(name: string): Promise<void>;
  
  /**
   * 启用插件
   * @param name 插件名称
   */
  enable(name: string): Promise<void>;
  
  /**
   * 禁用插件
   * @param name 插件名称
   */
  disable(name: string): Promise<void>;
  
  /**
   * 获取插件实例
   * @param name 插件名称
   */
  getPlugin<TConfig = unknown>(name: string): PluginInstance<TConfig> | undefined;
  
  /**
   * 获取所有插件
   */
  getAllPlugins(): PluginInstance<any>[];
  
  /**
   * 检查插件是否已注册
   * @param name 插件名称
   */
  isRegistered(name: string): boolean;
  
  /**
   * 检查插件是否已启用
   * @param name 插件名称
   */
  isEnabled(name: string): boolean;
  
  /**
   * 获取插件依赖
   * @param name 插件名称
   */
  getDependencies(name: string): string[];
  
  /**
   * 获取依赖此插件的其他插件
   * @param name 插件名称
   */
  getDependents(name: string): string[];
}

/**
 * 插件发现接口
 */
export interface PluginDiscovery {
  /**
   * 发现插件
   * @param paths 搜索路径
   */
  discover(paths: string[]): Promise<PluginDef<any>[]>;
  
  /**
   * 加载插件
   * @param path 插件路径
   */
  loadPlugin(path: string): Promise<PluginDef<any>>;
  
  /**
   * 验证插件
   * @param definition 插件定义
   */
  validatePlugin(definition: PluginDef<any>): { valid: boolean; errors: string[] };
}

/**
 * 插件加载器接口
 */
export interface PluginLoader {
  /**
   * 加载插件
   * @param definition 插件定义
   * @param core 核心API
   */
  load<TConfig>(definition: PluginDef<TConfig>, core: CoreAPI<TConfig>): Promise<void>;
  
  /**
   * 卸载插件
   * @param name 插件名称
   */
  unload(name: string): Promise<void>;
  
  /**
   * 启用插件
   * @param name 插件名称
   */
  enable(name: string): Promise<void>;
  
  /**
   * 禁用插件
   * @param name 插件名称
   */
  disable(name: string): Promise<void>;
}

/**
 * 插件工具函数
 */
export namespace PluginUtils {
  /**
   * 创建插件定义
   * @param manifest 插件清单
   * @param lifecycle 生命周期实现
   * @param configValidator 配置验证器
   */
  export function createPluginDef<TConfig = unknown>(
    manifest: Manifest,
    lifecycle: Lifecycle<TConfig>,
    configValidator?: (config: TConfig) => { valid: boolean; errors: string[] }
  ): PluginDef<TConfig> {
    return {
      manifest,
      lifecycle,
      configValidator
    };
  }
  
  /**
   * 验证插件定义
   * @param definition 插件定义
   */
  export function validatePluginDef(definition: PluginDef<any>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    // 检查必需字段
    if (!definition.manifest) {
      errors.push('Plugin manifest is required');
    }
    
    if (!definition.lifecycle) {
      errors.push('Plugin lifecycle is required');
    }
    
    // 检查生命周期方法
    if (definition.lifecycle) {
      if (typeof definition.lifecycle.onLoad !== 'function') {
        errors.push('onLoad method is required');
      }
      
      if (typeof definition.lifecycle.onEnable !== 'function') {
        errors.push('onEnable method is required');
      }
      
      if (typeof definition.lifecycle.onDisable !== 'function') {
        errors.push('onDisable method is required');
      }
    }
    
    // 验证清单
    if (definition.manifest) {
      // 简化清单验证，避免循环依赖
      const manifest = definition.manifest;
      if (!manifest.name) errors.push('Plugin name is required');
      if (!manifest.version) errors.push('Plugin version is required');
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
  
  /**
   * 检查插件兼容性
   * @param definition 插件定义
   * @param coreVersion 核心版本
   */
  export function checkCompatibility(definition: PluginDef<any>, coreVersion: string): boolean {
    // 这里可以实现版本兼容性检查逻辑
    // 简化实现，实际项目中可以使用 semver 等库
    return true;
  }
  
  /**
   * 生成插件唯一ID
   * @param name 插件名称
   * @param version 插件版本
   */
  export function generatePluginId(name: string, version: string): string {
    return `${name}@${version}`;
  }
  
  /**
   * 解析插件ID
   * @param id 插件ID
   */
  export function parsePluginId(id: string): { name: string; version: string } | null {
    const match = id.match(/^(.+)@(.+)$/);
    if (!match) return null;
    
    return {
      name: match[1],
      version: match[2]
    };
  }
}
