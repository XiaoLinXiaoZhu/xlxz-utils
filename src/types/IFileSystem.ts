/**
 * 基础文件系统接口
 * 提供最基本的文件操作功能
 */
export interface IFileSystemBase {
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
     * 检查文件是否存在
     * @param filePath 文件路径
     * @returns 文件是否存在
     */
    checkFileExists(filePath: string): Promise<boolean>;

    /**
     * 创建目录
     * @param dirPath 目录路径
     */
    createDirectory(dirPath: string): Promise<void>;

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
