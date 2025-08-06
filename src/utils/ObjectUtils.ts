/**
 * 对象工具类
 * 提供扁平化和层级化对象的工具函数
 */

/**
 * 将层级结构的对象扁平化为键值对
 * @param obj 要扁平化的对象
 * @param prefix 键名前缀
 * @param separator 分隔符，默认为 '.'
 * @returns 扁平化后的对象
 * 
 * @example
 * ```typescript
 * const nested = {
 *   user: {
 *     profile: {
 *       name: 'John',
 *       age: 30
 *     },
 *     settings: {
 *       theme: 'dark'
 *     }
 *   }
 * };
 * 
 * const flat = flattenObject(nested);
 * // 结果: {
 * //   'user.profile.name': 'John',
 * //   'user.profile.age': 30,
 * //   'user.settings.theme': 'dark'
 * // }
 * ```
 */
export function flattenObject(obj: Record<string, any>, prefix: string = '', separator: string = '.'): Record<string, any> {
  const result: Record<string, any> = {};
  
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const value = obj[key];
      const fullKey = prefix ? `${prefix}${separator}${key}` : key;
      
      if (value && typeof value === 'object' && !Array.isArray(value) && value.constructor === Object) {
        // 如果是普通对象，递归处理
        Object.assign(result, flattenObject(value, fullKey, separator));
      } else {
        // 否则直接赋值
        result[fullKey] = value;
      }
    }
  }
  
  return result;
}

/**
 * 将扁平化的键值对转换为层级结构对象
 * @param flatObj 扁平化的对象
 * @param separator 分隔符，默认为 '.'
 * @returns 层级结构的对象
 * 
 * @example
 * ```typescript
 * const flat = {
 *   'user.profile.name': 'John',
 *   'user.profile.age': 30,
 *   'user.settings.theme': 'dark'
 * };
 * 
 * const nested = unflattenObject(flat);
 * // 结果: {
 * //   user: {
 * //     profile: {
 * //       name: 'John',
 * //       age: 30
 * //     },
 * //     settings: {
 * //       theme: 'dark'
 * //     }
 * //   }
 * // }
 * ```
 */
export function unflattenObject(flatObj: Record<string, any>, separator: string = '.'): Record<string, any> {
  const result: Record<string, any> = {};
  
  for (const key in flatObj) {
    if (flatObj.hasOwnProperty(key)) {
      const value = flatObj[key];
      const keyParts = key.split(separator);
      
      let current = result;
      for (let i = 0; i < keyParts.length - 1; i++) {
        const part = keyParts[i];
        if (!current[part]) {
          current[part] = {};
        }
        current = current[part];
      }
      
      // 设置最终的值
      current[keyParts[keyParts.length - 1]] = value;
    }
  }
  
  return result;
}

/**
 * 检查一个对象是否为空（没有任何属性）
 * @param obj 要检查的对象
 * @returns 如果对象为空则返回 true
 */
export function isEmptyObject(obj: any): boolean {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return false;
  }
  return Object.keys(obj).length === 0;
}

/**
 * 检查一个值是否为空值（null、undefined、空字符串、空数组、空对象）
 * 注意：数字 0 和布尔值 false 不被认为是空值
 * @param value 要检查的值
 * @returns 如果值为空则返回 true
 */
export function isEmpty(value: any): boolean {
  if (value === null || value === undefined) {
    return true;
  }
  
  if (typeof value === 'string' && value === '') {
    return true;
  }
  
  if (Array.isArray(value) && value.length === 0) {
    return true;
  }
  
  if (isEmptyObject(value)) {
    return true;
  }
  
  return false;
}

/**
 * 深度克隆对象（使用 JSON 序列化，适用于简单对象）
 * @param obj 要克隆的对象
 * @returns 克隆后的对象
 */
export function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  
  try {
    return JSON.parse(JSON.stringify(obj));
  } catch (error) {
    console.warn('深度克隆失败，返回原对象:', error);
    return obj;
  }
}
