/** @type {import('next').NextConfig} */
const nextConfig = {
  // 配置哪些路径应该在Edge Runtime中运行，哪些应该在Node.js环境中运行
  experimental: {
    // 禁用Edge Runtime的路径
    instrumentationHook: false,
    serverComponentsExternalPackages: [
      'mongodb',
      'jsonwebtoken',
      'crypto'
    ],
  },
  // 确保API路由在Node.js环境中运行，而不是Edge Runtime
  serverRuntimeConfig: {
    // 在这里添加仅服务器端可用的配置
  },
  // 其他配置
};

module.exports = nextConfig;