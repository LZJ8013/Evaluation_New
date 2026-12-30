import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { connectDB } from '@/lib/db';
import UserModel from '@/models/user';
import {
  lockScoringStandard,
  unlockScoringStandard,
  normalizeSemester,
  normalizeVariant,
} from '@/lib/scoring/repository';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * 校验是否为最高管理员（admin）。
 * 未开启登录验证时视为本机管理员；开启后按登录用户角色判断。
 */
async function resolveAdmin(request: NextRequest): Promise<{ operator: string } | null> {
  if (process.env.ENABLE_LOGIN_AUTH !== 'true') {
    return { operator: '本机管理员' };
  }
  const token = request.cookies.get('authToken')?.value;
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.NEXTAUTH_SECRET || 'merchant-evaluation-jwt-secret') as any;
    await connectDB();
    const user = await UserModel.findById(decoded.sub).select('-passwordHash -salt');
    if (!user || user.role !== 'admin') return null;
    return { operator: user.name || user.username || user.email || '管理员' };
  } catch {
    return null;
  }
}

/**
 * POST /api/evaluations/standards/lock
 * body: { action: 'lock' | 'unlock', year, semester, reason? }
 * - lock：锁定规则（开始评价会自动锁定，此接口用于手动锁定/调整后重新锁定）
 * - unlock：解锁规则，仅最高管理员可用，必须填写原因并记录审计日志
 */
export async function POST(request: NextRequest) {
  const admin = await resolveAdmin(request);
  if (!admin) {
    return NextResponse.json(
      { success: false, error: '仅最高管理员（admin）可以锁定或解锁评价规则' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const year = Number(body.year);
    const semester = normalizeSemester(body.semester);
    const variant = normalizeVariant(body.variant);
    const action = String(body.action || '');

    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return NextResponse.json({ success: false, error: '考核年度无效' }, { status: 400 });
    }

    if (action === 'unlock') {
      const data = await unlockScoringStandard(year, semester, {
        reason: String(body.reason || ''),
        operator: admin.operator,
        variant,
      });
      return NextResponse.json({
        success: true,
        message: '评价规则已解锁，可临时调整；调整完成后建议重新锁定',
        data,
      });
    }

    if (action === 'lock') {
      const data = await lockScoringStandard(year, semester, {
        variant,
        batchName: variant === 'test' ? '管理员手动锁定（测试规则）' : '管理员手动锁定',
        operator: admin.operator,
        reason: String(body.reason || '管理员手动锁定规则'),
      });
      return NextResponse.json({ success: true, message: '评价规则已锁定', data });
    }

    return NextResponse.json(
      { success: false, error: 'action 必须是 lock 或 unlock' },
      { status: 400 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : '规则锁定操作失败';
    const isValidation = /锁定|解锁|未找到|至少|当前未锁定/.test(message);
    console.error('规则锁定/解锁失败:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: isValidation ? 400 : 500 }
    );
  }
}
