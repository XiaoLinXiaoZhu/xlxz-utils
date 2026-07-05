/**
 * 运行时核心模块
 * 消费强类型定义，提供运行时功能
 */

import type { 
  ServiceMap, 
  EventMap, 
  PluginConfigMap,
  ServiceRegistry,
  EventBus,
  Logger,
  ConfigManager,
  CoreAPI,
  PluginDef,
  PluginInstance,
} from '../../contracts';
import { PluginStatus } from '../../contracts/plugin';
import type { PluginName, ScopeName } from '../../contracts/brands';

/**
 * 运行时状态
 */
interface RuntimeState {
  services: Partial<ServiceMap>;
  plugins: Map<PluginName, PluginInstance<any>>;
  currentScope: ScopeName;
  eventListeners: Map<string, Set<Function>>;
  configs: Map<PluginName, any>;
}

/**
 * 创建运行时实例
 */
export const createRuntime = (initialScope: ScopeName) => {
  // 状态被封装在闭包内
  const state: RuntimeState = {
    services: {},
    plugins: new Map(),
    currentScope: initialScope,
    eventListeners: new Map(),
    configs: new Map()
  };

  /**
   * 服务注册表实现
   */
  const serviceRegistry: ServiceRegistry = {
    register<K extends keyof ServiceMap>(name: K, instance: ServiceMap[K]): boolean {
      if (state.services[name]) {
        return false; // 服务已存在
      }
      state.services[name] = instance;
      return true;
    },

    get<K extends keyof ServiceMap>(name: K): ServiceMap[K] | undefined {
      return state.services[name];
    },

    has<K extends keyof ServiceMap>(name: K): boolean {
      return name in state.services;
    },

    unregister<K extends keyof ServiceMap>(name: K): boolean {
      if (!(name in state.services)) {
        return false;
      }
      delete state.services[name];
      return true;
    },

    getRegisteredServices(): (keyof ServiceMap)[] {
      return Object.keys(state.services) as (keyof ServiceMap)[];
    }
  };

  /**
   * 事件总线实现
   */
  const eventBus: EventBus = {
    emit<K extends keyof EventMap>(name: K, payload: EventMap[K]): void {
      const listeners = state.eventListeners.get(name as string);
      if (listeners) {
        listeners.forEach(listener => {
          try {
            listener(payload);
          } catch (error) {
            console.error(`Error in event listener for ${name}:`, error);
          }
        });
      }
    },

    on<K extends keyof EventMap>(name: K, listener: (payload: EventMap[K]) => void): () => void {
      const key = name as string;
      if (!state.eventListeners.has(key)) {
        state.eventListeners.set(key, new Set());
      }
      state.eventListeners.get(key)!.add(listener);

      // 返回取消监听的函数
      return () => {
        const listeners = state.eventListeners.get(key);
        if (listeners) {
          listeners.delete(listener);
          if (listeners.size === 0) {
            state.eventListeners.delete(key);
          }
        }
      };
    },

    onAll(listener: (name: string, payload: any) => void): () => void {
      const wrappedListener = (payload: any) => {
        // 这里需要从事件名称推断，简化实现
        listener('*', payload);
      };
      
      return this.on('*' as any, wrappedListener);
    },

    once<K extends keyof EventMap>(name: K): Promise<EventMap[K]> {
      return new Promise((resolve) => {
        const unsubscribe = this.on(name, (payload) => {
          unsubscribe();
          resolve(payload);
        });
      });
    },

    off<K extends keyof EventMap>(name: K, listener: (payload: EventMap[K]) => void): void {
      const key = name as string;
      const listeners = state.eventListeners.get(key);
      if (listeners) {
        listeners.delete(listener);
        if (listeners.size === 0) {
          state.eventListeners.delete(key);
        }
      }
    },

    removeAllListeners(): void {
      state.eventListeners.clear();
    }
  };

  /**
   * 日志器实现
   */
  const createLogger = (context: string): Logger => {
    const log = (level: string, message: string, ...args: any[]) => {
      const timestamp = new Date().toISOString();
      const consoleMethod = console[level as keyof Console] as Function;
      if (consoleMethod) {
        consoleMethod(
          `[${timestamp}] [${level.toUpperCase()}] [${context}] ${message}`,
          ...args
        );
      }
    };

    return {
      debug: (message: string, ...args: any[]) => log('debug', message, ...args),
      info: (message: string, ...args: any[]) => log('info', message, ...args),
      warn: (message: string, ...args: any[]) => log('warn', message, ...args),
      error: (message: string, ...args: any[]) => log('error', message, ...args),
      child: (childContext: string) => createLogger(`${context}:${childContext}`)
    };
  };

  /**
   * 配置管理器实现
   */
  const createConfigManager = (pluginName: PluginName): ConfigManager => {
    return {
      get<T = any>(key: string, defaultValue?: T): T {
        const pluginConfig = state.configs.get(pluginName) || {};
        return pluginConfig[key] ?? defaultValue;
      },

      set(key: string, value: any): void {
        const pluginConfig = state.configs.get(pluginName) || {};
        pluginConfig[key] = value;
        state.configs.set(pluginName, pluginConfig);
      },

      has(key: string): boolean {
        const pluginConfig = state.configs.get(pluginName) || {};
        return key in pluginConfig;
      },

      delete(key: string): boolean {
        const pluginConfig = state.configs.get(pluginName) || {};
        if (key in pluginConfig) {
          delete pluginConfig[key];
          state.configs.set(pluginName, pluginConfig);
          return true;
        }
        return false;
      },

      getAll(): Record<string, any> {
        return { ...state.configs.get(pluginName) };
      },

      clear(): void {
        state.configs.set(pluginName, {});
      }
    };
  };

  /**
   * 为每个插件创建专属的、类型安全的API实例
   */
  const createApiForPlugin = <TConfig>(def: PluginDef<TConfig>): CoreAPI<TConfig> => {
    const pluginName = def.manifest.name as PluginName;
    const logger = createLogger(pluginName);
    const configManager = createConfigManager(pluginName);

    return Object.freeze({
      self: { 
        name: pluginName, 
        version: def.manifest.version,
        scope: state.currentScope
      },
      services: serviceRegistry,
      eventBus,
      log: logger,
      config: configManager,
      
      getCurrentScope(): ScopeName {
        return state.currentScope;
      },

      async switchScope(scope: ScopeName): Promise<void> {
        const oldScope = state.currentScope;
        state.currentScope = scope;
        
        // 触发作用域切换事件
        eventBus.emit('core:scope-changed' as any, {
          from: oldScope,
          to: scope
        });
      },

      getConfig(): Readonly<TConfig> {
        return Object.freeze(state.configs.get(pluginName) || {}) as Readonly<TConfig>;
      },

      updateConfig(updates: Partial<TConfig>): void {
        const currentConfig = state.configs.get(pluginName) || {};
        const newConfig = { ...currentConfig, ...updates };
        state.configs.set(pluginName, newConfig);
      },

      getPluginInfo(name: PluginName): { name: PluginName; version: string; enabled: boolean } | undefined {
        const plugin = state.plugins.get(name);
        if (!plugin) return undefined;
        
        return {
          name: plugin.definition.manifest.name as PluginName,
          version: plugin.definition.manifest.version,
          enabled: plugin.status === PluginStatus.ENABLED
        };
      },

      getAllPlugins(): Array<{ name: PluginName; version: string; enabled: boolean }> {
        return Array.from(state.plugins.values()).map(plugin => ({
          name: plugin.definition.manifest.name as PluginName,
          version: plugin.definition.manifest.version,
          enabled: plugin.status === PluginStatus.ENABLED
        }));
      }
    });
  };

  /**
   * 注册插件
   */
  const registerPlugin = async <TConfig>(def: PluginDef<TConfig>): Promise<void> => {
    const pluginName = def.manifest.name as PluginName;
    
    if (state.plugins.has(pluginName)) {
      throw new Error(`Plugin ${pluginName} is already registered`);
    }

    // 创建插件实例
    const pluginInstance: PluginInstance<TConfig> = {
      definition: def,
      status: PluginStatus.UNLOADED,
      config: {} as TConfig,
      loadTime: new Date()
    };

    state.plugins.set(pluginName, pluginInstance);

    // 创建API实例并调用onLoad
    const coreApi = createApiForPlugin(def);
    await def.lifecycle.onLoad(coreApi);

    pluginInstance.status = PluginStatus.LOADED;
  };

  /**
   * 切换作用域
   */
  const switchScope = async (scope: ScopeName): Promise<void> => {
    const oldScope = state.currentScope;
    
    // 禁用当前作用域的插件
    for (const [name, plugin] of state.plugins) {
      if (plugin.status === PluginStatus.ENABLED) {
        const coreApi = createApiForPlugin(plugin.definition);
        await plugin.definition.lifecycle.onDisable(coreApi);
        plugin.status = PluginStatus.DISABLED;
      }
    }

    // 切换作用域
    state.currentScope = scope;

    // 启用新作用域的插件
    for (const [name, plugin] of state.plugins) {
      if (plugin.status === PluginStatus.LOADED) {
        const coreApi = createApiForPlugin(plugin.definition);
        await plugin.definition.lifecycle.onEnable(coreApi);
        plugin.status = PluginStatus.ENABLED;
        plugin.enableTime = new Date();
      }
    }

    // 触发作用域切换事件
    eventBus.emit('core:scope-changed' as any, {
      from: oldScope,
      to: scope
    });
  };

  /**
   * 获取插件实例
   */
  const getPlugin = <TConfig>(name: PluginName): PluginInstance<TConfig> | undefined => {
    return state.plugins.get(name) as PluginInstance<TConfig> | undefined;
  };

  /**
   * 获取所有插件
   */
  const getAllPlugins = (): PluginInstance<any>[] => {
    return Array.from(state.plugins.values());
  };

  /**
   * 销毁运行时
   */
  const destroy = async (): Promise<void> => {
    // 禁用所有插件
    for (const [name, plugin] of state.plugins) {
      if (plugin.status === PluginStatus.ENABLED) {
        const coreApi = createApiForPlugin(plugin.definition);
        await plugin.definition.lifecycle.onDisable(coreApi);
      }
      if (plugin.definition.lifecycle.onUnload) {
        const coreApi = createApiForPlugin(plugin.definition);
        await plugin.definition.lifecycle.onUnload(coreApi);
      }
    }

    // 清理状态
    state.services = {};
    state.plugins.clear();
    state.eventListeners.clear();
    state.configs.clear();
  };

  return {
    registerPlugin,
    switchScope,
    createApiForPlugin,
    getPlugin,
    getAllPlugins,
    destroy,
    serviceRegistry,
    eventBus
  };
};

export type Runtime = ReturnType<typeof createRuntime>;
