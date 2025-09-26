/**
 * 类型驱动插件框架 v2.0 主入口
 * 导出所有核心功能和类型
 */

// 核心契约系统
export * from './contracts';

// 运行时核心
export * from './modules/runtime-core';

// 主应用
export { start, shutdown } from './main';
export { PluginDiscovery } from './main';

// 示例插件
export { default as loggerPlugin } from './plugins/logger';
export { default as storagePlugin } from './plugins/storage';

// 插件类型
export type { LoggerService, LoggerConfig } from './plugins/logger/types';
export type { StorageService, StorageConfig } from './plugins/storage/types';
