import { describe, it, expect, vi } from 'vitest';
import { debounce, Debouncer } from '../debouncer';

describe('Debouncer', () => {
  describe('装饰器功能测试', () => {
    it('应该正确创建装饰器函数', () => {
      const decorator = debounce(300);
      expect(typeof decorator).toBe('function');
    });

    it('应该正确应用装饰器到方法', () => {
      class TestClass {
        callCount = 0;

        @debounce(100)
        testMethod() {
          this.callCount++;
        }
      }

      const instance = new TestClass();
      expect(instance.callCount).toBe(0);
      
      // 调用方法
      instance.testMethod();
      expect(instance.callCount).toBe(1); // Leading 模式应该立即执行
    });

    it('应该支持不同配置选项', () => {
      const decorator1 = debounce(100);
      const decorator2 = debounce(200, true);
      const decorator3 = debounce(300, false);
      
      expect(typeof decorator1).toBe('function');
      expect(typeof decorator2).toBe('function');
      expect(typeof decorator3).toBe('function');
    });

    it('应该抛出错误当装饰器应用到非方法上', () => {
      const target = {};
      const propertyKey = 'notAMethod';
      const descriptor = {
        value: 'not a function',
        enumerable: true,
        configurable: true,
        writable: true
      };

      const decorator = debounce(100);
      
      expect(() => {
        decorator(target, propertyKey, descriptor as any);
      }).toThrow('@debounce can only be applied to methods');
    });
  });

  describe('Debouncer类测试', () => {
    it('应该正确创建Debouncer实例', () => {
      const fn = vi.fn();
      const debouncer = new Debouncer(fn, 300);
      
      expect(debouncer).toBeDefined();
      expect(typeof debouncer.invoke).toBe('function');
      expect(typeof debouncer.cancel).toBe('function');
      expect(typeof debouncer.dispose).toBe('function');
    });

    it('应该正确设置和获取延迟时间', () => {
      const fn = vi.fn();
      const debouncer = new Debouncer(fn, 300);
      
      expect(debouncer.getDelay()).toBe(300);
      
      debouncer.setDelay(500);
      expect(debouncer.getDelay()).toBe(500);
    });

    it('应该正确检查待执行状态', () => {
      const fn = vi.fn();
      const debouncer = new Debouncer(fn, 100);
      
      expect(debouncer.isPending()).toBe(false);
      
      debouncer.invoke();
      expect(debouncer.isPending()).toBe(false); // Leading 模式立即执行
      
      // 测试非 Leading 模式
      const debouncer2 = new Debouncer(fn, 100, false);
      debouncer2.invoke();
      expect(debouncer2.isPending()).toBe(true);
      
      debouncer2.cancel();
      expect(debouncer2.isPending()).toBe(false);
    });
  });
});
