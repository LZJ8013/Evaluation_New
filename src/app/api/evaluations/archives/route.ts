import { NextRequest, NextResponse } from 'next/server';
import { getEvaluationArchives } from '@/lib/evaluation-archiving';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/evaluations/archives
 * 查询批次结束后的统一归档数据：?year=2025&batchId=BATCH_...&merchantNumber=...
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get('year');
    const archives = await getEvaluationArchives({
      year: yearParam ? parseInt(yearParam, 10) : undefined,
      batchId: searchParams.get('batchId') || undefined,
      merchantNumber: searchParams.get('merchantNumber') || undefined,
    });
    return NextResponse.json({ success: true, data: archives });
  } catch (error) {
    console.error('获取评价归档失败:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '获取评价归档失败' },
      { status: 500 }
    );
  }
}
