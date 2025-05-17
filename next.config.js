/** @type {import('next').NextConfig} */
const nextConfig = {

=======
  // 配置哪些包应该在Node.js环境中运行，而不是Edge Runtime
  serverComponentsExternalPackages: [
    'mongodb',
    'jsonwebtoken',
    'crypto'
  ],
>>>>>>> 9e2286474688c383a75dbce235ac4ad98017014c
  // 确保API路由在Node.js环境中运行，而不是Edge Runtime
  serverRuntimeConfig: {
    // 在这里添加仅服务器端可用的配置
  },
  // 其他配置
  experimental: {
    // 其他实验性配置（如果需要）
    // 配置哪些包应该在Node.js环境中运行，而不是Edge Runtime
    serverComponentsExternalPackages: [
      'mongodb',
      'jsonwebtoken',
      'crypto'
    ]
=======
>>>>>>> 9e2286474688c383a75dbce235ac4ad98017014c
  }
};

module.exports = nextConfig;