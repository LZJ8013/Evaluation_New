import { NextRequest, NextResponse } from 'next/server';
import {
  getScoringStandard,
  listStandardYears,
  listStandardPeriods,
  saveScoringStandard,
  normalizeSemester,
  normalizeVariant,
} from '@/lib/scoring/repository';
import type { ScoringStandard } from '@/lib/scoring/types';
import { resolveBatchForEdit } from '@/lib/evaluation-archiving';

/**
 * GET /api/evaluations/standards
 * - ?year=2025&semester=spring：返回该年度+学期完整标准
 * - ?batchId=...：按批次解析年度+学期后返回标准
 * - 不传参数：返回可用年度与年度+学期规则摘要
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get('year');
    const semesterParam = searchParams.get('semester');
    const batchId = searchParams.get('batchId');

    let year: number | null = null;
    let semester = normalizeSemester(semesterParam);
    let variant = normalizeVariant(searchParams.get('variant'));

    if (yearParam) {
      year = Number(yearParam);
      if (!Number.isFinite(year)) {
        return NextResponse.json({ success: false, error: 'year 参数无效' }, { status: 400 });
      }
    } else if (batchId) {
      const batch = await resolveBatchForEdit(batchId);
      if (!batch) {
        return NextResponse.json({ success: false, error: '评价批次不存在' }, { status: 404 });
      }
      year = batch.year;
      semester = normalizeSemester(batch.semester);
      // 测试批次使用独立的测试规则，与正式批次规则互不影响
      variant = (batch as any).isTest ? 'test' : 'formal';
    }

    if (year !== null) {
      const standard = await getScoringStandard(year, semester, variant);
      return NextResponse.json({ success: true, data: standard });
    }

    const [years, standards] = await Promise.all([listStandardYears(), listStandardPeriods()]);
    return NextResponse.json({ success: true, data: { years, standards } });
  } catch (error) {
    console.error('获取评分标准失败:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '获取评分标准失败' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/evaluations/standards
 * 保存/更新草稿状态的年度+学期评分规则；对应学期批次开始评价锁定后拒绝修改。
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const year = Number(body.year);
    if (!Number.isFinite(year)) {
      return NextResponse.json({ success: false, error: '缺少考核年度 year' }, { status: 400 });
    }
    const semester = normalizeSemester(body.semester);
    const variant = normalizeVariant(body.variant);
    const {
      _id, createdAt, updatedAt, status, lockedAt, lockedByBatchId, lockedByBatchName,
      unlockedAt, unlockedBy, auditLog, inherited,
      ...editable
    } = body as Record<string, any>;
    const standard = { ...editable, year, semester, variant } as ScoringStandard;
    // 已锁定的规则不允许直接保存，必须由最高管理员在规则页解锁后再调整
    await saveScoringStandard(standard);
    const saved = await getScoringStandard(year, semester, variant);
    return NextResponse.json({ success: true, message: '评价规则保存成功', data: saved });
  } catch (error) {
    const message = error instanceof Error ? error.message : '保存评分标准失败';
    const isValidation = /锁定|缺少|无效|必须/.test(message);
    console.error('保存评分标准失败:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: isValidation ? 400 : 500 }
    );
  }
}
