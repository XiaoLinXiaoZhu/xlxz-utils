/**
 * 全局类型注册表 (The Global Type Registry)
 * 这是整个架构最核心的创新。一个集中的地方定义应用中所有可用的服务和事件及其对应的类型。
 * 插件可以通过模块增强（Module Augmentation）来向这个注册表"注册"自己的类型。
 */

/**
 * 应用中所有服务的名称到其类型的映射。
 * 插件可以通过模块增强来扩展此接口。
 * 
 * @example
 * declare module '@/contracts/registry' {
 *   interface ServiceMap {
 *     'core:logger': LoggerService;
 *     'core:storage': StorageService;
 *   }
 * }
 */
export interface ServiceMap {}

/**
 * 应用中所有事件的名称到其载荷（payload）类型的映射。
 * 插件可以通过模块增强来扩展此接口。
 * 
 * @example
 * declare module '@/contracts/registry' {
 *   interface EventMap {
 *     'core:plugin-loaded': { pluginName: string; version: string };
 *     'core:scope-changed': { from: string; to: string };
 *   }
 * }
 */
export interface EventMap {}

/**
 * 插件配置类型映射
 * 键为插件名称，值为该插件的配置类型
 * 
 * @example
 * declare module '@/contracts/registry' {
 *   interface PluginConfigMap {
 *     'logger': { level: 'debug' | 'info' | 'warn' | 'error'; output: 'console' | 'file' };
 *     'storage': { driver: 'memory' | 'localStorage' | 'indexedDB'; prefix: string };
 *   }
 * }
 */
export interface PluginConfigMap {}

/**
 * 插件依赖关系映射
 * 键为插件名称，值为该插件依赖的其他插件名称数组
 * 
 * @example
 * declare module '@/contracts/registry' {
 *   interface PluginDependencyMap {
 *     'storage': ['logger'];
 *     'api': ['logger', 'storage'];
 *   }
 * }
 */
export interface PluginDependencyMap {}

/**
 * 服务实例类型 - 用于运行时存储
 */
export type ServiceInstance = ServiceMap[keyof ServiceMap];

/**
 * 事件载荷类型 - 用于运行时处理
 */
export type EventPayload = EventMap[keyof EventMap];

/**
 * 插件配置类型 - 用于运行时处理
 */
export type PluginConfig = PluginConfigMap[keyof PluginConfigMap];

/**
 * 类型注册表工具函数
 */
export namespace RegistryUtils {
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
  
  /**
   * 获取服务类型
   */
  export type GetServiceType<K extends keyof ServiceMap> = ServiceMap[K];
  
  /**
   * 获取事件载荷类型
   */
  export type GetEventPayloadType<K extends keyof EventMap> = EventMap[K];
  
  /**
   * 获取插件配置类型
   */
  export type GetPluginConfigType<K extends keyof PluginConfigMap> = PluginConfigMap[K];
  
  /**
   * 获取所有已注册的服务名称
   */
  export type RegisteredServiceNames = keyof ServiceMap;
  
  /**
   * 获取所有已注册的事件名称
   */
  export type RegisteredEventNames = keyof EventMap;
  
  /**
   * 获取所有已注册的插件配置名称
   */
  export type RegisteredPluginConfigNames = keyof PluginConfigMap;
}
