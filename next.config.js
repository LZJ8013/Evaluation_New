/** @type {import('next').NextConfig} */
const nextConfig = {
  // 确保这些包在Node.js环境中运行，而不是Edge Runtime
  serverExternalPackages: [
    'mongodb', 
    'jsonwebtoken', 
    'crypto', 
    'mongodb-connection-string-url',
    'bson',
    '@mongodb-js/saslprep'
  ],
  
  // 设置输出模式为独立模式，适合部署到 Vercel
  output: 'standalone',
  
  // 强制所有API路由在Node.js环境中运行
  experimental: {
    // 其他实验性配置
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
};

module.exports = nextConfig;