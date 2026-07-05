/**
 * 组合根 (Composition Root)
 * 组合根现在变得更简洁，因为它信任类型系统
 */

import { createRuntime } from './modules/runtime-core';
import { createScopeName } from './contracts/brands';
import type { PluginDef, CoreAPI } from './contracts';

// 导入插件定义
import loggerPlugin from './plugins/logger';
import storagePlugin from './plugins/storage';

/**
 * 插件发现和加载
 */
class PluginDiscovery {
  /**
   * 发现所有可用插件
   */
  static async discoverPlugins(): Promise<PluginDef<any>[]> {
    // 在实际项目中，这里会扫描插件目录
    // 这里我们硬编码插件列表作为示例
    return [
      loggerPlugin,
      storagePlugin
    ];
  }

  /**
   * 拓扑排序插件（处理依赖关系）
   */
  static sortPluginsByDependencies(plugins: PluginDef<any>[]): PluginDef<any>[] {
    const sorted: PluginDef<any>[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (plugin: PluginDef<any>) => {
      const name = plugin.manifest.name;
      
      if (visiting.has(name)) {
        throw new Error(`Circular dependency detected involving plugin: ${name}`);
      }
      
      if (visited.has(name)) {
        return;
      }

      visiting.add(name);

      // 处理依赖
      const dependencies = plugin.manifest.dependencies || [];
      for (const depName of dependencies) {
        const depPlugin = plugins.find(p => p.manifest.name === depName);
        if (depPlugin) {
          visit(depPlugin);
        }
      }

      visiting.delete(name);
      visited.add(name);
      sorted.push(plugin);
    };

    for (const plugin of plugins) {
      if (!visited.has(plugin.manifest.name)) {
        visit(plugin);
      }
    }

    return sorted;
  }
}

/**
 * 应用启动函数
 */
const start = async () => {
  console.log('🚀 Starting Type-Driven Plugin Framework...\n');

  try {
    // 1. 发现插件
    console.log('📦 Discovering plugins...');
    const discoveredPlugins = await PluginDiscovery.discoverPlugins();
    console.log(`Found ${discoveredPlugins.length} plugins`);

    // 2. 拓扑排序（处理依赖关系）
    console.log('🔄 Sorting plugins by dependencies...');
    const sortedPlugins = PluginDiscovery.sortPluginsByDependencies(discoveredPlugins);
    console.log('Plugin load order:', sortedPlugins.map(p => p.manifest.name));

    // 3. 创建运行时实例
    console.log('⚙️ Creating runtime...');
    const runtime = createRuntime(createScopeName('home'));

    // 4. 加载与注册插件
    console.log('🔌 Loading plugins...');
    for (const pluginDef of sortedPlugins) {
      console.log(`Loading plugin: ${pluginDef.manifest.name}@${pluginDef.manifest.version}`);
      
      try {
        // 为插件创建专属API
        const coreApi = runtime.createApiForPlugin(pluginDef);
        
        // 调用onLoad生命周期
        await pluginDef.lifecycle.onLoad(coreApi);
        
        // 注册插件到运行时
        await runtime.registerPlugin(pluginDef);
        
        console.log(`✅ Plugin ${pluginDef.manifest.name} loaded successfully`);
      } catch (error) {
        console.error(`❌ Failed to load plugin ${pluginDef.manifest.name}:`, error);
        throw error;
      }
    }

    // 5. 启动应用（切换到home作用域）
    console.log('🏠 Starting application...');
    await runtime.switchScope(createScopeName('home'));

    // 6. 演示类型安全的使用
    console.log('\n🎯 Demonstrating type-safe plugin usage...');
    await demonstrateTypeSafeUsage(runtime);

    console.log('\n✅ Application started successfully!');
    
    return runtime;
  } catch (error) {
    console.error('❌ Failed to start application:', error);
    throw error;
  }
};

/**
 * 演示类型安全的使用
 */
async function demonstrateTypeSafeUsage(runtime: any) {
  // 获取logger服务 - 类型安全！
  const logger = runtime.serviceRegistry.get('core:logger');
  if (logger) {
    // IDE 自动补全 .info, .warn, .error 等方法
    logger.info('main', 'Hello from type-safe logger!');
    logger.warn('main', 'This is a warning message');
    
    // 创建子日志器
    const childLogger = logger.child('demo');
    childLogger.debug('main', 'Debug message from child logger');
  }

  // 获取storage服务 - 类型安全！
  const storage = runtime.serviceRegistry.get('core:storage');
  if (storage) {
    // IDE 自动补全 .set, .get, .delete 等方法
    await storage.set('demo:message', 'Hello from type-safe storage!');
    const message = await storage.get('demo:message');
    console.log('Retrieved from storage:', message);
    
    // 批量操作
    await storage.setMany({
      'demo:user': { name: 'John', age: 30 },
      'demo:settings': { theme: 'dark', language: 'en' }
    });
    
    const user = await storage.get('demo:user');
    console.log('User data:', user);
  }

  // 事件系统演示
  const eventBus = runtime.eventBus;
  
  // 监听作用域切换事件
  eventBus.on('core:scope-changed' as any, (payload: any) => {
    console.log('Scope changed:', payload);
  });
  
  // 触发自定义事件
  eventBus.emit('demo:custom-event' as any, {
    message: 'This is a custom event',
    timestamp: new Date()
  });
}

/**
 * 优雅关闭
 */
const shutdown = async (runtime: any) => {
  console.log('\n🛑 Shutting down application...');
  
  try {
    await runtime.destroy();
    console.log('✅ Application shut down successfully');
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
  }
};

// 启动应用
if (typeof window === 'undefined') {
  // Node.js 环境
  start()
    .then((runtime) => {
      // 设置优雅关闭
      process.on('SIGINT', () => shutdown(runtime));
      process.on('SIGTERM', () => shutdown(runtime));
    })
    .catch(console.error);
}

export { start, shutdown, PluginDiscovery };
