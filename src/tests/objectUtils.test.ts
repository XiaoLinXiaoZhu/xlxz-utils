import { flattenObject, unflattenObject, isEmpty, isEmptyObject, deepClone } from '../utils/ObjectUtils';

describe('ObjectUtils', () => {
  describe('flattenObject', () => {
    it('应该将嵌套对象扁平化', () => {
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

      const result = flattenObject(nested);
      
      expect(result).toEqual({
        'user.profile.name': 'John',
        'user.profile.age': 30,
        'user.settings.theme': 'dark',
        'app.version': '1.0.0'
      });
    });

    it('应该支持自定义分隔符', () => {
      const nested = {
        a: {
          b: {
            c: 'value'
          }
        }
      };

      const result = flattenObject(nested, '', '/');
      
      expect(result).toEqual({
        'a/b/c': 'value'
      });
    });

    it('应该处理数组和原始值', () => {
      const obj = {
        array: [1, 2, 3],
        string: 'hello',
        number: 42,
        boolean: true,
        nullValue: null as any
      };

      const result = flattenObject(obj);
      
      expect(result).toEqual({
        array: [1, 2, 3],
        string: 'hello',
        number: 42,
        boolean: true,
        nullValue: null
      });
    });
  });

  describe('unflattenObject', () => {
    it('应该将扁平化对象还原为嵌套结构', () => {
      const flat = {
        'user.profile.name': 'John',
        'user.profile.age': 30,
        'user.settings.theme': 'dark',
        'app.version': '1.0.0'
      };

      const result = unflattenObject(flat);
      
      expect(result).toEqual({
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
      });
    });

    it('应该支持自定义分隔符', () => {
      const flat = {
        'a/b/c': 'value'
      };

      const result = unflattenObject(flat, '/');
      
      expect(result).toEqual({
        a: {
          b: {
            c: 'value'
          }
        }
      });
    });
  });

  describe('isEmpty', () => {
    it('应该正确识别空值', () => {
      expect(isEmpty(undefined)).toBe(true);
      expect(isEmpty(null)).toBe(true);
      expect(isEmpty('')).toBe(true);
      expect(isEmpty([])).toBe(true);
      expect(isEmpty({})).toBe(true);
    });

    it('应该正确识别非空值', () => {
      expect(isEmpty('hello')).toBe(false);
      expect(isEmpty(0)).toBe(false);
      expect(isEmpty(false)).toBe(false);
      expect(isEmpty([1])).toBe(false);
      expect(isEmpty({ a: 1 })).toBe(false);
    });
  });

  describe('isEmptyObject', () => {
    it('应该正确识别空对象', () => {
      expect(isEmptyObject({})).toBe(true);
    });

    it('应该正确识别非空对象', () => {
      expect(isEmptyObject({ a: 1 })).toBe(false);
      expect(isEmptyObject([])).toBe(false);
      expect(isEmptyObject(null)).toBe(false);
      expect(isEmptyObject('string')).toBe(false);
    });
  });

  describe('deepClone', () => {
    it('应该深度克隆对象', () => {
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
      
      expect(cloned).toEqual(original);
      expect(cloned).not.toBe(original);
      expect(cloned.b).not.toBe(original.b);
      expect(cloned.b.d).not.toBe(original.b.d);
    });

    it('应该处理原始值', () => {
      expect(deepClone('string')).toBe('string');
      expect(deepClone(42)).toBe(42);
      expect(deepClone(true)).toBe(true);
      expect(deepClone(null)).toBe(null);
      expect(deepClone(undefined)).toBe(undefined);
    });
  });

  describe('flattenObject 和 unflattenObject 互逆操作', () => {
    it('应该能够相互转换', () => {
      const original = {
        user: {
          profile: {
            name: 'John',
            age: 30
          },
          settings: {
            theme: 'dark',
            notifications: {
              email: true,
              push: false
            }
          }
        },
        app: {
          version: '1.0.0',
          debug: true
        }
      };

      const flattened = flattenObject(original);
      const unflattened = unflattenObject(flattened);
      
      expect(unflattened).toEqual(original);
    });
  });
});
