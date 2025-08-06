import type { IFileSystemBase } from '../types/IFileSystem';

/**
 * 内存文件系统实现
 * 用于测试和演示目的
 */
export class MemoryFileSystem implements IFileSystemBase {
  private files: Map<string, string> = new Map();

  async readFile(filePath: string, createIfNotExists?: boolean): Promise<string> {
    const normalizedPath = await this.normalizePath(filePath);
    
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
    const normalizedPath = await this.normalizePath(filePath);
    
    if (!createIfNotExists && !this.files.has(normalizedPath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    this.files.set(normalizedPath, data);
  }

  async deleteFile(filePath: string): Promise<void> {
    const normalizedPath = await this.normalizePath(filePath);
    
    if (!this.files.has(normalizedPath)) {
      throw new Error(`File not found: ${filePath}`);
    }
    
    this.files.delete(normalizedPath);
  }

  async deleteDirectory(dirPath: string, recursive: boolean = true): Promise<void> {
    const normalizedPath = await this.normalizePath(dirPath);
    // 确保路径以 / 结尾以匹配目录
    const dirPathWithSlash = normalizedPath.endsWith('/') ? normalizedPath : normalizedPath + '/';
    
    // 查找所有以此目录路径开头的文件
    const filesToDelete: string[] = [];
    for (const filePath of this.files.keys()) {
      if (filePath.startsWith(dirPathWithSlash)) {
        filesToDelete.push(filePath);
      }
    }
    
    if (filesToDelete.length === 0) {
      throw new Error(`Directory not found: ${dirPath}`);
    }
    
    if (!recursive) {
      // 检查是否有子目录
      for (const filePath of filesToDelete) {
        const relativePath = filePath.substring(dirPathWithSlash.length);
        if (relativePath.includes('/')) {
          throw new Error(`Directory not empty and recursive=false: ${dirPath}`);
        }
      }
    }
    
    // 删除所有文件
    for (const filePath of filesToDelete) {
      this.files.delete(filePath);
    }
  }

  async checkFileExists(filePath: string): Promise<boolean> {
    const normalizedPath = await this.normalizePath(filePath);
    return this.files.has(normalizedPath);
  }

  async checkDirectoryExists(dirPath: string): Promise<boolean> {
    const normalizedPath = await this.normalizePath(dirPath);
    // 确保路径以 / 结尾以匹配目录
    const dirPathWithSlash = normalizedPath.endsWith('/') ? normalizedPath : normalizedPath + '/';
    
    // 检查是否有任何文件以此目录路径开头
    for (const filePath of this.files.keys()) {
      if (filePath.startsWith(dirPathWithSlash)) {
        return true;
      }
    }
    
    return false;
  }

  async createDirectory(_dirPath: string): Promise<void> {
    // 内存文件系统不需要显式创建目录
    // 这里什么也不做
  }

  async listDirectory(dirPath: string): Promise<string[]> {
    const normalizedPath = await this.normalizePath(dirPath);
    // 确保路径以 / 结尾以匹配目录
    const dirPathWithSlash = normalizedPath.endsWith('/') ? normalizedPath : normalizedPath + '/';
    
    const items = new Set<string>();
    
    for (const filePath of this.files.keys()) {
      if (filePath.startsWith(dirPathWithSlash)) {
        const relativePath = filePath.substring(dirPathWithSlash.length);
        // 获取直接子项（文件或目录的第一级）
        const firstSegment = relativePath.split('/')[0];
        if (firstSegment) {
          items.add(firstSegment);
        }
      }
    }
    
    return Array.from(items).sort();
  }

  async normalizePath(path: string): Promise<string> {
    return path.replace(/\\/g, '/').replace(/\/+/g, '/');
  }

  async getBaseName(filePath: string): Promise<string> {
    const normalized = await this.normalizePath(filePath);
    const parts = normalized.split('/');
    return parts[parts.length - 1] || '';
  }

  async getDirName(filePath: string): Promise<string> {
    const normalized = await this.normalizePath(filePath);
    const parts = normalized.split('/');
    parts.pop();
    return parts.join('/') || '/';
  }

  async getExtension(filePath: string): Promise<string> {
    const baseName = await this.getBaseName(filePath);
    const lastDot = baseName.lastIndexOf('.');
    return lastDot > 0 ? baseName.substring(lastDot) : '';
  }

  async joinPath(...paths: string[]): Promise<string> {
    return await this.normalizePath(paths.join('/'));
  }

  // 文件/目录操作实现
  async renameFile(oldPath: string, newPath: string): Promise<void> {
    const normalizedOldPath = await this.normalizePath(oldPath);
    const normalizedNewPath = await this.normalizePath(newPath);
    
    if (!this.files.has(normalizedOldPath)) {
      throw new Error(`File not found: ${oldPath}`);
    }
    
    if (this.files.has(normalizedNewPath)) {
      throw new Error(`File already exists: ${newPath}`);
    }
    
    const content = this.files.get(normalizedOldPath)!;
    this.files.set(normalizedNewPath, content);
    this.files.delete(normalizedOldPath);
  }

  async renameDirectory(oldPath: string, newPath: string): Promise<void> {
    const normalizedOldPath = await this.normalizePath(oldPath);
    const normalizedNewPath = await this.normalizePath(newPath);
    
    // 确保路径以 / 结尾以匹配目录
    const oldDirPath = normalizedOldPath.endsWith('/') ? normalizedOldPath : normalizedOldPath + '/';
    const newDirPath = normalizedNewPath.endsWith('/') ? normalizedNewPath : normalizedNewPath + '/';
    
    // 查找所有以旧路径开头的文件
    const filesToRename: Array<[string, string]> = [];
    for (const filePath of this.files.keys()) {
      if (filePath.startsWith(oldDirPath)) {
        const relativePath = filePath.substring(oldDirPath.length);
        const newFilePath = newDirPath + relativePath;
        filesToRename.push([filePath, newFilePath]);
      }
    }
    
    if (filesToRename.length === 0) {
      throw new Error(`Directory not found or empty: ${oldPath}`);
    }
    
    // 执行重命名
    for (const [oldFilePath, newFilePath] of filesToRename) {
      const content = this.files.get(oldFilePath)!;
      this.files.set(newFilePath, content);
      this.files.delete(oldFilePath);
    }
  }

  async moveFile(oldPath: string, newPath: string): Promise<void> {
    // 在内存文件系统中，移动文件等同于重命名文件
    await this.renameFile(oldPath, newPath);
  }

  async moveDirectory(oldPath: string, newPath: string): Promise<void> {
    // 在内存文件系统中，移动目录等同于重命名目录
    await this.renameDirectory(oldPath, newPath);
  }

  async copyFile(oldPath: string, newPath: string): Promise<void> {
    const normalizedOldPath = await this.normalizePath(oldPath);
    const normalizedNewPath = await this.normalizePath(newPath);
    
    if (!this.files.has(normalizedOldPath)) {
      throw new Error(`File not found: ${oldPath}`);
    }
    
    if (this.files.has(normalizedNewPath)) {
      throw new Error(`File already exists: ${newPath}`);
    }
    
    const content = this.files.get(normalizedOldPath)!;
    this.files.set(normalizedNewPath, content);
  }

  async copyDirectory(oldPath: string, newPath: string): Promise<void> {
    const normalizedOldPath = await this.normalizePath(oldPath);
    const normalizedNewPath = await this.normalizePath(newPath);
    
    // 确保路径以 / 结尾以匹配目录
    const oldDirPath = normalizedOldPath.endsWith('/') ? normalizedOldPath : normalizedOldPath + '/';
    const newDirPath = normalizedNewPath.endsWith('/') ? normalizedNewPath : normalizedNewPath + '/';
    
    // 查找所有以旧路径开头的文件
    const filesToCopy: Array<[string, string]> = [];
    for (const filePath of this.files.keys()) {
      if (filePath.startsWith(oldDirPath)) {
        const relativePath = filePath.substring(oldDirPath.length);
        const newFilePath = newDirPath + relativePath;
        filesToCopy.push([filePath, newFilePath]);
      }
    }
    
    if (filesToCopy.length === 0) {
      throw new Error(`Directory not found or empty: ${oldPath}`);
    }
    
    // 执行复制
    for (const [oldFilePath, newFilePath] of filesToCopy) {
      const content = this.files.get(oldFilePath)!;
      this.files.set(newFilePath, content);
    }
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
