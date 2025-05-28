import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import UserModel from '@/models/user';
import SystemSettings from '@/models/SystemSettings';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.NEXTAUTH_SECRET || 'merchant-evaluation-jwt-secret';

// 获取系统设置
export async function GET(request: NextRequest) {
  try {
    // 连接数据库
    await connectDB();

    // 从数据库获取设置
    let settings = await SystemSettings.findOne();
    
    // 如果启用了登录验证，则需要验证身份
    if (settings && settings.enableLoginAuth) {
      // 从cookie获取token
      const token = request.cookies.get('authToken')?.value;
      
      if (!token) {
        return NextResponse.json(
          { error: '未登录' },
          { status: 401 }
        );
      }

      // 验证token并检查管理员权限
      let decoded: any;
      try {
        decoded = jwt.verify(token, JWT_SECRET);
      } catch (error) {
        return NextResponse.json(
          { error: '无效的登录状态' },
          { status: 401 }
        );
      }

      // 验证用户是否为管理员
      const user = await UserModel.findById(decoded.sub);
      if (!user || user.role !== 'admin') {
        return NextResponse.json(
          { error: '权限不足' },
          { status: 403 }
        );
      }
    }
    
    // 如果没有设置记录，创建默认设置
    if (!settings) {
      settings = new SystemSettings({
        siteName: '商户评估系统',
        siteDescription: '专业的商户评估管理平台',
        adminEmail: 'admin@example.com',
        maxFileSize: 10,
        enableNotifications: true,
        backupFrequency: 'daily',
        sessionTimeout: 30,
        enableLoginAuth: false,
        enableBackendUserAuth: false
      });
      await settings.save();
    }

    return NextResponse.json({
      siteName: settings.siteName,
      siteDescription: settings.siteDescription,
      adminEmail: settings.adminEmail,
      maxFileSize: settings.maxFileSize,
      enableNotifications: settings.enableNotifications,
      backupFrequency: settings.backupFrequency,
      sessionTimeout: settings.sessionTimeout,
      enableLoginAuth: settings.enableLoginAuth,
      enableBackendUserAuth: settings.enableBackendUserAuth
    });

  } catch (error) {
    console.error('获取系统设置失败:', error);
    return NextResponse.json(
      { error: '获取系统设置失败' },
      { status: 500 }
    );
  }
}

// 保存系统设置
export async function POST(request: NextRequest) {
  try {
    // 连接数据库
    await connectDB();

    // 获取请求数据
    const settingsData = await request.json();

    // 检查是否启用登录验证
    let currentSettings = await SystemSettings.findOne();
    
    // 如果当前启用了登录验证，或者即将启用登录验证，则需要验证身份
    // 但如果是要关闭登录验证，则允许在未登录状态下操作（避免死锁）
    const needAuth = (currentSettings && currentSettings.enableLoginAuth) || 
                     (settingsData.enableLoginAuth && settingsData.enableLoginAuth !== false);
    
    if (needAuth) {
      // 从Authorization头或cookie获取token
      const authHeader = request.headers.get('Authorization');
      let token = null;
      
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
      } else {
        token = request.cookies.get('authToken')?.value;
      }
      
      if (!token) {
        return NextResponse.json(
          { error: '未登录' },
          { status: 401 }
        );
      }

      // 验证token并检查管理员权限
      let decoded: any;
      try {
        decoded = jwt.verify(token, JWT_SECRET);
      } catch (error) {
        return NextResponse.json(
          { error: '无效的登录状态' },
          { status: 401 }
        );
      }

      // 验证用户是否为管理员
      const user = await UserModel.findById(decoded.sub);
      if (!user || user.role !== 'admin') {
        return NextResponse.json(
          { error: '权限不足' },
          { status: 403 }
        );
      }
    }

    // 设置数据已在上面获取

    // 查找现有设置或创建新的设置
    let systemSettings = await SystemSettings.findOne();
    
    if (systemSettings) {
      // 更新现有设置
      Object.assign(systemSettings, settingsData);
      await systemSettings.save();
    } else {
      // 创建新设置
      systemSettings = new SystemSettings(settingsData);
      await systemSettings.save();
    }

    return NextResponse.json(
      { message: '系统设置保存成功' },
      { status: 200 }
    );

  } catch (error) {
    console.error('保存系统设置失败:', error);
    return NextResponse.json(
      { error: '保存系统设置失败' },
      { status: 500 }
    );
  }
}