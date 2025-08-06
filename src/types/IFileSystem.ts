/**
 * 路径处理接口
 * 提供路径相关的工具方法
 */
export interface IPath {
    /**
     * 规范化路径
     * @param path 路径
     * @returns 规范化后的路径
     */
    normalizePath(path: string): Promise<string>;

    /**
     * 获取文件的基础名称（包含扩展名）
     * @param filePath 文件路径
     * @returns 文件基础名称
     */
    getBaseName(filePath: string): Promise<string>;

    /**
     * 获取文件的目录名
     * @param filePath 文件路径
     * @returns 目录名
     */
    getDirName(filePath: string): Promise<string>;

    /**
     * 获取文件扩展名
     * @param filePath 文件路径
     * @returns 扩展名
     */
    getExtension(filePath: string): Promise<string>;

    /**
     * 连接路径
     * @param paths 路径片段
     * @returns 连接后的路径
     */
    joinPath(...paths: string[]): Promise<string>;
}

/**
 * 基础文件系统接口
 * 提供最基本的文件操作功能
 */
export interface IFileSystemBase extends IPath {
    /**
     * 读取文件内容
     * @param filePath 文件路径
     * @param createIfNotExists 如果文件不存在是否创建
     * @returns 文件内容
     */
    readFile(filePath: string, createIfNotExists?: boolean): Promise<string>;

    /**
     * 写入文件内容
     * @param filePath 文件路径
     * @param data 要写入的数据
     * @param createIfNotExists 如果文件不存在是否创建
     */
    writeFile(filePath: string, data: string, createIfNotExists?: boolean): Promise<void>;

    /**
     * 删除文件
     * @param filePath 文件路径
     */
    deleteFile(filePath: string): Promise<void>;

    /**
     * 删除目录（及其所有内容）
     * @param dirPath 目录路径
     * @param recursive 是否递归删除子目录，默认为 true
     */
    deleteDirectory(dirPath: string, recursive?: boolean): Promise<void>;

    /**
     * 检查文件是否存在
     * @param filePath 文件路径
     * @returns 文件是否存在
     */
    checkFileExists(filePath: string): Promise<boolean>;

    /**
     * 检查目录是否存在
     * @param dirPath 目录路径
     * @returns 目录是否存在
     */
    checkDirectoryExists(dirPath: string): Promise<boolean>;

    /**
     * 创建目录
     * @param dirPath 目录路径
     */
    createDirectory(dirPath: string): Promise<void>;

    /**
     * 列出目录内容
     * @param dirPath 目录路径
     * @returns 目录中的文件和子目录列表
     */
    listDirectory(dirPath: string): Promise<string[]>;

    // 文件/目录操作
    /**
     * 重命名文件
     * @param oldPath 原文件路径
     * @param newPath 新文件路径
     */
    renameFile(oldPath: string, newPath: string): Promise<void>;

    /**
     * 重命名目录
     * @param oldPath 原目录路径
     * @param newPath 新目录路径
     */
    renameDirectory(oldPath: string, newPath: string): Promise<void>;

    /**
     * 移动文件
     * @param oldPath 原文件路径
     * @param newPath 新文件路径
     */
    moveFile(oldPath: string, newPath: string): Promise<void>;

    /**
     * 移动目录
     * @param oldPath 原目录路径
     * @param newPath 新目录路径
     */
    moveDirectory(oldPath: string, newPath: string): Promise<void>;

    /**
     * 复制文件
     * @param oldPath 原文件路径
     * @param newPath 新文件路径
     */
    copyFile(oldPath: string, newPath: string): Promise<void>;

    /**
     * 复制目录
     * @param oldPath 原目录路径
     * @param newPath 新目录路径
     */
    copyDirectory(oldPath: string, newPath: string): Promise<void>;
}
