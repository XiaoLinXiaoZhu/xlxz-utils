// ref 帮助工具
// 使用 @vue/reactivity 提供的响应式系统

import { ref, shallowRef, isRef, type Ref } from '@vue/reactivity';

// 检查一个值是否是 Ref 对象
export const isRefObject = <T>(value: T | Ref<T>): value is Ref<T> => {
  return isRef(value);
};

// 创建 ref 对象
export const createRef = <T>(value: T): Ref<T> => {
  return shallowRef(value);
};

// 如果某个值不是 Ref 对象，则将其转换为 Ref 对象
export const ensureRef = <T>(value: T | Ref<T>): Ref<T> => {
  if (isRefObject(value)) {
    return value;
  } else {
    return createRef(value);
  }
};
