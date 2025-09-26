/**
 * Plugin Framework 使用示例
 */

import { 
  PluginManager, 
  BasePlugin, 
  EventBus, 
  PluginFactory,
  Plugin,
  PluginConfig,
  PluginEventHandler,
  IPluginInfo,
  PluginLifecycle
} from '@xlxz/utils';

// ==================== 基础插件示例 ====================

/**
 * 简单的计数器插件
 */
class CounterPlugin extends BasePlugin {
  @PluginConfig('initialValue', 0)
  public initialValue!: number;

  @PluginConfig('step', 1)
  public step!: number;

  private count = 0;

  constructor(info: IPluginInfo) {
    super(info);
  }

  async init() {
    this.count = this.initialValue;
    console.log(`Counter plugin initialized with value: ${this.count}`);
  }

  async activate() {
    console.log('Counter plugin activated');
  }

  async deactivate() {
    console.log('Counter plugin deactivated');
  }

  // 插件方法
  increment(): number {
    this.count += this.step;
    return this.count;
  }

  decrement(): number {
    this.count -= this.step;
    return this.count;
  }

  getValue(): number {
    return this.count;
  }

  reset(): void {
    this.count = this.initialValue;
  }
}

/**
 * 通知插件
 */
@Plugin({
  id: 'notifier',
  name: 'Notifier Plugin',
  version: '1.0.0',
  description: 'A notification plugin'
})
class NotifierPlugin extends BasePlugin {
  @PluginConfig('maxNotifications', 10)
  public maxNotifications!: number;

  private notifications: string[] = [];

  constructor(info: IPluginInfo) {
    super(info);
  }

  async init() {
    console.log('Notifier plugin initialized');
  }

  async activate() {
    console.log('Notifier plugin activated');
  }

  async deactivate() {
    console.log('Notifier plugin deactivated');
  }

  // 插件方法
  notify(message: string): void {
    this.notifications.push(message);
    
    // 限制通知数量
    if (this.notifications.length > this.maxNotifications) {
      this.notifications = this.notifications.slice(-this.maxNotifications);
    }
    
    console.log(`📢 Notification: ${message}`);
  }

  getNotifications(): string[] {
    return [...this.notifications];
  }

  clearNotifications(): void {
    this.notifications = [];
  }

  // 事件处理器
  @PluginEventHandler('counter-changed')
  handleCounterChanged(event: any) {
    this.notify(`Counter changed to: ${event.data?.value}`);
  }
}

// ==================== 使用示例 ====================

async function pluginFrameworkExample() {
  console.log('🚀 Plugin Framework 示例开始\n');

  // 1. 创建插件管理器
  const pluginManager = new PluginManager({
    autoActivate: true,
    enableEvents: true
  });

  // 2. 创建事件总线
  const eventBus = new EventBus();

  // 3. 注册插件
  const counterPlugin = new CounterPlugin({
    id: 'counter',
    name: 'Counter Plugin',
    version: '1.0.0',
    config: {
      initialValue: 10,
      step: 2
    }
  });

  const notifierPlugin = new NotifierPlugin({
    id: 'notifier',
    name: 'Notifier Plugin',
    version: '1.0.0',
    config: {
      maxNotifications: 5
    }
  });

  // 4. 注册插件到管理器
  await pluginManager.register(counterPlugin);
  await pluginManager.register(notifierPlugin);

  // 5. 设置事件监听
  eventBus.on('counter-changed', (event) => {
    console.log(`📊 Counter event: ${JSON.stringify(event.data)}`);
  });

  // 6. 使用插件功能
  console.log('初始计数器值:', counterPlugin.getValue());
  
  counterPlugin.increment();
  console.log('增加后:', counterPlugin.getValue());
  
  counterPlugin.increment();
  console.log('再次增加后:', counterPlugin.getValue());

  // 7. 触发事件
  eventBus.emit({
    type: 'counter-changed',
    data: { value: counterPlugin.getValue() },
    timestamp: Date.now()
  });

  // 8. 使用通知插件
  notifierPlugin.notify('Hello from notifier!');
  notifierPlugin.notify('Another notification');
  
  console.log('所有通知:', notifierPlugin.getNotifications());

  // 9. 停用插件
  await pluginManager.deactivate('counter');
  await pluginManager.deactivate('notifier');

  // 10. 销毁管理器
  await pluginManager.destroy();

  console.log('\n✅ Plugin Framework 示例完成');
}

// ==================== 高级示例：插件工厂 ====================

async function pluginFactoryExample() {
  console.log('\n🏭 Plugin Factory 示例开始\n');

  // 注册插件类
  PluginFactory.registerPluginClass('counter', CounterPlugin);
  PluginFactory.registerPluginClass('notifier', NotifierPlugin);

  // 使用工厂创建插件
  const counter1 = PluginFactory.createPlugin('counter', {
    id: 'counter-1',
    name: 'Counter 1',
    version: '1.0.0',
    config: { initialValue: 0, step: 1 }
  });

  const counter2 = PluginFactory.createPlugin('counter', {
    id: 'counter-2',
    name: 'Counter 2',
    version: '1.0.0',
    config: { initialValue: 100, step: 5 }
  });

  // 使用插件
  console.log('Counter 1:', counter1.getValue());
  console.log('Counter 2:', counter2.getValue());

  counter1.increment();
  counter2.increment();

  console.log('After increment:');
  console.log('Counter 1:', counter1.getValue());
  console.log('Counter 2:', counter2.getValue());

  console.log('\n✅ Plugin Factory 示例完成');
}

// ==================== 事件系统示例 ====================

async function eventSystemExample() {
  console.log('\n📡 Event System 示例开始\n');

  const eventBus = new EventBus();

  // 监听特定事件
  eventBus.on('user-login', (event) => {
    console.log(`👤 User logged in: ${event.data?.username}`);
  });

  // 监听所有事件
  eventBus.on('*', (event) => {
    console.log(`📢 Event: ${event.type}`, event.data);
  });

  // 等待特定事件
  const loginPromise = eventBus.waitFor('user-login', 5000);

  // 触发事件
  setTimeout(() => {
    eventBus.emit({
      type: 'user-login',
      data: { username: 'john_doe', timestamp: Date.now() },
      timestamp: Date.now()
    });
  }, 1000);

  // 等待登录事件
  try {
    const loginEvent = await loginPromise;
    console.log('✅ Login event received:', loginEvent.data);
  } catch (error) {
    console.log('❌ Login event timeout');
  }

  // 查看事件历史
  const history = eventBus.getHistory();
  console.log('📜 Event history:', history.length, 'events');

  console.log('\n✅ Event System 示例完成');
}

// ==================== 运行示例 ====================

if (typeof window === 'undefined') {
  // Node.js 环境
  pluginFrameworkExample()
    .then(() => pluginFactoryExample())
    .then(() => eventSystemExample())
    .catch(console.error);
}

export {
  pluginFrameworkExample,
  pluginFactoryExample,
  eventSystemExample,
  CounterPlugin,
  NotifierPlugin
};
