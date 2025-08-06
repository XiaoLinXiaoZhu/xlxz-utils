import { Storage, StorageClassDecorator, StorageDecorator, debounce, MemoryFileSystem } from '../src/index';

// 创建内存文件系统（仅用于演示）
const fileSystem = new MemoryFileSystem();
const storage = new Storage(fileSystem, 'example-app');

// 示例 1: 基本用法
async function basicUsageExample() {
  console.log('=== 基本用法示例 ===');
  
  // 创建存储值
  const userTheme = storage.useStorage('user.theme', 'light');
  const userName = storage.useStorage('user.name', 'Anonymous');
  
  console.log('初始值:');
  console.log('主题:', userTheme.value);
  console.log('用户名:', userName.value);
  
  // 修改值
  userTheme.value = 'dark';
  userName.value = 'John Doe';
  
  console.log('修改后:');
  console.log('主题:', userTheme.value);
  console.log('用户名:', userName.value);
  
  // 查看存储对象
  console.log('存储对象:', storage.toObject());
}

// 示例 2: 使用装饰器
@StorageClassDecorator(storage)
class UserSettings {
  @StorageDecorator('user.settings.notifications', true)
  notifications!: any;
  
  @StorageDecorator('user.settings.language', 'en')
  language!: any;
  
  @StorageDecorator('user.settings.volume', 50)
  volume!: any;
  
  // 使用防抖装饰器的方法
  @debounce(500)
  saveSettings() {
    console.log('设置已保存!', {
      notifications: this.notifications.value,
      language: this.language.value,
      volume: this.volume.value
    });
  }
}

async function decoratorExample() {
  console.log('\n=== 装饰器示例 ===');
  
  const settings = new UserSettings();
  
  console.log('初始设置:');
  console.log('通知:', settings.notifications.value);
  console.log('语言:', settings.language.value);
  console.log('音量:', settings.volume.value);
  
  // 修改设置
  settings.notifications.value = false;
  settings.language.value = 'zh-CN';
  settings.volume.value = 75;
  
  console.log('修改后设置:');
  console.log('通知:', settings.notifications.value);
  console.log('语言:', settings.language.value);
  console.log('音量:', settings.volume.value);
  
  // 防抖保存（多次调用只会执行一次）
  settings.saveSettings();
  settings.saveSettings();
  settings.saveSettings();
}

// 示例 3: 防抖功能
class SearchComponent {
  private searchCount = 0;
  
  @debounce(300) // 300ms 防抖
  onSearchInput(query: string) {
    this.searchCount++;
    console.log(`第 ${this.searchCount} 次搜索: ${query}`);
  }
  
  @debounce(1000, false) // 传统防抖模式
  onSave(data: any) {
    console.log('保存数据:', data);
  }
}

function debounceExample() {
  console.log('\n=== 防抖示例 ===');
  
  const search = new SearchComponent();
  
  // 快速调用多次，只有第一次会立即执行（leading 模式）
  search.onSearchInput('a');
  search.onSearchInput('ab');
  search.onSearchInput('abc');
  
  // 延迟调用（trailing 模式）
  search.onSave({ content: 'test data' });
}

// 示例 4: 数据持久化
async function persistenceExample() {
  console.log('\n=== 数据持久化示例 ===');
  
  // 模拟从文件加载数据
  await fileSystem.writeFile('config.json', JSON.stringify({
    app: {
      theme: 'dark',
      version: '1.0.0'
    },
    user: {
      preferences: {
        autoSave: true
      }
    }
  }));
  
  // 从文件加载配置
  await storage.loadFrom('config.json');
  
  // 创建存储值（会使用文件中的值）
  const appTheme = storage.useStorage('app.theme', 'light');
  const autoSave = storage.useStorage('user.preferences.autoSave', false);
  const newSetting = storage.useStorage('user.preferences.newFeature', true);
  
  console.log('从文件加载的值:');
  console.log('应用主题:', appTheme.value);
  console.log('自动保存:', autoSave.value);
  console.log('新功能:', newSetting.value);
  
  // 修改值并查看存储对象
  newSetting.value = false;
  console.log('最终存储对象:', storage.toObject());
}

// 运行所有示例
async function runExamples() {
  try {
    await basicUsageExample();
    await decoratorExample();
    debounceExample();
    await persistenceExample();
    
    console.log('\n=== 示例运行完成 ===');
  } catch (error) {
    console.error('示例运行出错:', error);
  } finally {
    // 清理资源
    storage.dispose();
  }
}

// 如果直接运行此文件
if (require.main === module) {
  runExamples();
}

export { runExamples };
