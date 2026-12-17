import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import jwt from 'jsonwebtoken';
import { connectToDatabase } from '@/lib/mongodb';
import UserModel, { User } from '@/models/user';

// 创建邮件传输器
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: '邮箱地址不能为空' },
        { status: 400 }
      );
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: '邮箱格式不正确' },
        { status: 400 }
      );
    }

    // 检查邮件配置（先于用户查询，避免通过错误差异枚举账号）
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.error('邮件配置缺失: SMTP_USER 或 SMTP_PASS 未设置');
      return NextResponse.json(
        { error: '邮件服务配置错误，请联系管理员' },
        { status: 500 }
      );
    }

    // 验证邮件传输器配置（同样先于用户查询，避免泄露账号是否存在）
    const transporter = createTransporter();
    try {
      await transporter.verify();
    } catch (verifyError) {
      console.error('邮件传输器验证失败:', verifyError);
      return NextResponse.json(
        { error: '邮件服务配置错误，请联系管理员' },
        { status: 500 }
      );
    }

    // 重置令牌密钥只从环境变量读取
    const resetSecret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;
    if (!resetSecret) {
      console.error('缺少环境变量 JWT_SECRET / NEXTAUTH_SECRET');
      return NextResponse.json(
        { error: '服务配置错误，请联系管理员' },
        { status: 500 }
      );
    }

    // 连接数据库
    const { db } = await connectToDatabase();
    const usersCollection = db.collection<User>('users');

    // 查找用户（无论是否存在都返回同样的提示，避免账号枚举）
    const user = await usersCollection.findOne({ email });
    const genericMessage = '如果该邮箱已注册，重置密码邮件已发送';
    if (!user) {
      return NextResponse.json({ message: genericMessage }, { status: 200 });
    }

    // 生成重置密码令牌（有效期1小时）
    const resetToken = jwt.sign(
      { userId: user._id, email: user.email },
      resetSecret,
      { expiresIn: '1h' }
    );

    // 构建重置密码链接
    const resetUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;

    // 配置邮件内容
    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: email,
      subject: '重置密码 - 评价系统',
      html: `
        <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
          <h2 style="color: #333; text-align: center;">重置密码</h2>
          <p>您好，</p>
          <p>您请求重置评价系统的密码。请点击下面的链接重置您的密码：</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
              重置密码
            </a>
          </div>
          <p>或者复制以下链接到浏览器地址栏：</p>
          <p style="word-break: break-all; color: #666;">${resetUrl}</p>
          <p style="color: #666; font-size: 14px;">此链接将在1小时后失效。</p>
          <p style="color: #666; font-size: 14px;">如果您没有请求重置密码，请忽略此邮件。</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px; text-align: center;">此邮件由评价系统自动发送，请勿回复。</p>
        </div>
      `,
    };

    // 发送邮件
    await transporter.sendMail(mailOptions);

    return NextResponse.json(
      { message: genericMessage },
      { status: 200 }
    );
  } catch (error) {
    console.error('发送重置密码邮件失败:', error);
    return NextResponse.json(
      { error: '发送邮件失败，请稍后重试' },
      { status: 500 }
    );
  }
}