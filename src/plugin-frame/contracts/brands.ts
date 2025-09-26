/**
 * 品牌类型 (Branded Types)
 * 防止普通的 string 被误用，为关键标识符创建品牌类型
 */

/**
 * 品牌类型基础定义
 */
export type Brand<K, T> = K & { __brand: T };

/**
 * 插件名称品牌类型
 */
export type PluginName = Brand<string, 'PluginName'>;

/**
 * 服务名称品牌类型
 */
export type ServiceName = Brand<string, 'ServiceName'>;

/**
 * 事件名称品牌类型 - 使用模板字面量强制命名格式 (namespace:event)
 */
export type EventName = Brand<string & `${string}:${string}`, 'EventName'>;

/**
 * 作用域名称品牌类型
 */
export type ScopeName = Brand<string, 'ScopeName'>;

/**
 * 配置键品牌类型
 */
export type ConfigKey = Brand<string, 'ConfigKey'>;

/**
 * 创建品牌类型的辅助函数
 */
export const createBrand = <T>() => <K extends string>(value: K): Brand<K, T> => value as Brand<K, T>;

/**
 * 创建插件名称
 */
export const createPluginName = createBrand<'PluginName'>();

/**
 * 创建服务名称
 */
export const createServiceName = createBrand<'ServiceName'>();

/**
 * 创建事件名称
 */
export const createEventName = createBrand<'EventName'>();

/**
 * 创建作用域名称
 */
export const createScopeName = createBrand<'ScopeName'>();

/**
 * 创建配置键
 */
export const createConfigKey = createBrand<'ConfigKey'>();

/**
 * 类型守卫函数
 */
export const isPluginName = (value: string): value is PluginName => {
  return typeof value === 'string' && value.length > 0;
};

export const isServiceName = (value: string): value is ServiceName => {
  return typeof value === 'string' && value.length > 0;
};

export const isEventName = (value: string): value is EventName => {
  return typeof value === 'string' && value.includes(':');
};

export const isScopeName = (value: string): value is ScopeName => {
  return typeof value === 'string' && value.length > 0;
};
