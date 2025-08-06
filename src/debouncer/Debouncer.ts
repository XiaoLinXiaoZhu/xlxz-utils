/**
 * 防抖装饰器
 * @param delay 防抖延迟时间（毫秒），默认300ms
 * @param leading 是否开启前导执行，默认true
 * @returns 装饰器函数
 */
export function debounce(delay: number = 300, leading: boolean = true) {
  return function (
    _target: any,
    _propertyKey: string | symbol,
    descriptor: PropertyDescriptor
  ): void {
    if (!descriptor || typeof descriptor.value !== 'function') {
      throw new Error('@debounce can only be applied to methods');
    }

    const originalMethod = descriptor.value;
    let timer: any = null; // 使用 any 以支持不同环境
    let lastExecuteTime = 0;

    descriptor.value = function (this: any, ...args: any[]): any {
      const now = Date.now();

      if (leading) {
        // Leading模式：类似技能冷却机制
        const timeSinceLastExecution = now - lastExecuteTime;
        
        if (timeSinceLastExecution >= delay) {
          // 冷却时间已过，可以立即执行
          lastExecuteTime = now;
          return originalMethod.apply(this, args);
        } else {
          // 还在冷却期内，计算还需要等待多久
          const remainingCooldown = delay - timeSinceLastExecution;
          
          // 清除之前的定时器
          if (timer) {
            clearTimeout(timer);
          }
          
          // 设置新的定时器，在冷却期结束时执行
          timer = setTimeout(() => {
            lastExecuteTime = Date.now();
            timer = null;
            originalMethod.apply(this, args);
          }, remainingCooldown);
        }
      } else {
        // 非Leading模式：传统防抖
        // 清除之前的定时器
        if (timer) {
          clearTimeout(timer);
        }
        
        // 设置新的定时器
        timer = setTimeout(() => {
          timer = null;
          originalMethod.apply(this, args);
        }, delay);
      }
    };
  };
}

/**
 * Debouncer 类，提供程序化的防抖功能
 */
export class Debouncer {
  private timer: any = null;
  private delay: number;
  private leading: boolean;
  private lastExecuteTime: number = 0;
  private originalFunction: Function;

  constructor(fn: Function, delay: number = 300, leading: boolean = true) {
    this.originalFunction = fn;
    this.delay = delay;
    this.leading = leading;
  }

  /**
   * 调用防抖函数
   */
  invoke(...args: any[]): any {
    const now = Date.now();

    if (this.leading) {
      const timeSinceLastExecution = now - this.lastExecuteTime;
      
      if (timeSinceLastExecution >= this.delay) {
        this.lastExecuteTime = now;
        return this.originalFunction(...args);
      } else {
        const remainingCooldown = this.delay - timeSinceLastExecution;
        
        if (this.timer) {
          clearTimeout(this.timer);
        }
        
        this.timer = setTimeout(() => {
          this.lastExecuteTime = Date.now();
          this.timer = null;
          this.originalFunction(...args);
        }, remainingCooldown);
      }
    } else {
      if (this.timer) {
        clearTimeout(this.timer);
      }
      
      this.timer = setTimeout(() => {
        this.timer = null;
        this.originalFunction(...args);
      }, this.delay);
    }
  }

  /**
   * 取消待执行的防抖函数
   */
  cancel(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  /**
   * 检查是否有待执行的防抖函数
   */
  isPending(): boolean {
    return this.timer !== null;
  }

  /**
   * 设置新的延迟时间
   */
  setDelay(newDelay: number): void {
    this.delay = newDelay;
  }

  /**
   * 获取当前延迟时间
   */
  getDelay(): number {
    return this.delay;
  }

  /**
   * 销毁防抖器，清理资源
   */
  dispose(): void {
    this.cancel();
  }
}
