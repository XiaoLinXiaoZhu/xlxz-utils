# 🎉 @xlxz/utils v1.0.0 发布成功！

## 发布信息

- **包名**: `@xlxz/utils`
- **版本**: `1.0.0`
- **发布时间**: 2025年8月6日
- **npm 地址**: https://www.npmjs.com/package/@xlxz/utils
- **包大小**: 153.3 kB（压缩后）
- **解压大小**: 769.2 kB

## 包内容

### 核心功能模块

#### 1. Storage 系统
- **`Storage`** - 响应式存储管理类
- **`StorageValue`** - 响应式存储值包装器
- **`StorageProperty`** - 属性装饰器
- **`StorageClassDecorator`** - 类装饰器

#### 2. Debouncer 防抖器
- **`debounce`** - 防抖装饰器
- **`Debouncer`** - 防抖器类

#### 3. ObjectUtils 对象工具
- **`flattenObject`** - 对象扁平化
- **`unflattenObject`** - 对象层级化
- **`isEmpty`** - 空值检查
- **`isEmptyObject`** - 空对象检查
- **`deepClone`** - 深度克隆

#### 4. 响应式工具
- **`isRefObject`** - Ref 对象检查
- **`createRef`** - 创建 Ref
- **`ensureRef`** - 确保 Ref

#### 5. 其他工具
- **`CachedObject`** - 缓存对象
- **`MemoryFileSystem`** - 内存文件系统
- **`IFileSystemBase`** - 文件系统接口（类型）

## 安装和使用

### 安装

```bash
npm install @xlxz/utils
```

### 基本使用

```typescript
import { 
  Storage, 
  debounce, 
  flattenObject, 
  unflattenObject,
  isEmpty 
} from '@xlxz/utils';

// 使用 Storage 系统
const storage = new Storage(fileSystem, 'my-app');
const userSetting = storage.useStorage('user.theme', 'light');

// 使用防抖器
class MyClass {
  @debounce(1000)
  handleInput() {
    console.log('处理输入');
  }
}

// 使用对象工具
const nested = { user: { name: 'John', age: 30 } };
const flat = flattenObject(nested);
// 结果: { 'user.name': 'John', 'user.age': 30 }

const restored = unflattenObject(flat);
// 结果: { user: { name: 'John', age: 30 } }
```

## 技术特性

- ✅ **TypeScript 支持** - 完整的类型定义
- ✅ **ESM/CJS 双模块** - 支持现代和传统模块系统
- ✅ **Tree-shaking 友好** - 按需导入，减少包大小
- ✅ **Vue 3 响应式** - 基于 @vue/reactivity
- ✅ **装饰器支持** - 提供便捷的装饰器 API
- ✅ **完整测试** - 24 个单元测试全部通过
- ✅ **文档齐全** - 包含详细的使用示例

## 依赖

### 生产依赖
- `@vue/reactivity: ^3.5.18` - Vue 3 响应式系统
- `reflect-metadata: ^0.1.13` - 装饰器元数据支持

### 同级依赖
- 无（所有依赖都已内置）

## 版本历史

### v1.0.0 (2025-08-06)
- 🎉 首次发布
- ✨ 完整的 Storage 响应式存储系统
- ✨ 防抖器装饰器和类
- ✨ 对象工具函数集合
- ✨ Vue 3 响应式系统集成
- ✨ TypeScript 装饰器支持
- ✨ 完整的类型定义和文档

## 下一步计划

1. 添加更多对象操作工具函数
2. 支持更多文件系统适配器
3. 添加缓存策略配置
4. 性能优化和包大小优化
5. 添加更多响应式工具函数

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

---

感谢使用 @xlxz/utils！如果觉得有用，请给项目点个星⭐
