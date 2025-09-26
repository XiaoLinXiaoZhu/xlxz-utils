/**
 * 类型驱动插件框架使用示例
 * 展示极致类型安全的插件系统
 */

import { 
  createRuntime, 
  createScopeName, 
  createServiceName, 
  createEventName,
  definePlugin,
  start
} from '@xlxz/utils';

// ==================== 自定义服务类型定义 ====================

/**
 * 用户服务接口
 */
interface UserService {
  getCurrentUser(): User | null;
  login(username: string, password: string): Promise<User>;
  logout(): Promise<void>;
  updateProfile(updates: Partial<UserProfile>): Promise<User>;
}

/**
 * 用户接口
 */
interface User {
  id: string;
  username: string;
  email: string;
  profile: UserProfile;
  createdAt: Date;
  lastLoginAt?: Date;
}

/**
 * 用户配置接口
 */
interface UserProfile {
  displayName: string;
  avatar?: string;
  preferences: UserPreferences;
}

/**
 * 用户偏好设置
 */
interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  notifications: NotificationSettings;
}

/**
 * 通知设置
 */
interface NotificationSettings {
  email: boolean;
  push: boolean;
  inApp: boolean;
}

/**
 * 通知服务接口
 */
interface NotificationService {
  send(type: NotificationType, message: string, user: string): Promise<void>;
  subscribe(user: string, callback: (notification: Notification) => void): () => void;
  unsubscribe(user: string, callback: (notification: Notification) => void): void;
}

/**
 * 通知类型
 */
type NotificationType = 'info' | 'warning' | 'error' | 'success';

/**
 * 通知接口
 */
interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  userId: string;
  timestamp: Date;
  read: boolean;
}

// ==================== 事件类型定义 ====================

/**
 * 用户登录事件
 */
interface UserLoginEvent {
  user: User;
  timestamp: Date;
  source: 'web' | 'mobile' | 'api';
}

/**
 * 用户登出事件
 */
interface UserLogoutEvent {
  userId: string;
  timestamp: Date;
  reason?: string;
}

/**
 * 通知发送事件
 */
interface NotificationSentEvent {
  notification: Notification;
  success: boolean;
  error?: string;
}

// ==================== 插件配置类型 ====================

/**
 * 用户插件配置
 */
interface UserPluginConfig {
  sessionTimeout: number;
  maxLoginAttempts: number;
  passwordPolicy: PasswordPolicy;
  features: UserFeatures;
}

/**
 * 密码策略
 */
interface PasswordPolicy {
  minLength: number;
  requireUppercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
}

/**
 * 用户功能
 */
interface UserFeatures {
  enableProfileEditing: boolean;
  enableAvatarUpload: boolean;
  enableTwoFactor: boolean;
}

// ==================== 模块增强 ====================

declare module '@xlxz/utils/plugin-frame/contracts/registry' {
  interface ServiceMap {
    'app:user': UserService;
    'app:notification': NotificationService;
  }
  
  interface EventMap {
    'user:login': UserLoginEvent;
    'user:logout': UserLogoutEvent;
    'notification:sent': NotificationSentEvent;
  }
  
  interface PluginConfigMap {
    'user-plugin': UserPluginConfig;
    'notification-plugin': { 
      providers: NotificationProvider[];
      retryAttempts: number;
      batchSize: number;
    };
  }
}

/**
 * 通知提供商
 */
interface NotificationProvider {
  name: string;
  type: 'email' | 'sms' | 'push';
  enabled: boolean;
  config: Record<string, any>;
}

// ==================== 用户插件实现 ====================

