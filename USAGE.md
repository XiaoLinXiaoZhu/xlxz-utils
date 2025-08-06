# 快速使用指南

## 安装

```bash
npm install @xlxz/utils
```

## 基础示例

### 1. 存储管理

```typescript
import { Storage, MemoryFileSystem } from '@xlxz/utils';

// 创建文件系统（你也可以实现自己的文件系统）
const fileSystem = new MemoryFileSystem();
const storage = new Storage(fileSystem, 'my-app');

// 创建存储值
const userTheme = storage.useStorage('user.theme', 'light');
const userName = storage.useStorage('user.name', 'Anonymous');

// 读取和修改值
console.log(userTheme.value); // 'light'
userTheme.value = 'dark';

// 层级化存储
console.log(storage.toObject());
// 输出: { user: { theme: 'dark', name: 'Anonymous' } }
```

### 2. 防抖装饰器

```typescript
import { debounce } from '@xlxz/utils';

class SearchComponent {
  @debounce(300) // 300ms 防抖
  onSearch(query: string) {
    console.log('搜索:', query);
  }
  
  @debounce(1000, false) // 传统防抖模式
  onSave() {
    console.log('保存');
  }
}
```

### 3. 使用装饰器简化存储

```typescript
import { Storage, StorageClassDecorator, StorageDecorator } from '@xlxz/utils';

@StorageClassDecorator(storage)
class AppSettings {
  @StorageDecorator('app.theme', 'light')
  theme!: any;
  
  @StorageDecorator('app.language', 'en')
  language!: any;
}

const settings = new AppSettings();
console.log(settings.theme.value); // 'light'
settings.theme.value = 'dark';
```

## 完整示例

参考 `examples/usage-examples.ts` 了解更多用法。

## 文件系统接口

Storage 需要一个实现 `IFileSystemBase` 的文件系统：

```typescript
import { IFileSystemBase } from '@xlxz/utils';

class MyFileSystem implements IFileSystemBase {
  // 实现接口方法...
}
```

## Vue 3 集成

如果你在 Vue 3 项目中使用，Storage 会自动使用 Vue 的响应式系统。如果没有 Vue，会使用回退实现。

```typescript
// Vue 3 项目中
import { Storage } from '@xlxz/utils';
// 自动支持响应式

// 非 Vue 项目中
// 仍然可以使用，但没有响应式特性
```
