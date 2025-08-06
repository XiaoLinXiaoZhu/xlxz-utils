#!/usr/bin/env node

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

console.log('🔍 检查包发布准备情况...\n');

const packageJson = JSON.parse(readFileSync('package.json', 'utf-8'));

// 检查必要的文件
const requiredFiles = [
  'README.md',
  'LICENSE',
  'dist/index.js',
  'dist/index.esm.js',
  'dist/index.d.ts'
];

let allChecked = true;

console.log('📁 文件检查:');
requiredFiles.forEach(file => {
  const exists = existsSync(file);
  console.log(`  ${exists ? '✅' : '❌'} ${file}`);
  if (!exists) allChecked = false;
});

console.log('\n📦 Package.json 检查:');
const requiredFields = [
  'name',
  'version',
  'description',
  'main',
  'module',
  'types',
  'files',
  'keywords',
  'author',
  'license'
];

requiredFields.forEach(field => {
  const exists = packageJson[field];
  console.log(`  ${exists ? '✅' : '❌'} ${field}: ${exists || '缺失'}`);
  if (!exists) allChecked = false;
});

console.log('\n🔧 构建检查:');
try {
  const distIndex = readFileSync('dist/index.js', 'utf-8');
  const hasExports = distIndex.includes('exports') || distIndex.includes('module.exports');
  console.log(`  ${hasExports ? '✅' : '❌'} 构建文件包含导出`);
  
  const dtsFile = readFileSync('dist/index.d.ts', 'utf-8');
  const hasTypeExports = dtsFile.includes('export');
  console.log(`  ${hasTypeExports ? '✅' : '❌'} 类型定义文件包含导出`);
  
  if (!hasExports || !hasTypeExports) allChecked = false;
} catch (e) {
  console.log('  ❌ 无法读取构建文件');
  allChecked = false;
}

console.log('\n📊 统计信息:');
console.log(`  包名: ${packageJson.name}`);
console.log(`  版本: ${packageJson.version}`);
console.log(`  描述: ${packageJson.description}`);

if (allChecked) {
  console.log('\n🎉 所有检查通过！包已准备好发布。');
  console.log('\n发布命令:');
  console.log('  npm publish --access public');
} else {
  console.log('\n❌ 有些检查未通过，请修复后再发布。');
  process.exit(1);
}
