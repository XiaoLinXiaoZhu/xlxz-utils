import 'reflect-metadata';
import { Storage, StorageValue } from './Storage';

const STORAGE_METADATA_KEY = Symbol('storage');

interface StoragePropertyMetadata {
  propertyKey: string;
  customStorageKey?: string;
}

// 全局实例计数器，用于生成默认实例名称
const instanceCounters = new Map<string, number>();

// 属性装饰器 - 简化版本，不需要类型推断
export function storage(customStorageKey?: string) {
  return function (target: any, propertyKey: string) {
    console.log(`装饰器标记属性: ${propertyKey}`);
    
    const existingMetadata: StoragePropertyMetadata[] = 
      Reflect.getMetadata(STORAGE_METADATA_KEY, target) || [];
    
    existingMetadata.push({
      propertyKey,
      customStorageKey
    });
    
    Reflect.defineMetadata(STORAGE_METADATA_KEY, existingMetadata, target);
  };
}

// 类装饰器 - 在构造函数中处理初始值
export function StorageClass(storageBackend: Storage) {
  return function <T extends { new (...args: any[]): {} }>(constructor: T) {
    return class extends constructor {
      protected _storageValues: Array<{ key: string; storageValue: StorageValue<any> }> = [];

      constructor(...args: any[]) {
        super(...args);
        
        const className = constructor.name;
        
        // 生成实例名称
        const currentCount = instanceCounters.get(className) || 0;
        const instanceName = currentCount === 0 ? className.toLowerCase() : `${className.toLowerCase()}${currentCount}`;
        instanceCounters.set(className, currentCount + 1);
        
        const metadata: StoragePropertyMetadata[] = 
          Reflect.getMetadata(STORAGE_METADATA_KEY, this) || [];
        
        metadata.forEach(({ propertyKey, customStorageKey }) => {
          // 在构造函数执行后，现在可以获取到初始值了
          const initialRefValue = (this as any)[propertyKey];
          
          if (!initialRefValue || typeof initialRefValue !== 'object' || !('value' in initialRefValue)) {
            console.warn(`属性 ${propertyKey} 不是有效的 ref 对象`);
            return;
          }
          
          // 从 ref 中提取默认值，ref 已经处理了所有类型推断
          const defaultValue = initialRefValue.value;
          
          // 生成存储键
          const finalStorageKey = customStorageKey || `${className}.${instanceName}.${propertyKey}`;
          
          console.log(`设置存储属性: ${finalStorageKey}，默认值:`, defaultValue);
          
          // 使用 ref 的值创建存储
          const storageValue = storageBackend.useStorage(finalStorageKey, defaultValue);
          
          // 保存引用用于后续清理
          this._storageValues.push({ key: finalStorageKey, storageValue });
          
          // 重新定义属性，直接返回存储的 refImpl
          Object.defineProperty(this, propertyKey, {
            get: () => storageValue.refImpl,
            set: (newRef) => {
              // 如果有人尝试设置整个 ref，我们更新存储值
              if (newRef && typeof newRef === 'object' && 'value' in newRef) {
                storageValue.value = newRef.value;
              } else {
                console.warn(`尝试设置 ${propertyKey} 为非 ref 值:`, newRef);
              }
            },
            enumerable: true,
            configurable: true
          });
        });
      }

      public dispose(): void {
        this._storageValues.forEach(({ key, storageValue }) => {
          storageValue.dispose();
          console.log(`Disposed storage property: ${key}`);
        });
        this._storageValues = [];
      }

      public [Symbol.dispose](): void {
        this.dispose();
      }
    };
  };
}

// 别名导出以保持向后兼容性
export { storage as StorageProperty };
export { StorageClass as StorageClassDecorator };
