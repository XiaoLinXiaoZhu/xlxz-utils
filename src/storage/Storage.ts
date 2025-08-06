import { type Ref, shallowRef, effect, stop, type ReactiveEffectRunner } from "@vue/reactivity";
import { CachedObject } from "../utils/CachedObject";
import { isRefObject } from "../utils/RefHelper";
import { flattenObject, unflattenObject, isEmpty } from "../utils/ObjectUtils";
import { debounce } from "../debouncer";
import type { IFileSystemBase } from "../types/IFileSystem";

export class Storage {
    public _strictMode: boolean = true; // 是否开启严格模式
    public get canSet(): boolean {
        const canSet = !this._strictMode || (!!this._filePath && this._filePath !== '');
        if (!canSet) {
            console.warn(`Storage ${this.storageName} 处于严格模式，且未设置文件路径，无法使用 set 方法`);
        }
        return canSet;
    }
    public storageName: string = '';
    protected _filePath: string = '';
    protected _storageValues: Record<string, StorageValue<any>> = {};


    protected _ifs: IFileSystemBase;
    constructor(ifs: IFileSystemBase, name?: string) {
        if (name) {
            this.storageName = name;
        }
        this._ifs = ifs;
    }

    public mergeData(data: Record<string, any>, force: boolean = false): void {
        // debug
        const oldData = this.toObject();
        
        // 如果传入的数据是层级结构，先扁平化
        const flatData = flattenObject(data);
        
        if (force) {
            this._mergeDataForce(flatData);
        } else {
            this._mergeData(flatData);
        }
        const newData = this.toObject();
        console.log(`Storage ${this.storageName} 数据合并前后对比:`,
            "\n旧数据:", oldData,
            "\n传入数据:", data,
            "\n合并后数据:", newData,
        );

    }

    private _mergeData(data: Record<string, any>): void {
        // 非强制合并，保留已有的值，只合并新值，或者空值
        for (const key in data) {
            if (data.hasOwnProperty(key)) {
                const value = data[key];
                if (isEmpty(value)) {
                    continue; // 跳过空值
                }
                if (!this._storageValues[key]) {
                    this._storageValues[key] = new StorageValue(key, value, this, false);
                } else {
                    // 如果已经存在，且当前值为默认值，则使用配置文件中的值
                    if (this._storageValues[key].isDefaultValue) {
                        this._storageValues[key].value = value;
                        this._storageValues[key].isDefaultValue = false;
                    } else {
                        // 如果已经存在，当前值为空，则更新为新值
                        const currentValue = this._storageValues[key].value;
                        if (isEmpty(currentValue)) {
                            this._storageValues[key].value = value;
                        }
                    }
                }
            }
        }
    }

    private _mergeDataForce(data: Record<string, any>): void {
        // 强制合并，覆盖已有的值
        for (const key in data) {
            if (data.hasOwnProperty(key)) {
                const value = data[key];
                if (isEmpty(value)) {
                    continue; // 跳过空值
                }
                if (!this._storageValues[key]) {
                    this._storageValues[key] = new StorageValue(key, value, this, false);
                } else {
                    // 如果已经存在，直接更新值
                    this._storageValues[key].value = value;
                    this._storageValues[key].isDefaultValue = false;
                }
            }
        }
    }

    public async loadFrom(filePath: string): Promise<void> {
        console.log(`从 ${filePath} 读取配置`, new Error());
        this._filePath = filePath;
        try {
            const fileExists = await this._ifs.checkFileExists(filePath);
            if (fileExists) {
                const rawData = await this._ifs.readFile(filePath, true);
                console.log(`读取到配置文件 ${filePath} 的内容`, rawData);
                await this.mergeData(JSON.parse(rawData));
            } else {
                console.log(`文件 ${filePath} 不存在，已创建空配置文件`);
                await this._ifs.writeFile(filePath, JSON.stringify({}), true);
            }
        } catch (e) {
            console.warn('读取配置失败，使用空对象', e);
        }
    }

