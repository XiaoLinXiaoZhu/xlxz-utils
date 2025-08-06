/**
 * CachedObject.ts
 * @description 一个用于简单代理一个 Object 缓存的对象，比起每次更新值都需要重复计算整个object，使用它可以提高性能
 * @version 1.0.0
 */

export class CachedObject {
  private _cache: Record<string, any> = {};
  public calculateCache = (): Record<string, any> => {
    // Perform cache calculation logic here
    return {};
  };
  private inited: boolean = false;

  private checkInit(): void {
    if (!this.inited) {
      this._cache = this.calculateCache();
      this.inited = true;
    }
  }

  constructor(calculateCache?: () => Record<string, any>) {
    if (calculateCache) {
      this.calculateCache = calculateCache;
    }
  }

  // 强制同步，发生较大变更时使用
  public syncCache(): void {
    this._cache = this.calculateCache();
  }

  // 差异更新，发生小变更时使用
  public setCache(key: string, value: any): void {
    this.checkInit();
    this._cache[key] = value;
  }

  public getCache(key: string): any {
    this.checkInit();
    return this._cache[key];
  }

  public getAllCache(): Record<string, any> {
    this.checkInit();
    return { ...this._cache };
  }
}
