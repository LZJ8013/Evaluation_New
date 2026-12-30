import { NextRequest, NextResponse } from 'next/server';
import { getEvaluationBatchById } from '@/lib/evaluations';
import { getEvaluationEntriesCollection } from '@/lib/evaluation-entries';
import { assertBatchEditable } from '@/lib/evaluation-archiving';
import { calculateAndSaveEntryScore } from '@/lib/scoring/save-entry-score';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_ERROR_DETAILS = 20;

/**
 * POST /api/evaluations/scores/batch
 * 对一个批次下全部已录入商户批量算分并落库
 * body: { batchId }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const batchId = String(body.batchId || '');
    if (!batchId) {
      return NextResponse.json({ success: false, error: '缺少批次参数 batchId' }, { status: 400 });
    }

    const batch = await getEvaluationBatchById(batchId);
    if (!batch) {
      return NextResponse.json({ success: false, error: '评价批次不存在' }, { status: 404 });
    }
    // 已结束归档的批次不允许再算分
    await assertBatchEditable(String(batch._id), batch.batchId);

    const aliases = [String(batch._id), batch.batchId].filter(Boolean) as string[];
    const entriesCol = await getEvaluationEntriesCollection();
    const entries = await entriesCol
      .find({ batchId: { $in: aliases } })
      .sort({ merchantNumber: 1 })
      .toArray();

    if (entries.length === 0) {
      return NextResponse.json({
        success: true,
        data: { total: 0, saved: 0, failed: 0, errors: [] as string[] },
      });
    }

    const errors: string[] = [];
    let saved = 0;
    let failed = 0;

    for (const entry of entries) {
      try {
        await calculateAndSaveEntryScore({
          entry,
          batchId: String(batch._id),
          year: batch.year,
          semester: batch.semester === 'autumn' ? 'autumn' : 'spring',
          // 测试批次的分值按批次单独存放，避免覆盖正式批次
          isolateByBatch: !!batch.isTest,
        });
        saved += 1;
      } catch (error) {
        failed += 1;
        if (errors.length < MAX_ERROR_DETAILS) {
          errors.push(
            `${entry.merchantNumber}：${error instanceof Error ? error.message : '算分失败'}`
          );
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: { total: entries.length, saved, failed, errors },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '批量算分失败';
    console.error('批量算分失败:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: /归档/.test(message) ? 400 : 500 }
    );
  }
}
