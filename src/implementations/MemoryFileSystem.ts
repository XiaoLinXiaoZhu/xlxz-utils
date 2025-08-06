import type { IFileSystemBase } from '../types/IFileSystem';

/**
 * 内存文件系统实现
 * 用于测试和演示目的
 */
export class MemoryFileSystem implements IFileSystemBase {
  private files: Map<string, string> = new Map();

  async readFile(filePath: string, createIfNotExists?: boolean): Promise<string> {
    const normalizedPath = this.normalizePath(filePath);
    
    if (this.files.has(normalizedPath)) {
      return this.files.get(normalizedPath)!;
    }
    
    if (createIfNotExists) {
      await this.writeFile(normalizedPath, '', true);
      return '';
    }
    
    throw new Error(`File not found: ${filePath}`);
  }

  async writeFile(filePath: string, data: string, createIfNotExists?: boolean): Promise<void> {
    const normalizedPath = this.normalizePath(filePath);
    
    if (!createIfNotExists && !this.files.has(normalizedPath)) {
      throw new Error(`File not found: ${filePath}`);
    }
    
    this.files.set(normalizedPath, data);
  }

  async deleteFile(filePath: string): Promise<void> {
    const normalizedPath = this.normalizePath(filePath);
    
    if (!this.files.has(normalizedPath)) {
      throw new Error(`File not found: ${filePath}`);
    }
    
    this.files.delete(normalizedPath);
  }

  async checkFileExists(filePath: string): Promise<boolean> {
    const normalizedPath = this.normalizePath(filePath);
    return this.files.has(normalizedPath);
  }

  async createDirectory(_dirPath: string): Promise<void> {
    // 内存文件系统不需要显式创建目录
    // 这里什么也不做
  }

  normalizePath(path: string): string {
    return path.replace(/\\/g, '/').replace(/\/+/g, '/');
  }

  getBaseName(filePath: string): string {
    const normalized = this.normalizePath(filePath);
    const parts = normalized.split('/');
    return parts[parts.length - 1] || '';
  }

  getDirName(filePath: string): string {
    const normalized = this.normalizePath(filePath);
    const parts = normalized.split('/');
    parts.pop();
    return parts.join('/') || '/';
  }

  getExtension(filePath: string): string {
    const baseName = this.getBaseName(filePath);
    const lastDot = baseName.lastIndexOf('.');
    return lastDot > 0 ? baseName.substring(lastDot) : '';
  }

  joinPath(...paths: string[]): string {
    return this.normalizePath(paths.join('/'));
  }

  // 额外的辅助方法
  clear(): void {
    this.files.clear();
  }

  listFiles(): string[] {
    return Array.from(this.files.keys());
  }

  getFileCount(): number {
    return this.files.size;
  }
}
