import { Storage } from '../storage/Storage';
import { MemoryFileSystem } from '../implementations/MemoryFileSystem';

describe('Storage', () => {
  let fileSystem: MemoryFileSystem;
  let storage: Storage;

  beforeEach(() => {
    fileSystem = new MemoryFileSystem();
    storage = new Storage(fileSystem, 'test-storage');
    storage._strictMode = false; // 关闭严格模式用于测试
  });

  afterEach(() => {
    storage.dispose();
  });

  it('应该创建存储实例', () => {
    expect(storage).toBeDefined();
    expect(storage.storageName).toBe('test-storage');
  });

  it('应该能够创建和使用存储值', () => {
    const testValue = storage.useStorage('test.key', 'default-value');
    
    expect(testValue.value).toBe('default-value');
    expect(testValue.isDefaultValue).toBe(true);
    
    testValue.value = 'new-value';
    expect(testValue.value).toBe('new-value');
    expect(testValue.isDefaultValue).toBe(false);
  });

  it('应该支持层级键名', () => {
    const userTheme = storage.useStorage('user.settings.theme', 'light');
    const userName = storage.useStorage('user.profile.name', 'Anonymous');
    
    expect(userTheme.value).toBe('light');
    expect(userName.value).toBe('Anonymous');
    
    const obj = storage.toObject();
    expect(obj).toEqual({
      // 由于都是默认值，应该返回空对象
    });
    
    userTheme.value = 'dark';
    const objAfterChange = storage.toObject();
    expect(objAfterChange).toEqual({
      user: {
        settings: {
          theme: 'dark'
        }
      }
    });
  });

  it('应该正确处理数据合并', () => {
    const value1 = storage.useStorage('key1', 'default1');
    const value2 = storage.useStorage('key2', 'default2');
    
    storage.mergeData({
      key1: 'merged1',
      key3: 'new-value'
    });
    
    expect(value1.value).toBe('merged1');
    expect(value1.isDefaultValue).toBe(false);
    expect(value2.value).toBe('default2');
    expect(value2.isDefaultValue).toBe(true);
    
    const value3 = storage.useStorage('key3', 'default3');
    expect(value3.value).toBe('new-value');
  });

  it('应该支持重置功能', () => {
    const testValue = storage.useStorage('test.reset', 'original');
    
    testValue.value = 'changed';
    expect(testValue.value).toBe('changed');
    expect(testValue.isDefaultValue).toBe(false);
    
    testValue.reset();
    expect(testValue.value).toBe('original');
    expect(testValue.isDefaultValue).toBe(true);
  });
});
