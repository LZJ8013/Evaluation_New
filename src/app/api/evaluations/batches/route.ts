import { NextRequest, NextResponse } from 'next/server';
import {
  getEvaluationBatches,
  getEvaluationBatchesWithStats,
  getEvaluationBatchByPeriod,
  createEvaluationBatch,
  generateBatchId,
  normalizeBatchSemester,
  batchSemesterLabel
} from '@/lib/evaluations';
import { CreateEvaluationBatchInput } from '@/models/evaluation';
import { copyLatestStandardToPeriod } from '@/lib/scoring/repository';

export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 获取评价批次列表（默认附带统计摘要，可按年度/学期/状态过滤）
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get('year');
    const semesterParam = searchParams.get('semester');
    const statusParam = searchParams.get('status');
    const withStats = searchParams.get('withStats') !== '0';

    let batches: any[] = withStats
      ? await getEvaluationBatchesWithStats()
      : await getEvaluationBatches();

    if (yearParam) {
      const year = Number(yearParam);
      if (Number.isFinite(year)) {
        batches = batches.filter((batch) => batch.year === year);
      }
    }
    if (semesterParam) {
      const semester = normalizeBatchSemester(semesterParam);
      batches = batches.filter((batch) => normalizeBatchSemester(batch.semester) === semester);
    }
    if (statusParam) {
      batches = batches.filter((batch) => batch.status === statusParam);
    }

    return NextResponse.json(batches);
  } catch (error) {
    console.error('获取评价批次失败:', error);
    return NextResponse.json(
      { error: '获取评价批次失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 创建新的评价批次
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      name,
      evaluator,
      description,
      startDate,
      endDate,
      status,
      targetMerchants,
      isTest,
      year: yearParam,
      semester: semesterParam
    } = body;

    // 考核年度
    const now = new Date();
    const year = yearParam ? Number(yearParam) : now.getFullYear();
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return NextResponse.json({ error: '评价年度无效' }, { status: 400 });
    }

    // 学期必须明确为春季或秋季
    const semesterRaw = String(semesterParam ?? '').trim().toLowerCase();
    if (!['spring', 'autumn', 'fall', '春', '秋', '春季', '秋季'].includes(semesterRaw)) {
      return NextResponse.json({ error: '请选择学期（春季或秋季）' }, { status: 400 });
    }
    const semester = normalizeBatchSemester(semesterRaw);

    // 开始日期必填，结束日期可选
    if (!startDate) {
      return NextResponse.json({ error: '缺少必填字段：开始日期' }, { status: 400 });
    }
    const start = new Date(startDate);
    if (Number.isNaN(start.getTime())) {
      return NextResponse.json({ error: '开始日期格式无效' }, { status: 400 });
    }
    let end: Date | undefined;
    if (endDate) {
      end = new Date(endDate);
      if (Number.isNaN(end.getTime())) {
        return NextResponse.json({ error: '结束日期格式无效' }, { status: 400 });
      }
      if (start >= end) {
        return NextResponse.json({ error: '结束日期必须晚于开始日期' }, { status: 400 });
      }
    }

    // 新批次只允许草稿或直接开始评价
    if (status && !['draft', 'active', 'completed'].includes(status)) {
      return NextResponse.json({ error: '状态必须是 draft 或 active' }, { status: 400 });
    }
    if (status === 'completed') {
      return NextResponse.json({ error: '新批次不能直接创建为已完成状态' }, { status: 400 });
    }

    // 同一考核年度 + 学期只允许存在一个正式批次；测试批次可以共存
    if (!isTest) {
      const existingPeriod = await getEvaluationBatchByPeriod(year, semester);
      if (existingPeriod) {
        return NextResponse.json(
          {
            error: `${year} 年${batchSemesterLabel(semester)}学期评价批次已存在（${existingPeriod.name}，批次编号 ${existingPeriod.batchId}）`
          },
          { status: 409 }
        );
      }
    }

    const batchId = generateBatchId(year, semester);
    const batchName = String(name || '').trim() || `${year}年${batchSemesterLabel(semester)}学期`;

    // 新学期默认沿用上一学期规则（复制为草稿，后续可在规则页调整）；测试批次直接复用正式规则，无需复制
    let ruleCopyMessage = '';
    if (!isTest && body.copyPreviousRule !== false) {
      try {
        const copyResult = await copyLatestStandardToPeriod(year, semester);
        if (copyResult.copied) {
          ruleCopyMessage = `，已照抄 ${copyResult.sourceLabel} 规则为本学期草稿`;
        }
      } catch (copyError) {
        console.error('沿用上一学期规则失败（不影响批次创建）:', copyError);
      }
    }

    const createData: CreateEvaluationBatchInput = {
      batchId,
      name: batchName,
      year,
      semester,
      startDate: start,
      ...(end ? { endDate: end } : {}),
      description: description || '',
      evaluator: String(evaluator || '').trim(),
      status: status || 'draft',
      targetMerchants: targetMerchants || [],
      ...(isTest ? { isTest: true } : {})
    };

    const batch = await createEvaluationBatch(createData);
    return NextResponse.json(
      {
        success: true,
        message: isTest
          ? '测试批次创建成功（使用自己的测试规则，不影响正式规则）'
          : status === 'active'
            ? `评价批次创建成功，已开始评价并锁定该学期规则${ruleCopyMessage}`
            : `评价批次创建成功${ruleCopyMessage}`,
        batch,
        ruleCopied: ruleCopyMessage ? true : false
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('创建评价批次失败:', error);
    if ((error as any)?.code === 11000) {
      return NextResponse.json(
        { error: '该考核年度 + 学期的评价批次已存在，请勿重复创建' },
        { status: 409 }
      );
    }
    const message = error instanceof Error ? error.message : '未知错误';
    const isBusinessError = /已存在|未配置|已锁定|已结束/.test(message);
    return NextResponse.json(
      { error: isBusinessError ? message : '创建评价批次失败: ' + message },
      { status: isBusinessError ? 400 : 500 }
    );
  }
}
