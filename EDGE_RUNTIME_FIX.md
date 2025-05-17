# Edge Runtime 兼容性修复

## 问题描述

在Vercel部署过程中，出现了与Edge Runtime相关的警告信息。这些警告表明项目中的某些Node.js API（如`crypto`、`jsonwebtoken`和`mongodb`）在Edge Runtime环境中不受支持。

主要问题出现在以下模块：

1. `jsonwebtoken`库使用了不兼容的Node.js API
2. `crypto`模块在Edge Runtime中不可用
3. `mongodb`库使用了不兼容的Node.js API（如`process.nextTick`）
4. `auth.ts`文件直接导入了`crypto`模块

5. `next.config.js`中的`serverComponentsExternalPackages`配置选项被标记为无效
6. API路由中的`runtime`, `dynamic`, 和`preferredRegion`导出无法被识别
=======


## 解决方案

为了解决这些兼容性问题，我们采取了以下措施：


### 1. 修复Next.js配置文件

将`serverComponentsExternalPackages`配置移动到了`experimental`对象中，因为这是一个实验性功能：

```js
// next.config.js
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: [
      'mongodb',
      'jsonwebtoken',
      'crypto'
    ]
  }
};
=======
### 1. 创建Next.js配置文件

创建了`next.config.js`文件，配置了哪些包应该在Node.js环境中运行，而不是Edge Runtime：

```js
experimental: {
  serverComponentsExternalPackages: [
    'mongodb',
    'jsonwebtoken',
    'crypto'
  ],
},
>>>>>>> 9e2286474688c383a75dbce235ac4ad98017014c
```

### 2. 修改中间件配置

移除了中间件中的Edge Runtime配置，确保中间件在Node.js环境中运行：

```js
// 移除以下配置
// export const runtime = 'experimental-edge';
```


### 3. 修复API路由配置

创建了集中的路由配置文件 `src/app/api/route-config.ts`，明确指定了运行时环境：

```ts
// src/app/api/route-config.ts
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';
```

在所有API路由中统一导入和导出这些配置：

```ts
// 从集中的配置文件导入
import { runtime, dynamic, preferredRegion } from '@/app/api/route-config';

// 导出配置
export { runtime, dynamic, preferredRegion };
```

### 4. 修改认证工具函数
=======
### 3. 修改认证工具函数
>>>>>>> 9e2286474688c383a75dbce235ac4ad98017014c

对`auth.ts`文件进行了修改，使用条件导入，确保Node.js特定的模块只在服务器端加载：

```typescript
// 使用动态导入，避免在Edge Runtime中直接加载Node.js特定模块
let crypto: any;
let jsonwebtoken: any;
let clientPromise: any;

// 检查是否在服务器端环境
if (typeof window === 'undefined') {
  // 服务器端环境
  crypto = require('crypto');
  jsonwebtoken = require('jsonwebtoken');
  clientPromise = require('./mongodb').default;
}
```

同时，修改了相关函数，确保它们只在服务器端环境中执行：

```typescript
export function generateSalt(): string {
  // 确保在服务器端环境中执行
  if (typeof window !== 'undefined') {
    console.warn('generateSalt 只能在服务器端使用');
    return '';
  }
  return crypto.randomBytes(16).toString('hex');
}
```

### 4. 创建API路由配置

创建了`route-config.ts`文件，确保所有API路由在Node.js环境中运行：

```typescript
// 导出配置，明确指定运行时为Node.js
export const runtime = 'nodejs';

// 导出配置，禁用Edge Runtime
export const preferredRegion = 'auto';

// 导出动态函数，确保路由在请求时执行
export const dynamic = 'force-dynamic';
```

并在API路由中导入和导出这些配置：

```typescript
// 导入API路由配置，确保在Node.js环境中运行
import { runtime, dynamic, preferredRegion } from '@/app/api/route-config';

// 导出配置
export { runtime, dynamic, preferredRegion };
```

## 结论

通过以上修改，我们确保了所有需要Node.js特定API的代码只在服务器端环境中执行，避免了在Edge Runtime中加载不兼容的模块。这样可以解决Vercel部署时出现的警告，并确保应用程序能够正常运行。