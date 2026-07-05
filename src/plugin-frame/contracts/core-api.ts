/**
 * 高级类型API接口
 * 利用映射类型，实现前所未有的类型安全
 */

import type { ServiceMap, EventMap, PluginConfigMap } from './registry';
import type { ServiceName, EventName, PluginName, ScopeName } from './brands';

/**
 * 服务注册表接口
 * 使用映射类型：K 必须是 ServiceMap 的键，返回类型是 ServiceMap[K]
 */
export interface ServiceRegistry {
  /**
   * 注册服务
   * @param name 服务名称，必须是 ServiceMap 中已定义的键
   * @param instance 服务实例，类型必须匹配 ServiceMap[K]
   * @returns 是否注册成功
   */
  register<K extends keyof ServiceMap>(name: K, instance: ServiceMap[K]): boolean;
  
  /**
   * 获取服务
   * @param name 服务名称，必须是 ServiceMap 中已定义的键
   * @returns 服务实例，类型为 ServiceMap[K] | undefined
   */
  get<K extends keyof ServiceMap>(name: K): ServiceMap[K] | undefined;
  
  /**
   * 检查服务是否存在
   * @param name 服务名称
   * @returns 是否存在
   */
  has<K extends keyof ServiceMap>(name: K): boolean;
  
  /**
   * 注销服务
   * @param name 服务名称
   * @returns 是否注销成功
   */
  unregister<K extends keyof ServiceMap>(name: K): boolean;
  
  /**
   * 获取所有已注册的服务名称
   */
  getRegisteredServices(): (keyof ServiceMap)[];
}

/**
 * 事件总线接口
 * 载荷类型由事件名决定
 */
export interface EventBus {
  /**
   * 触发事件
   * @param name 事件名称，必须是 EventMap 中已定义的键
   * @param payload 事件载荷，类型必须匹配 EventMap[K]
   */
  emit<K extends keyof EventMap>(name: K, payload: EventMap[K]): void;
  
  /**
   * 监听事件
   * @param name 事件名称，必须是 EventMap 中已定义的键
   * @param listener 事件监听器，载荷类型为 EventMap[K]
   * @returns 取消监听的函数
   */
  on<K extends keyof EventMap>(name: K, listener: (payload: EventMap[K]) => void): () => void;
  
  /**
   * 监听所有事件
   * @param listener 事件监听器
   * @returns 取消监听的函数
   */
  onAll(listener: (name: string, payload: any) => void): () => void;
  
  /**
   * 一次性监听事件
   * @param name 事件名称
   * @param listener 事件监听器
   * @returns Promise，在事件触发时解析
   */
  once<K extends keyof EventMap>(name: K): Promise<EventMap[K]>;
  
  /**
   * 移除事件监听器
   * @param name 事件名称
   * @param listener 事件监听器
   */
  off<K extends keyof EventMap>(name: K, listener: (payload: EventMap[K]) => void): void;
  
  /**
   * 移除所有事件监听器
   */
  removeAllListeners(): void;
}

/**
 * 日志接口
 */
export interface Logger {
  /**
   * 调试日志
   */
  debug(message: string, ...args: any[]): void;
  
  /**
   * 信息日志
   */
  info(message: string, ...args: any[]): void;
  
  /**
   * 警告日志
   */
  warn(message: string, ...args: any[]): void;
  
  /**
   * 错误日志
   */
  error(message: string, ...args: any[]): void;
  
  /**
   * 创建子日志器
   * @param context 上下文
   */
  child(context: string): Logger;
}

/**
 * 配置接口
 */
export interface ConfigManager {
  /**
   * 获取配置值
   * @param key 配置键
   * @param defaultValue 默认值
   */
  get<T = any>(key: string, defaultValue?: T): T;
  
  /**
   * 设置配置值
   * @param key 配置键
   * @param value 配置值
   */
  set(key: string, value: any): void;
  
