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
        description: '要使用的MongoDB数据库名称（当前项目为 "Evaluation_New"）'
      },
      {
        name: 'NEXTAUTH_URL',
        required: true,
        sensitive: false,
        description: '站点访问地址，生产环境应设置为实际公网域名'
      },
      {
        name: 'NEXTAUTH_SECRET',
        required: true,
        sensitive: true,
        description: 'JWT 签名密钥，用于登录令牌与鉴权'
      },
      {
        name: 'JWT_SECRET',
        required: true,
        sensitive: true,
        description: '密码重置等功能的 JWT 签名密钥（建议与 NEXTAUTH_SECRET 保持一致）'
      },
      {
        name: 'NEXT_PUBLIC_BASE_URL',
        required: true,
        sensitive: false,
        description: '应用基础地址，用于生成密码重置链接'
      },
      {
        name: 'NODE_ENV',
        required: false,
        sensitive: false,
        description: '应用程序运行环境，通常为 "development" 或 "production"'
      },
      {
        name: 'ENABLE_LOGIN_AUTH',
        required: false,
        sensitive: false,
        description: '是否启用网页登录鉴权（"true" 开启，缺省关闭）'
      }
    ];

    // 检查每个环境变量，敏感值在服务端脱敏后再返回，避免密钥泄露
    const envVars = envVarsToCheck.map(envVar => {
      const rawValue = process.env[envVar.name];
      return {
        name: envVar.name,
        value: envVar.sensitive && rawValue ? '********' : rawValue,
        required: envVar.required,
        sensitive: envVar.sensitive,
        description: envVar.description
      };
    });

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