    public useStorage<T>(key: string, defaultValue: T): StorageValue<T> {
        if (!this._storageValues[key]) {
            this._storageValues[key] = new StorageValue(key, defaultValue, this, true);
        } else {
            // 检查默认值是否一致
            const existingStorageValue = this._storageValues[key] as StorageValue<T>;
            const existingDefault = existingStorageValue.defaultValue;
            
            // 使用 JSON.stringify 进行深度比较（适用于大多数情况）
            if (JSON.stringify(existingDefault) !== JSON.stringify(defaultValue)) {
                console.warn(`Storage key "${key}" 的默认值不一致:`, {
                    existing: existingDefault,
                    provided: defaultValue,
                    action: '使用新的默认值'
                });
                
                // 更新默认值
                existingStorageValue.updateDefaultValue(defaultValue);
            }
        }
        return this._storageValues[key] as StorageValue<T>;
    }

    private _cache: CachedObject = new CachedObject(this.calculateCache.bind(this));
    private calculateCache(): Record<string, any> {
        const cache: Record<string, any> = {};
        for (const key in this._storageValues) {
            if (this._storageValues.hasOwnProperty(key)) {
                cache[key] = this._storageValues[key].value;
            }
        }
        return cache;
    }

    public updateValue<T>(key: string, value: T): void {
        // 更新缓存中的值
        this._cache.setCache(key, value);

        this.saveToFile();
    }

    @debounce(1000, false)
    /**
     * 保存数据到文件
     * @param immediate 是否立即保存，默认为 false
     * 如果为 true，则清除防抖定时器并直接保存
     * 如果为 false，则使用防抖机制，延迟保存
     */
    public async saveToFile(): Promise<void> {
        if (!this._filePath) {
            console.warn('没有设置文件路径，无法保存数据');
            return;
        }
        this.saveToFileImmediate(); // 立即保存
    }


    private async saveToFileImmediate(): Promise<void> {
        try {
            // 使用层级结构保存，让 JSON 文件更易读
            const cache = this._cache.getAllCache();
            const hierarchicalData = unflattenObject(cache);
            await this._ifs.writeFile(this._filePath, JSON.stringify(hierarchicalData, null, 2), true);
            console.log(`数据已保存到 ${this._filePath}`);
        } catch (e) {
            console.error('保存数据失败', e);
        }
    }

    public toObject(): Record<string, any> {
        // 返回层级化的存储对象
        const flatObj: Record<string, any> = {};
        for (const key in this._storageValues) {
            if (this._storageValues.hasOwnProperty(key)) {
                // 如果是默认值，则不包含在序列化结果中
                if (!this._storageValues[key].isDefaultValue) {
                    flatObj[key] = this._storageValues[key].value;
                }
            }
        }
        
        // 转换为层级结构
        return unflattenObject(flatObj);
    }

    public print(): void {
        // 打印当前存储的数据，处理为 object
        const dataToPrint: Record<string, any> = this.toObject();
        console.log(`Storage ${this.storageName} 数据:`, JSON.stringify(dataToPrint, null, 2));
    }

    /**
     * 清理所有存储值的监听器
     * 用于防止内存泄漏
     */
    public dispose(): void {
        for (const key in this._storageValues) {
            if (this._storageValues.hasOwnProperty(key)) {
                this._storageValues[key].dispose();
            }
        }
        this._storageValues = {};
        console.log(`Storage ${this.storageName} disposed`);
    }

    /**
     * 清理特定键的存储值
     */
    public disposeKey(key: string): void {
        if (this._storageValues[key]) {
            this._storageValues[key].dispose();
            delete this._storageValues[key];
            console.log(`Storage key ${key} disposed`);
        }
    }

    /**
     * 重置所有存储值到默认值
     */
    public reset(): void {
        for (const key in this._storageValues) {
            if (this._storageValues.hasOwnProperty(key)) {
                this._storageValues[key].reset();
            }
        }
        console.log(`Storage ${this.storageName} reset to default values`);
    }