  /**
   * 检查配置是否存在
   * @param key 配置键
   */
  has(key: string): boolean;
  
  /**
   * 删除配置
   * @param key 配置键
   */
  delete(key: string): boolean;
  
  /**
   * 获取所有配置
   */
  getAll(): Record<string, any>;
  
  /**
   * 清空所有配置
   */
  clear(): void;
}

/**
 * 核心API接口
 * 现在是泛型，允许插件注入自己的配置类型
 */
export interface CoreAPI<TConfig = unknown> {
  /** 插件自身信息 */
  readonly self: { 
    name: PluginName; 
    version: string;
    scope: ScopeName;
  };
  
  /** 服务注册表 */
  readonly services: ServiceRegistry;
  
  /** 事件总线 */
  readonly eventBus: EventBus;
  
  /** 日志器 */
  readonly log: Logger;
  
  /** 配置管理器 */
  readonly config: ConfigManager;
  
  /** 获取当前作用域 */
  getCurrentScope(): ScopeName;
  
  /** 切换作用域 */
  switchScope(scope: ScopeName): Promise<void>;
  
  /** 获取插件配置（强类型） */
  getConfig(): Readonly<TConfig>;
  
  /** 更新插件配置 */
  updateConfig(updates: Partial<TConfig>): void;
  
  /** 获取其他插件信息 */
  getPluginInfo(name: PluginName): { name: PluginName; version: string; enabled: boolean } | undefined;
  
  /** 获取所有插件信息 */
  getAllPlugins(): Array<{ name: PluginName; version: string; enabled: boolean }>;
}

/**
 * 插件生命周期接口
 */
export interface Lifecycle<TConfig = unknown> {
  /**
   * 插件加载时调用
   * @param core 核心API实例
   */
  onLoad: (core: CoreAPI<TConfig>) => Promise<void>;
  
  /**
   * 插件启用时调用
   * @param core 核心API实例
   */
  onEnable: (core: CoreAPI<TConfig>) => Promise<void>;
  
  /**
   * 插件禁用时调用
   * @param core 核心API实例
   */
  onDisable: (core: CoreAPI<TConfig>) => Promise<void>;
  
  /**
   * 插件卸载时调用
   * @param core 核心API实例
   */
  onUnload?: (core: CoreAPI<TConfig>) => Promise<void>;
}

/**
 * 插件定义对象，包含元数据和生命周期实现
 */
export interface PluginDef<TConfig = unknown> {
  /** 插件清单 */
  manifest: import('./manifest').Manifest;
  
  /** 生命周期实现 */
  lifecycle: Lifecycle<TConfig>;
  
  /** 插件配置验证器 */
  configValidator?: (config: TConfig) => { valid: boolean; errors: string[] };
}

/**
 * 辅助函数：提供类型推断，强制开发者遵循 PluginDef 结构
 */
export const definePlugin = <TConfig = unknown>(
  definition: PluginDef<TConfig>
): PluginDef<TConfig> => {
  return definition;
};

/**
 * 类型工具函数
 */
export namespace TypeUtils {
  /**
   * 提取服务类型
   */
  export type ExtractServiceType<K extends keyof ServiceMap> = ServiceMap[K];
  
  /**
   * 提取事件载荷类型
   */
  export type ExtractEventPayloadType<K extends keyof EventMap> = EventMap[K];
  
  /**
   * 提取插件配置类型
   */
  export type ExtractPluginConfigType<K extends keyof PluginConfigMap> = PluginConfigMap[K];
  
  /**
   * 检查服务是否已注册
   */
  export type HasService<K extends string> = K extends keyof ServiceMap ? true : false;
  
  /**
   * 检查事件是否已注册
   */
  export type HasEvent<K extends string> = K extends keyof EventMap ? true : false;
  
  /**
   * 检查插件配置是否已注册
   */
  export type HasPluginConfig<K extends string> = K extends keyof PluginConfigMap ? true : false;
}
