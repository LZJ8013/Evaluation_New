/** @type {import('next').NextConfig} */
const nextConfig = {
  // 确保API路由在Node.js环境中运行，而不是Edge Runtime
  serverRuntimeConfig: {
    // 在这里添加仅服务器端可用的配置
  },
  // 配置哪些包应该在Node.js环境中运行，而不是Edge Runtime
  serverExternalPackages: [
    'mongodb',
    'jsonwebtoken',
    'crypto'
  ],
  // 其他配置
  experimental: {
    // 其他实验性配置（如果需要）
  }
};

module.exports = nextConfig;