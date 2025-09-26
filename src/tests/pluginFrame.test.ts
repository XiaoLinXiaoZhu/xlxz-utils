import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { 
  PluginManager, 
  EventBus, 
  PluginFactory,
  PluginUtils,
  IPluginInfo,
  PluginStatus,
  PluginLifecycle
} from '../plugin-frame';
import { BasePlugin } from '../plugin-frame/BasePlugin';

// 测试用的具体插件类
class TestPlugin extends BasePlugin {
  constructor(info: IPluginInfo) {
    super(info);
  }
}

describe('Plugin Framework', () => {
  let pluginManager: PluginManager;
  let eventBus: EventBus;

  beforeEach(() => {
    pluginManager = new PluginManager({
      autoActivate: false,
      enableEvents: true
    });
    eventBus = new EventBus();
  });

  afterEach(async () => {
    await pluginManager.destroy();
  });

  describe('PluginManager', () => {
    it('should register and unregister plugins', async () => {
      const pluginInfo: IPluginInfo = {
        id: 'test-plugin',
        name: 'Test Plugin',
        version: '1.0.0'
      };

      const plugin = new TestPlugin(pluginInfo);
      
      await pluginManager.register(plugin);
      expect(pluginManager.getPlugin('test-plugin')).toBe(plugin);
      expect(plugin.status).toBe(PluginStatus.REGISTERED);

      await pluginManager.unregister('test-plugin');
      expect(pluginManager.getPlugin('test-plugin')).toBeUndefined();
    });

    it('should activate and deactivate plugins', async () => {
      let activated = false;
      let deactivated = false;

      const plugin = new TestPlugin({
        id: 'test-plugin',
        name: 'Test Plugin',
        version: '1.0.0'
      });

      plugin.activate = () => {
        activated = true;
        return Promise.resolve();
      };

      plugin.deactivate = () => {
        deactivated = true;
        return Promise.resolve();
      };

      await pluginManager.register(plugin);
      await pluginManager.activate('test-plugin');
      
      expect(plugin.status).toBe(PluginStatus.ACTIVE);
      expect(activated).toBe(true);

      await pluginManager.deactivate('test-plugin');
      expect(plugin.status).toBe(PluginStatus.INACTIVE);
      expect(deactivated).toBe(true);
    });

    it('should handle plugin dependencies', async () => {
      const loggerPlugin = new TestPlugin({
        id: 'logger',
        name: 'Logger Plugin',
        version: '1.0.0'
      });

      const storagePlugin = new TestPlugin({
        id: 'storage',
        name: 'Storage Plugin',
        version: '1.0.0',
        dependencies: ['logger']
      });

      await pluginManager.register(loggerPlugin);
      await pluginManager.activate('logger');
      await pluginManager.register(storagePlugin);
      await pluginManager.activate('storage');

      expect(pluginManager.getPlugin('storage')?.status).toBe(PluginStatus.ACTIVE);
    });

    it('should emit lifecycle events', async () => {
      const events: any[] = [];
      
      pluginManager.on('*', (event: any) => {
        events.push(event);
      });

      const plugin = new TestPlugin({
        id: 'test-plugin',
        name: 'Test Plugin',
        version: '1.0.0'
      });

      await pluginManager.register(plugin);
      await pluginManager.activate('test-plugin');
      await pluginManager.deactivate('test-plugin');

      expect(events).toHaveLength(3);
      expect(events[0].type).toBe(PluginLifecycle.REGISTER);
      expect(events[1].type).toBe(PluginLifecycle.ACTIVATE);
      expect(events[2].type).toBe(PluginLifecycle.DEACTIVATE);
    });
  });

  describe('EventBus', () => {
    it('should emit and listen to events', () => {
      const events: any[] = [];
      
      eventBus.on('test-event', (event: any) => {
        events.push(event);
      });

      eventBus.emit({
        type: 'test-event',
        data: { message: 'Hello World' },
        timestamp: Date.now()
      });

      expect(events).toHaveLength(1);
      expect(events[0].data.message).toBe('Hello World');
    });

    it('should handle wildcard listeners', () => {
      const events: any[] = [];
      
      eventBus.on('*', (event: any) => {
        events.push(event);
      });

      eventBus.emit({
        type: 'test-event',
        data: { message: 'Hello World' },
        timestamp: Date.now()
      });

      expect(events).toHaveLength(1);
    });

    it('should wait for events', async () => {
      const promise = eventBus.waitFor('test-event', 1000);
      
      setTimeout(() => {
        eventBus.emit({
          type: 'test-event',
          data: { message: 'Hello World' },
          timestamp: Date.now()
        });
      }, 100);

      const event = await promise;
      expect(event.data.message).toBe('Hello World');
    });

    it('should maintain event history', () => {
      eventBus.emit({
        type: 'test-event',
        data: { message: 'Event 1' },
        timestamp: Date.now()
      });

      eventBus.emit({
        type: 'test-event',
        data: { message: 'Event 2' },
        timestamp: Date.now()
      });

      const history = eventBus.getHistory();
      expect(history).toHaveLength(2);
      expect(history[0].data.message).toBe('Event 1');
      expect(history[1].data.message).toBe('Event 2');
    });
  });

  describe('PluginFactory', () => {
    it('should create simple plugins', () => {
      const plugin = PluginFactory.createSimplePlugin({
        id: 'simple-plugin',
        name: 'Simple Plugin',
        version: '1.0.0'
      }, {
        init: () => console.log('Initialized'),
        activate: () => console.log('Activated')
      });

      expect(plugin.info.id).toBe('simple-plugin');
      expect(plugin.init).toBeDefined();
      expect(plugin.activate).toBeDefined();
    });

    it('should register and create plugin classes', () => {
      class TestPlugin extends BasePlugin {
        constructor(info: IPluginInfo) {
          super(info);
        }
      }

      PluginFactory.registerPluginClass('test-plugin', TestPlugin);
      
      const plugin = PluginFactory.createPlugin('test-plugin', {
        id: 'test',
        name: 'Test',
        version: '1.0.0'
      });

      expect(plugin).toBeInstanceOf(TestPlugin);
    });
  });

  describe('PluginUtils', () => {
    it('should validate plugin info', () => {
      const validInfo: IPluginInfo = {
        id: 'test-plugin',
        name: 'Test Plugin',
        version: '1.0.0'
      };

      const errors = PluginUtils.validatePluginInfo(validInfo);
      expect(errors).toHaveLength(0);

      const invalidInfo = {
        id: '',
        name: 'Test Plugin',
        version: '1.0.0'
      } as IPluginInfo;

      const invalidErrors = PluginUtils.validatePluginInfo(invalidInfo);
      expect(invalidErrors.length).toBeGreaterThan(0);
    });

    it('should generate plugin IDs', () => {
      const id1 = PluginUtils.generatePluginId('Test Plugin');
      expect(id1).toBe('test-plugin');

      const id2 = PluginUtils.generatePluginId('Test Plugin', 'my-namespace');
      expect(id2).toBe('my-namespace-test-plugin');
    });

    it('should merge configurations', () => {
      const defaultConfig = {
        level: 'info',
        format: 'json',
        options: {
          pretty: false,
          timestamp: true
        }
      };

      const userConfig = {
        level: 'debug',
        options: {
          pretty: true
        }
      };

      const merged = PluginUtils.mergeConfig(defaultConfig, userConfig);
      
      expect(merged.level).toBe('debug');
      expect(merged.format).toBe('json');
      expect(merged.options.pretty).toBe(true);
      expect(merged.options.timestamp).toBe(true);
    });
  });
});
