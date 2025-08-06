// 测试 @xlxz/utils 包的功能
import { 
  flattenObject, 
  unflattenObject, 
  isEmpty, 
  Debouncer,
  debounce
} from '@xlxz/utils';

console.log('🎉 @xlxz/utils 安装和导入成功！\n');

// 测试 ObjectUtils
console.log('📦 测试 ObjectUtils:');
const nested = {
  user: {
    name: 'John',
    profile: {
      age: 30,
      city: 'Beijing'
    }
  },
  settings: {
    theme: 'dark'
  }
};

const flattened = flattenObject(nested);
console.log('扁平化结果:', flattened);

const restored = unflattenObject(flattened);
console.log('还原结果:', restored);

// 测试 isEmpty
console.log('\n🔍 测试 isEmpty:');
console.log('isEmpty(""):', isEmpty(''));
console.log('isEmpty(0):', isEmpty(0));
console.log('isEmpty([]):', isEmpty([]));
console.log('isEmpty({}):', isEmpty({}));
console.log('isEmpty("hello"):', isEmpty('hello'));

// 测试 Debouncer
console.log('\n⏱️ 测试 Debouncer:');
const debouncerFn = () => {
  count++;
  console.log(`防抖执行了 ${count} 次`);
};
const debouncer = new Debouncer(debouncerFn, 1000);
let count = 0;

debouncer.invoke();

// 快速调用多次
debouncer.invoke();
debouncer.invoke();
debouncer.invoke();

setTimeout(() => {
  console.log('1秒后的状态:');
  console.log('防抖器挂起状态:', debouncer.isPending());
  console.log('延迟时间:', debouncer.getDelay());
}, 1100);

console.log('\n✅ 所有功能测试完成！');
