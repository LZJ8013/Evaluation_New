import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // 定义需要检查的环境变量
    const envVarsToCheck = [
      {
        name: 'MONGODB_URI',
        required: true,
        sensitive: true,
        description: 'MongoDB数据库连接字符串，用于连接到MongoDB Atlas或本地MongoDB实例'
      },
      {
        name: 'MONGODB_DB',
        required: true,
        sensitive: false,
        description: '要使用的MongoDB数据库名称，应该设置为 "campus_evaluation"'
      },
      {
        name: 'NEXTAUTH_URL',
        required: true,
        sensitive: false,
        description: 'NextAuth.js的基础URL，在生产环境中应该是你的域名'
      },
      {
        name: 'NEXTAUTH_SECRET',
        required: true,
        sensitive: true,
        description: 'NextAuth.js的密钥，用于加密JWT令牌和会话数据'
      },
      {
        name: 'NODE_ENV',
        required: false,
        sensitive: false,
        description: '应用程序运行环境，通常为 "development" 或 "production"'
      }
    ];

    // 检查每个环境变量
    const envVars = envVarsToCheck.map(envVar => ({
      name: envVar.name,
      value: process.env[envVar.name],
      required: envVar.required,
      sensitive: envVar.sensitive,
      description: envVar.description
    }));

    // 统计信息
    const totalVars = envVars.length;
    const setVars = envVars.filter(env => env.value).length;
    const missingRequired = envVars.filter(env => env.required && !env.value).length;
    const requiredVars = envVars.filter(env => env.required).length;

    return NextResponse.json({
      success: true,
      data: {
        envVars,
        summary: {
          total: totalVars,
          set: setVars,
          missing: totalVars - setVars,
          missingRequired,
          requiredVars
        },
        lastCheck: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('环境变量检查失败:', error);
    
    return NextResponse.json({
      success: false,
      error: '环境变量检查失败',
      data: {
        envVars: [],
        summary: {
          total: 0,
          set: 0,
          missing: 0,
          missingRequired: 0,
          requiredVars: 0
        },
        lastCheck: new Date().toISOString()
      }
    }, { status: 500 });
  }
}