const userPlugin = definePlugin<UserPluginConfig>({
  manifest: {
    name: 'user-plugin' as any,
    version: '1.0.0',
    description: 'User management plugin with type safety',
    author: 'XLXZ',
    type: 'core',
    priority: 1,
    required: true,
    provides: ['app:user'],
    scopes: ['*']
  },
  
  lifecycle: {
    onLoad: async (core) => {
      console.log('🔐 Loading User Plugin...');
      
      // 获取配置
      const config = core.getConfig();
      console.log('User plugin config:', config);
      
      // 实现用户服务
      const userService: UserService = {
        getCurrentUser(): User | null {
          // 从存储获取当前用户
          const storage = core.services.get('core:storage');
          if (storage) {
            return storage.get('current_user') || null;
          }
          return null;
        },
        
        async login(username: string, password: string): Promise<User> {
          // 模拟登录逻辑
          const user: User = {
            id: 'user-123',
            username,
            email: `${username}@example.com`,
            profile: {
              displayName: username,
              preferences: {
                theme: 'auto',
                language: 'en',
                notifications: {
                  email: true,
                  push: true,
                  inApp: true
                }
              }
            },
            createdAt: new Date(),
            lastLoginAt: new Date()
          };
          
          // 保存到存储
          const storage = core.services.get('core:storage');
          if (storage) {
            await storage.set('current_user', user);
          }
          
          // 触发登录事件
          core.eventBus.emit('user:login', {
            user,
            timestamp: new Date(),
            source: 'web'
          });
          
          return user;
        },
        
        async logout(): Promise<void> {
          const currentUser = this.getCurrentUser();
          if (currentUser) {
            // 清除存储
            const storage = core.services.get('core:storage');
            if (storage) {
              await storage.delete('current_user');
            }
            
            // 触发登出事件
            core.eventBus.emit('user:logout', {
              userId: currentUser.id,
              timestamp: new Date(),
              reason: 'user_request'
            });
          }
        },
        
        async updateProfile(updates: Partial<UserProfile>): Promise<User> {
          const currentUser = this.getCurrentUser();
          if (!currentUser) {
            throw new Error('No user logged in');
          }
          
          const updatedUser: User = {
            ...currentUser,
            profile: { ...currentUser.profile, ...updates }
          };
          
          // 保存更新
          const storage = core.services.get('core:storage');
          if (storage) {
            await storage.set('current_user', updatedUser);
          }
          
          return updatedUser;
        }
      };
      
      // 注册服务 - 类型安全！
      const registered = core.services.register('app:user', userService);
      if (!registered) {
        throw new Error('Failed to register user service');
      }
      
      console.log('✅ User service registered');
    },
    
    onEnable: async () => {
      console.log('✅ User plugin enabled');
    },
    
    onDisable: async () => {
      console.log('❌ User plugin disabled');
    }
  },
  
  configValidator: (config: UserPluginConfig) => {
    const errors: string[] = [];
    
    if (config.sessionTimeout < 300) {
      errors.push('Session timeout must be at least 5 minutes');
    }
    
    if (config.maxLoginAttempts < 1) {
      errors.push('Max login attempts must be at least 1');
    }
    
    if (config.passwordPolicy.minLength < 8) {
      errors.push('Password minimum length must be at least 8');
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
});

// ==================== 通知插件实现 ====================

const notificationPlugin = definePlugin<{ 
  providers: NotificationProvider[];
  retryAttempts: number;
  batchSize: number;
}>({
  manifest: {
    name: 'notification-plugin' as any,
    version: '1.0.0',
    description: 'Notification service plugin',
    author: 'XLXZ',
    type: 'feature',
    priority: 2,
    required: false,
    provides: ['app:notification'],
    consumes: ['app:user'],
    scopes: ['*']
  },
  
  lifecycle: {
    onLoad: async (core) => {
      console.log('📢 Loading Notification Plugin...');
      
      // 实现通知服务
      const notificationService: NotificationService = {
        async send(type: NotificationType, message: string, user: string): Promise<void> {
          const notification: Notification = {
            id: `notif-${Date.now()}`,
            type,
            message,
            userId: user,
            timestamp: new Date(),
            read: false
          };
          
          // 模拟发送通知
          console.log(`📤 Sending ${type} notification to ${user}: ${message}`);
          
          // 触发通知发送事件
          core.eventBus.emit('notification:sent', {
            notification,
            success: true
          });
        },
        
        subscribe(user: string, callback: (notification: Notification) => void): () => void {
          // 监听用户相关事件
          const unsubscribe = core.eventBus.on('user:login', (event) => {
            if (event.user.id === user) {
              callback({
                id: `welcome-${Date.now()}`,
                type: 'info',
                message: `Welcome back, ${event.user.profile.displayName}!`,
                userId: user,
                timestamp: new Date(),
                read: false
              });
            }
          });
          
          return unsubscribe;
        },
        
        unsubscribe(user: string, callback: (notification: Notification) => void): void {
          // 实现取消订阅逻辑
          console.log(`Unsubscribing ${user} from notifications`);
        }
      };
      
      // 注册服务
      const registered = core.services.register('app:notification', notificationService);
      if (!registered) {
        throw new Error('Failed to register notification service');
      }
      
      console.log('✅ Notification service registered');
    },
    
    onEnable: async () => {
      console.log('✅ Notification plugin enabled');
    },
    
    onDisable: async () => {
      console.log('❌ Notification plugin disabled');
    }
  }
});

// ==================== 使用示例 ====================

async function demonstrateTypeSafePluginUsage() {
  console.log('🚀 Type-Driven Plugin Framework Demo\n');
  
  try {
    // 启动应用
    const runtime = await start();
    
    // 注册自定义插件
    await runtime.registerPlugin(userPlugin);
    await runtime.registerPlugin(notificationPlugin);
    
    // 切换到工作作用域
    await runtime.switchScope(createScopeName('work'));
    
    // 演示类型安全的使用
    console.log('\n🎯 Demonstrating Type-Safe Usage:\n');
    
    // 获取用户服务 - 完全类型安全！
    const userService = runtime.serviceRegistry.get('app:user');
    if (userService) {
      // IDE 自动补全所有方法
      const user = await userService.login('john_doe', 'password123');
      console.log('👤 Logged in user:', user.profile.displayName);
      
      // 更新用户配置
      const updatedUser = await userService.updateProfile({
        preferences: {
          ...user.profile.preferences,
          theme: 'dark'
        }
      });
      console.log('🎨 Updated theme to:', updatedUser.profile.preferences.theme);
    }
    
    // 获取通知服务 - 完全类型安全！
    const notificationService = runtime.serviceRegistry.get('app:notification');
    if (notificationService) {
      // IDE 自动补全所有方法
      await notificationService.send('success', 'Profile updated successfully!', 'user-123');
      
      // 订阅通知
      const unsubscribe = notificationService.subscribe('user-123', (notification) => {
        console.log('🔔 Received notification:', notification.message);
      });
      
      // 模拟用户登录触发通知
      const userService2 = runtime.serviceRegistry.get('app:user');
      if (userService2) {
        await userService2.login('jane_doe', 'password456');
      }
      
      // 取消订阅
      setTimeout(() => {
        unsubscribe();
        console.log('🔕 Unsubscribed from notifications');
      }, 1000);
    }
    
    // 事件系统演示
    console.log('\n📡 Event System Demo:');
    
    // 监听用户事件
    runtime.eventBus.on('user:login', (event) => {
      console.log(`🎉 User ${event.user.username} logged in from ${event.source}`);
    });
    
    runtime.eventBus.on('user:logout', (event) => {
      console.log(`👋 User ${event.userId} logged out${event.reason ? ` (${event.reason})` : ''}`);
    });
    
    runtime.eventBus.on('notification:sent', (event) => {
      console.log(`📤 Notification sent: ${event.notification.message} (Success: ${event.success})`);
    });
    
    console.log('\n✅ Type-Driven Plugin Framework Demo completed successfully!');
    
  } catch (error) {
    console.error('❌ Demo failed:', error);
  }
}

// ==================== 导出 ====================

export {
  demonstrateTypeSafePluginUsage,
  userPlugin,
  notificationPlugin,
  type UserService,
  type NotificationService,
  type User,
  type Notification
};

// 在Node.js环境中运行演示
if (typeof window === 'undefined') {
  demonstrateTypeSafePluginUsage().catch(console.error);
}
