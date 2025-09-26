/**
 * 插件清单 (Manifest) 类型定义
 */

import type { PluginName, ServiceName } from './brands';

/**
 * 插件清单接口
 */
export interface Manifest {
  /** 插件名称 */
  name: PluginName;
  /** 插件版本 */
  version: string;
  /** 插件描述 */
  description?: string;
  /** 插件作者 */
  author?: string;
  /** 插件许可证 */
  license?: string;
  /** 插件主页 */
  homepage?: string;
  /** 插件仓库 */
  repository?: {
    type: string;
    url: string;
  };
  /** 插件关键词 */
  keywords?: string[];
  /** 插件依赖 */
  dependencies?: PluginName[];
  /** 插件提供的服务 */
  provides?: ServiceName[];
  /** 插件消费的服务 */
  consumes?: ServiceName[];
  /** 插件支持的作用域 */
  scopes?: string[];
  /** 插件配置模式 */
  configSchema?: ConfigSchema;
  /** 插件入口点 */
  entry?: string;
  /** 插件类型 */
  type?: 'core' | 'feature' | 'integration' | 'theme';
  /** 插件优先级 */
  priority?: number;
  /** 插件是否必需 */
  required?: boolean;
  /** 插件是否可禁用 */
  disableable?: boolean;
}

/**
 * 配置模式定义
 */
export interface ConfigSchema {
  /** 配置属性定义 */
  properties: Record<string, ConfigProperty>;
  /** 必需的配置属性 */
  required?: string[];
  /** 配置的默认值 */
  default?: Record<string, any>;
  /** 配置验证规则 */
  validation?: ValidationRule[];
}

/**
 * 配置属性定义
 */
export interface ConfigProperty {
  /** 属性类型 */
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  /** 属性描述 */
  description?: string;
  /** 属性默认值 */
  default?: any;
  /** 属性是否必需 */
  required?: boolean;
  /** 属性枚举值 */
  enum?: any[];
  /** 属性最小值（数字类型） */
  minimum?: number;
  /** 属性最大值（数字类型） */
  maximum?: number;
  /** 属性最小长度（字符串/数组类型） */
  minLength?: number;
  /** 属性最大长度（字符串/数组类型） */
  maxLength?: number;
  /** 属性模式（字符串类型） */
  pattern?: string;
  /** 数组项类型 */
  items?: ConfigProperty;
  /** 对象属性定义 */
  properties?: Record<string, ConfigProperty>;
}

/**
 * 验证规则
 */
export interface ValidationRule {
  /** 验证规则类型 */
  type: 'custom' | 'format' | 'pattern';
  /** 验证规则名称 */
  name: string;
  /** 验证规则参数 */
  params?: Record<string, any>;
  /** 验证失败时的错误消息 */
  message?: string;
  /** 自定义验证函数 */
  validator?: (value: any) => boolean | string;
}

/**
 * 插件清单验证结果
 */
export interface ManifestValidationResult {
  /** 是否有效 */
  valid: boolean;
  /** 错误列表 */
  errors: string[];
  /** 警告列表 */
  warnings: string[];
}

/**
 * 清单工具函数
 */
export namespace ManifestUtils {
  /**
   * 验证插件清单
   */
  export function validate(manifest: Manifest): ManifestValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // 必需字段检查
    if (!manifest.name) {
      errors.push('Plugin name is required');
    }

    if (!manifest.version) {
      errors.push('Plugin version is required');
    } else if (!isValidVersion(manifest.version)) {
      errors.push('Invalid version format');
    }

    // 版本格式检查
    if (manifest.version && !isValidVersion(manifest.version)) {
      errors.push('Version must follow semantic versioning (e.g., 1.0.0)');
    }

    // 依赖检查
    if (manifest.dependencies) {
      for (const dep of manifest.dependencies) {
        if (!isValidPluginName(dep)) {
          errors.push(`Invalid dependency name: ${dep}`);
        }
      }
    }

    // 服务检查
    if (manifest.provides) {
      for (const service of manifest.provides) {
        if (!isValidServiceName(service)) {
          errors.push(`Invalid service name: ${service}`);
        }
      }
    }

    if (manifest.consumes) {
      for (const service of manifest.consumes) {
        if (!isValidServiceName(service)) {
          errors.push(`Invalid consumed service name: ${service}`);
        }
      }
    }

    // 配置模式检查
    if (manifest.configSchema) {
      const configErrors = validateConfigSchema(manifest.configSchema);
      errors.push(...configErrors);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * 检查版本格式是否有效
   */
  function isValidVersion(version: string): boolean {
    const semverRegex = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?(\+[a-zA-Z0-9.-]+)?$/;
    return semverRegex.test(version);
  }

  /**
   * 检查插件名称是否有效
   */
  function isValidPluginName(name: string): boolean {
    return typeof name === 'string' && name.length > 0 && /^[a-zA-Z0-9-_]+$/.test(name);
  }

  /**
   * 检查服务名称是否有效
   */
  function isValidServiceName(name: string): boolean {
    return typeof name === 'string' && name.length > 0 && /^[a-zA-Z0-9-_:]+$/.test(name);
  }

  /**
   * 验证配置模式
   */
  function validateConfigSchema(schema: ConfigSchema): string[] {
    const errors: string[] = [];

    if (!schema.properties || typeof schema.properties !== 'object') {
      errors.push('Config schema properties must be an object');
      return errors;
    }

    // 检查必需字段
    if (schema.required) {
      for (const field of schema.required) {
        if (!(field in schema.properties)) {
          errors.push(`Required field '${field}' not defined in properties`);
        }
      }
    }

    // 检查属性定义
    for (const [key, prop] of Object.entries(schema.properties)) {
      if (!prop.type) {
        errors.push(`Property '${key}' must have a type`);
      }

      if (prop.enum && !Array.isArray(prop.enum)) {
        errors.push(`Property '${key}' enum must be an array`);
      }

      if (prop.type === 'array' && !prop.items) {
        errors.push(`Property '${key}' of type 'array' must define items`);
      }

      if (prop.type === 'object' && !prop.properties) {
        errors.push(`Property '${key}' of type 'object' must define properties`);
      }
    }

    return errors;
  }
}