    /**
     * 重置特定键的存储值到默认值
     */
    public resetKey(key: string): void {
        if (this._storageValues[key]) {
            this._storageValues[key].reset();
            console.log(`Storage key ${key} reset to default value`);
        } else {
            console.warn(`Storage key ${key} not found`);
        }
    }

    // 添加 Symbol.dispose 支持现代 JavaScript 的 using 语法
    public [Symbol.dispose](): void {
        this.dispose();
    }
}

export class StorageValue<T> {
    // 告诉 Vue 不要对这个对象进行响应式处理
    protected __v_skip = true;

    private parentStorage: Storage;
    private _key: string;
    private _refImpl: Ref<T>;
    public isDefaultValue: boolean;
    private _effectRunner: ReactiveEffectRunner | null = null;
    private _defaultValue: T; // 保存默认值

    get refImpl(): Ref<T> {
        if (!isRefObject(this._refImpl)) {
            console.error(`[ERROR] StorageValue.refImpl 不是 Ref 对象!`, {
                "key": this._key,
                "_refImpl": this._refImpl,
                "_refImpl类型": typeof this._refImpl
            });
            // 尝试修复：重新创建 Ref
            // this._refImpl = shallowRef(this._refImpl as any);
        }
        return this._refImpl;
    }

    get value(): T {
        return this._refImpl.value;
    }

    set value(newValue: T) {
        if (!this.parentStorage.canSet) {
            return;
        }
        // 直接设置值，watch 监听器会自动处理后续逻辑
        this._refImpl.value = newValue;
    }

    constructor(key: string, defaultValue: T, parentStorage: Storage, isDefault: boolean = false) {
        // use shallowRef to avoid deep reactivity issues
        this._refImpl = shallowRef(defaultValue);
        this.parentStorage = parentStorage;
        this._key = key;
        this.isDefaultValue = isDefault;
        this._defaultValue = defaultValue; // 保存默认值

        // 设置监听器，监听 refImpl 的变化
        let previousValue = this._refImpl.value;
        this._effectRunner = effect(() => {
            const currentValue = this._refImpl.value;
            
            // 只有在值真正改变时才触发
            if (currentValue !== previousValue) {
                const oldValue = previousValue;
                previousValue = currentValue;
                
                // 检查父存储是否允许设置值（严格模式检查）
                if (!this.parentStorage.canSet) {
                    console.warn(`Storage ${this.parentStorage.storageName} 处于严格模式，且未设置文件路径，阻止对 ${this._key} 的修改`);
                    
                    // 恢复到默认值，而不是旧值，避免快速点击导致的状态不一致
                    this._refImpl.value = this._defaultValue;
                    previousValue = this._defaultValue;
                    return;
                }
                
                // 标记为非默认值
                this.isDefaultValue = false;
                
                // 上报变化到父存储
                this.parentStorage.updateValue(this._key, currentValue);
                
                console.log(`Storage value changed: ${this._key}`, {
                    oldValue,
                    newValue: currentValue,
                    isDefault: this.isDefaultValue
                });
            }
        });
    }

    // 析构方法，用于清理监听器
    public dispose(): void {
        if (this._effectRunner) {
            stop(this._effectRunner);
            this._effectRunner = null;
            console.log(`Disposed effect for storage key: ${this._key}`);
        }
    }

    // 重置到默认值
    public reset(): void {
        this._refImpl.value = this._defaultValue;
        this.isDefaultValue = true;
        console.log(`Reset storage value ${this._key} to default:`, this._defaultValue);
    }

    // 更新默认值
    public updateDefaultValue(newDefaultValue: T): void {
        this._defaultValue = newDefaultValue;
        console.log(`Updated default value for ${this._key}:`, newDefaultValue);
    }

    // 获取默认值
    public get defaultValue(): T {
        return this._defaultValue;
    }

    // 添加一个 finalizer 模式的清理方法
    public [Symbol.dispose](): void {
        this.dispose();
    }
}
