const webpack = require('webpack');
const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // 输出独立应用，适合部署到Vercel
  output: 'standalone',
  
  // 确保这些包在服务器端运行
  serverExternalPackages: [
    'mongodb',
    'mongodb-client-encryption',
    'jsonwebtoken',
    'crypto',
    'aws4',
    'socks',
    'snappy',
    '@napi-rs/snappy-darwin-arm64',
    '@napi-rs/snappy-darwin-x64',
    '@napi-rs/snappy-linux-arm64-gnu',
    '@napi-rs/snappy-linux-arm64-musl',
    '@napi-rs/snappy-linux-x64-gnu',
    '@napi-rs/snappy-linux-x64-musl',
    '@napi-rs/snappy-win32-arm64-msvc',
    '@napi-rs/snappy-win32-ia32-msvc',
    '@napi-rs/snappy-win32-x64-msvc',
    'kerberos',
    '@aws-sdk/credential-providers',
    'bson-ext',
    'saslprep',
    'aws4',
    'socks',
    'snappy',
    'bson',
    'mongodb-connection-string-url',
  ],
  
  // Webpack配置
  webpack: (config, { isServer, webpack }) => { // 添加 webpack 实例到参数
    // 添加路径别名
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': path.resolve(__dirname, 'src'),
    };

    // 客户端构建时忽略这些模块
    if (!isServer) {
      // 创建一个空模块的路径
      const emptyModulePath = path.resolve(__dirname, 'src/lib/empty-module.js');
      
      // 添加externals配置
      config.externals = [...(config.externals || []), 
        'mongodb',
        'mongodb-client-encryption',
        'aws4',
        'socks',
        'snappy',
        'bson-ext',
        'kerberos',
        '@aws-sdk/credential-providers',
        'saslprep',
        'bson',
        'mongodb-connection-string-url',
      ];
      
      // 添加fallback配置
      config.resolve.fallback = {
        ...config.resolve.fallback,
        'mongodb': false,
        'mongodb-client-encryption': false,
        'aws4': false,
        'socks': false,
        'snappy': false,
        '@napi-rs/snappy-darwin-arm64': false,
        '@napi-rs/snappy-darwin-x64': false,
        '@napi-rs/snappy-linux-arm64-gnu': false,
        '@napi-rs/snappy-linux-arm64-musl': false,
        '@napi-rs/snappy-linux-x64-gnu': false,
        '@napi-rs/snappy-linux-x64-musl': false,
        '@napi-rs/snappy-win32-arm64-msvc': false,
        '@napi-rs/snappy-win32-ia32-msvc': false,
        '@napi-rs/snappy-win32-x64-msvc': false,
        'kerberos': false,
        '@aws-sdk/credential-providers': false,
        'bson-ext': false,
        'saslprep': false,
        'bson': false,
        'mongodb-connection-string-url': false,
        'crypto': false,
        'stream': require.resolve('stream-browserify'),
        'buffer': require.resolve('buffer/'),
        'util': require.resolve('util/'),
        'zlib': require.resolve('browserify-zlib'),
        'path': require.resolve('path-browserify'),
        'fs': false,
        'net': false,
        'tls': false,
        'child_process': false,
      };
      
      // 使用NormalModuleReplacementPlugin替换MongoDB相关模块
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(
          /mongodb|mongodb-client-encryption|aws4|socks|snappy|@napi-rs\/snappy-.*|kerberos|@aws-sdk\/credential-providers|bson-ext|saslprep|bson|mongodb-connection-string-url/,
          emptyModulePath
        )
      );
      
      // 添加ProvidePlugin以提供全局变量
      config.plugins.push(
        new webpack.ProvidePlugin({
          process: 'process/browser',
          Buffer: ['buffer', 'Buffer'],
        })
      );
    }
    
    return config;
  },
};

module.exports = nextConfig;