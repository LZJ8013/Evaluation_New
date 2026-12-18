import { NextRequest, NextResponse } from 'next/server';
import { getScoringStandard, listStandardYears, saveScoringStandard } from '@/lib/scoring/repository';
import type { ScoringStandard } from '@/lib/scoring/types';
import { resolveEvaluationYear } from '@/lib/evaluation-year';

/**
 * GET /api/evaluations/standards
 * 查询年度评分标准（算法文件）
 * - ?year=2025：返回该年度完整标准
 * - ?batchId=...：按批次解析年度后返回标准
 * - 不传参数：返回可用年度列表及摘要
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get('year');
    const batchId = searchParams.get('batchId');

    let year: number | null = null;
    if (yearParam) {
      year = Number(yearParam);
      if (!Number.isFinite(year)) {
        return NextResponse.json({ success: false, error: 'year 参数无效' }, { status: 400 });
      }
    } else if (batchId) {
      year = await resolveEvaluationYear(batchId);
      if (!year) {
        return NextResponse.json({ success: false, error: '无法从批次解析考核年度' }, { status: 404 });
      }
    }

    if (year !== null) {
      const standard = await getScoringStandard(year);
      return NextResponse.json({ success: true, data: standard });
    }

    const years = await listStandardYears();
    const standards = await Promise.all(
      years.map(async y => {
        const standard = await getScoringStandard(y);
        return {
          year: standard.year,
          version: standard.version,
          name: standard.name,
          effectiveFrom: standard.effectiveFrom,
        };
      })
    );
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
 * 保存/更新草稿状态的年度评分规则；该年度已随批次开始评价锁定后拒绝修改。
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const year = Number(body.year);
    if (!Number.isFinite(year)) {
      return NextResponse.json({ success: false, error: '缺少考核年度 year' }, { status: 400 });
    }
    const {
      _id, createdAt, updatedAt, status, lockedAt, lockedByBatchId, lockedByBatchName,
      ...editable
    } = body as Record<string, any>;
    const standard = { ...editable, year } as ScoringStandard;
    await saveScoringStandard(standard);
    const saved = await getScoringStandard(year);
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
