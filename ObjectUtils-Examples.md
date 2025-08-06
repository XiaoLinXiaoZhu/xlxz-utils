# ObjectUtils 工具函数示例

这些工具函数从 Storage 类中提取出来，现在可以作为独立的工具使用。

## flattenObject - 对象扁平化

将嵌套的对象结构转换为扁平的键值对：

```typescript
import { flattenObject } from '@xlxz/utils';

const nested = {
  user: {
    profile: {
      name: 'John',
      age: 30
    },
    settings: {
      theme: 'dark'
    }
  },
  app: {
    version: '1.0.0'
  }
};

const flat = flattenObject(nested);
console.log(flat);
// 输出: {
//   'user.profile.name': 'John',
//   'user.profile.age': 30,
//   'user.settings.theme': 'dark',
//   'app.version': '1.0.0'
// }
```

支持自定义分隔符：

```typescript
const flat = flattenObject(nested, '', '/');
// 输出: {
//   'user/profile/name': 'John',
//   'user/profile/age': 30,
//   'user/settings/theme': 'dark',
//   'app/version': '1.0.0'
// }
```

## unflattenObject - 对象层级化

将扁平的键值对转换回嵌套的对象结构：

```typescript
import { unflattenObject } from '@xlxz/utils';

const flat = {
  'user.profile.name': 'John',
  'user.profile.age': 30,
  'user.settings.theme': 'dark',
  'app.version': '1.0.0'
};

const nested = unflattenObject(flat);
console.log(nested);
// 输出: {
//   user: {
//     profile: {
//       name: 'John',
//       age: 30
//     },
//     settings: {
//       theme: 'dark'
//     }
//   },
//   app: {
//     version: '1.0.0'
//   }
// }
```

## isEmpty - 空值检查

检查各种类型的空值：

```typescript
import { isEmpty } from '@xlxz/utils';

console.log(isEmpty(null));        // true
console.log(isEmpty(undefined));   // true
console.log(isEmpty(''));          // true
console.log(isEmpty([]));          // true
console.log(isEmpty({}));          // true

console.log(isEmpty(0));           // false（数字0不是空值）
console.log(isEmpty(false));       // false（布尔值false不是空值）
console.log(isEmpty('hello'));     // false
console.log(isEmpty([1, 2, 3]));   // false
console.log(isEmpty({ a: 1 }));    // false
```

## isEmptyObject - 空对象检查

专门检查对象是否为空：

```typescript
import { isEmptyObject } from '@xlxz/utils';

console.log(isEmptyObject({}));          // true
console.log(isEmptyObject({ a: 1 }));    // false
console.log(isEmptyObject([]));          // false（数组不算空对象）
console.log(isEmptyObject(null));        // false
```

## deepClone - 深度克隆

使用 JSON 序列化进行深度克隆：

```typescript
import { deepClone } from '@xlxz/utils';

const original = {
  a: 1,
  b: {
    c: 2,
    d: {
      e: 3
    }
  },
  f: [1, 2, 3]
};

const cloned = deepClone(original);
cloned.b.c = 999;

console.log(original.b.c);  // 2（原对象未改变）
console.log(cloned.b.c);    // 999（克隆对象已改变）
```

## 组合使用

这些函数可以很好地组合使用：

```typescript
import { flattenObject, unflattenObject, isEmpty } from '@xlxz/utils';

// 扁平化配置，过滤空值，然后重新构建
const config = {
  database: {
    host: 'localhost',
    port: null,  // 空值
    name: 'mydb'
  },
  cache: {
    enabled: true,
    ttl: ''  // 空值
  }
};

const flatConfig = flattenObject(config);

// 过滤掉空值
const cleanConfig = Object.fromEntries(
  Object.entries(flatConfig).filter(([_, value]) => !isEmpty(value))
);

const finalConfig = unflattenObject(cleanConfig);
console.log(finalConfig);
// 输出: {
//   database: {
//     host: 'localhost',
//     name: 'mydb'
//   },
//   cache: {
//     enabled: true
//   }
// }
```

## Storage 类的受益

Storage 类现在使用这些工具函数，代码更加简洁和可维护：

```typescript
// 之前：内联的复杂逻辑
private flattenHierarchicalStructure(obj: Record<string, any>, prefix: string = ''): Record<string, any> {
  // 20+ 行代码
}

// 现在：简洁的调用
private buildHierarchicalStructure(): Record<string, any> {
  const cache = this._cache.getAllCache();
  return unflattenObject(cache);
}
```
