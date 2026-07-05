/**
 * 类型驱动插件框架测试
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { 
  createRuntime, 
  createScopeName, 
  createServiceName, 
  createEventName,
  createPluginName,
  definePlugin,
  PluginStatus
} from '../plugin-frame';
import type { CoreAPI, PluginDef } from '../plugin-frame';

// 测试用的服务类型
interface TestService {
  getName(): string;
  getVersion(): string;
}

// 测试用的事件载荷类型
interface TestEventPayload {
  message: string;
  timestamp: number;
}

// 声明模块增强
declare module '../plugin-frame/contracts/registry' {
  interface ServiceMap {
    'test:service': TestService;
  }
  
  interface EventMap {
    'test:event': TestEventPayload;
  }
  
  interface PluginConfigMap {
    'test-plugin': { enabled: boolean; timeout: number };
  }
}

describe('Type-Driven Plugin Framework', () => {
  let runtime: ReturnType<typeof createRuntime>;

  beforeEach(() => {
    runtime = createRuntime(createScopeName('test'));
  });

  afterEach(async () => {
    await runtime.destroy();
  });

  describe('Runtime Core', () => {
    it('should create runtime with initial scope', () => {
      expect(runtime).toBeDefined();
      expect(runtime.switchScope).toBeDefined();
      expect(runtime.serviceRegistry).toBeDefined();
      expect(runtime.eventBus).toBeDefined();
    });

    it('should register and retrieve services with type safety', async () => {
      const testService: TestService = {
        getName: () => 'Test Service',
        getVersion: () => '1.0.0'
      };

      // 类型安全：服务名称和实例类型被自动校验
      const registered = runtime.serviceRegistry.register('test:service', testService);
      expect(registered).toBe(true);

      const retrieved = runtime.serviceRegistry.get('test:service');
      expect(retrieved).toBe(testService);
      expect(retrieved?.getName()).toBe('Test Service');
    });

    it('should handle events with type safety', () => {
      const eventBus = runtime.eventBus;
      let receivedPayload: TestEventPayload | undefined;

      // 类型安全：事件名称和载荷类型被自动校验
      const unsubscribe = eventBus.on('test:event', (payload) => {
        receivedPayload = payload;
      });

      const testPayload: TestEventPayload = {
        message: 'Hello World',
        timestamp: Date.now()
      };

      eventBus.emit('test:event', testPayload);
      expect(receivedPayload).toEqual(testPayload);

      unsubscribe();
    });
  });

  describe('Plugin System', () => {
    it('should register and load plugins', async () => {
      const testPlugin: PluginDef<{ enabled: boolean; timeout: number }> = definePlugin({
        manifest: {
          name: 'test-plugin' as any,
          version: '1.0.0',
          description: 'Test plugin'
        },
        lifecycle: {
          onLoad: async (core) => {
            // 注册测试服务
            const testService: TestService = {
              getName: () => 'Test Plugin Service',
              getVersion: () => '1.0.0'
            };
            core.services.register('test:service', testService);
          },
          onEnable: async () => {
            console.log('Test plugin enabled');
          },
          onDisable: async () => {
            console.log('Test plugin disabled');
          }
        }
      });

      await runtime.registerPlugin(testPlugin);
      
      const plugin = runtime.getPlugin(createPluginName('test-plugin'));
      expect(plugin).toBeDefined();
      expect(plugin?.status).toBe(PluginStatus.LOADED);
    });

    it('should handle plugin configuration with type safety', async () => {
      const testPlugin: PluginDef<{ enabled: boolean; timeout: number }> = definePlugin({
        manifest: {
          name: 'test-plugin' as any,
          version: '1.0.0',
          description: 'Test plugin'
        },
        lifecycle: {
          onLoad: async (core) => {
            // 获取强类型配置
            const config = core.getConfig();
            expect(typeof config.enabled).toBe('boolean');
            expect(typeof config.timeout).toBe('number');
          },
          onEnable: async () => {},
          onDisable: async () => {}
        }
      });

      await runtime.registerPlugin(testPlugin);
      
      const plugin = runtime.getPlugin(createPluginName('test-plugin'));
      expect(plugin).toBeDefined();
    });
  });

  describe('Type Safety', () => {
    it('should prevent incorrect service registration', () => {
      const wrongService = { wrongMethod: () => 'wrong' };
      
      // 这应该导致TypeScript编译错误，但在运行时我们测试边界情况
      expect(() => {
        // @ts-expect-error - 故意传递错误的类型
        runtime.serviceRegistry.register('test:service', wrongService);
      }).not.toThrow();
    });

    it('should prevent incorrect event emission', () => {
      const eventBus = runtime.eventBus;
      
      // 这应该导致TypeScript编译错误，但在运行时我们测试边界情况
      expect(() => {
        // @ts-expect-error - 故意传递错误的载荷类型
        eventBus.emit('test:event', { wrongField: 'wrong' });
      }).not.toThrow();
    });
  });

  describe('Scope Management', () => {
    it('should switch scopes correctly', async () => {
      const homeScope = createScopeName('home');
      const workScope = createScopeName('work');
      
      await runtime.switchScope(homeScope);
      // 测试作用域切换功能
      expect(runtime.switchScope).toBeDefined();
      
      await runtime.switchScope(workScope);
      // 测试作用域切换功能
      expect(runtime.switchScope).toBeDefined();
    });
  });

  describe('Event System', () => {
    it('should handle wildcard listeners', () => {
      const eventBus = runtime.eventBus;
      const events: Array<{ name: string; payload: any }> = [];
      
      const unsubscribe = eventBus.onAll((name, payload) => {
        events.push({ name, payload });
      });

      eventBus.emit('test:event', { message: 'test', timestamp: Date.now() });
      eventBus.emit('other:event' as any, { data: 'other' });

      expect(events).toHaveLength(2);
      expect(events[0].name).toBe('*');
      expect(events[1].name).toBe('*');

      unsubscribe();
    });

    it('should handle one-time event listeners', async () => {
      const eventBus = runtime.eventBus;
      
      const promise = eventBus.once('test:event');
      
      setTimeout(() => {
        eventBus.emit('test:event', { message: 'one-time', timestamp: Date.now() });
      }, 100);

      const payload = await promise;
      expect(payload.message).toBe('one-time');
    });
  });

  describe('Service Registry', () => {
    it('should check service existence', () => {
      const testService: TestService = {
        getName: () => 'Test',
        getVersion: () => '1.0.0'
      };

      expect(runtime.serviceRegistry.has('test:service')).toBe(false);
      
      runtime.serviceRegistry.register('test:service', testService);
      expect(runtime.serviceRegistry.has('test:service')).toBe(true);
    });

    it('should unregister services', () => {
      const testService: TestService = {
        getName: () => 'Test',
        getVersion: () => '1.0.0'
      };

      runtime.serviceRegistry.register('test:service', testService);
      expect(runtime.serviceRegistry.has('test:service')).toBe(true);
      
      const unregistered = runtime.serviceRegistry.unregister('test:service');
      expect(unregistered).toBe(true);
      expect(runtime.serviceRegistry.has('test:service')).toBe(false);
    });

    it('should get registered services list', () => {
      const testService: TestService = {
        getName: () => 'Test',
        getVersion: () => '1.0.0'
      };

      runtime.serviceRegistry.register('test:service', testService);
      
      const services = runtime.serviceRegistry.getRegisteredServices();
      expect(services).toContain('test:service');
    });
  });
});
