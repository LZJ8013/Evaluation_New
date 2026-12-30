import { NextRequest, NextResponse } from 'next/server';
import {
  getEvaluationBatchById,
  getEvaluationBatchStats,
  updateEvaluationBatch,
  deleteEvaluationBatch,
  activateNextDraftBatch,
  normalizeBatchSemester
} from '@/lib/evaluations';
import { UpdateEvaluationBatchInput } from '@/models/evaluation';
import { lockScoringStandard } from '@/lib/scoring/repository';
import { archiveEvaluationBatch } from '@/lib/evaluation-archiving';
import { connectToDatabase } from '@/lib/mongodb';

export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 获取单个评价批次（附带统计摘要）
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const batch = await getEvaluationBatchById(id);
    
    if (!batch) {
      return NextResponse.json(
        { error: '评价批次不存在' },
        { status: 404 }
      );
    }

    const stats = await getEvaluationBatchStats(batch);
    
    return NextResponse.json({ success: true, data: batch, stats });
  } catch (error) {
    console.error('获取评价批次失败:', error);
    return NextResponse.json(
      { error: '获取评价批次失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 更新评价批次
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await request.json();
    const { name, evaluator, status, startDate, endDate, description, year, semester, batchId } = body;

    const existing = await getEvaluationBatchById(id);
    if (!existing) {
      return NextResponse.json({ error: '评价批次不存在' }, { status: 404 });
    }
    if (existing.status === 'completed' || existing.archivedAt) {
      return NextResponse.json(
        { error: '该批次已结束归档，不可再修改' },
        { status: 400 }
      );
    }

    // 批次所属考核周期与编号不可修改，避免与规则、名册、历史数据错位
    if (year !== undefined && Number(year) !== existing.year) {
      return NextResponse.json(
        { error: '批次所属年度不可修改；如需调整请新建对应学期批次' },
        { status: 400 }
      );
    }
    if (semester !== undefined && normalizeBatchSemester(semester) !== normalizeBatchSemester(existing.semester)) {
      return NextResponse.json(
        { error: '批次所属学期不可修改；如需调整请新建对应学期批次' },
        { status: 400 }
      );
    }
    if (batchId !== undefined && String(batchId) !== existing.batchId) {
      return NextResponse.json({ error: '批次编号不可修改' }, { status: 400 });
    }

    const updateData: UpdateEvaluationBatchInput = {};
    let archiveCount: number | undefined;

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed) {
        return NextResponse.json({ error: '批次名称不能为空' }, { status: 400 });
      }
      updateData.name = trimmed;
    }
    if (evaluator !== undefined) {
      updateData.evaluator = String(evaluator || '').trim();
    }
    if (description !== undefined) {
      updateData.description = String(description || '');
    }

    if (startDate !== undefined) {
      const start = startDate ? new Date(startDate) : null;
      if (!start || Number.isNaN(start.getTime())) {
        return NextResponse.json({ error: '开始日期格式无效' }, { status: 400 });
      }
      updateData.startDate = start;
    }

    let nextStart = updateData.startDate ?? existing.startDate;
    let nextEnd = existing.endDate;
    if (endDate !== undefined) {
      if (endDate === null || endDate === '') {
        updateData.endDate = null;
        nextEnd = undefined;
      } else {
        const end = new Date(endDate);
        if (Number.isNaN(end.getTime())) {
          return NextResponse.json({ error: '结束日期格式无效' }, { status: 400 });
        }
        updateData.endDate = end;
        nextEnd = end;
      }
    }
    if (nextStart && nextEnd && new Date(nextStart) >= new Date(nextEnd)) {
      return NextResponse.json({ error: '结束日期必须晚于开始日期' }, { status: 400 });
    }

    if (status !== undefined) {
      if (!['active', 'completed', 'draft'].includes(status)) {
        return NextResponse.json(
          { error: '状态必须是 active、completed 或 draft' },
          { status: 400 }
        );
      }

      if (status !== existing.status) {
        if (status === 'draft') {
          return NextResponse.json(
            { error: '批次创建后不能退回草稿状态；如需重新规划请删除未产生数据的草稿批次后重建' },
            { status: 400 }
          );
        }

        if (status === 'active') {
          // 同一时间只允许一个进行中的正式批次
          if (!existing.isTest) {
            const { db } = await connectToDatabase();
            const otherActive = await db.collection('evaluation_batches').findOne({
              _id: { $ne: existing._id },
              status: 'active',
              isTest: { $ne: true },
            } as any);
            if (otherActive) {
              return NextResponse.json(
                {
                  error: `当前已有进行中的批次「${otherActive.name}」，请先结束该批次后再开始本批次`,
                },
                { status: 400 }
              );
            }
          }
          // 开始评价：锁定该年度+学期评价规则；测试批次锁定自己的测试规则，不影响正式规则
          const updatedName = updateData.name || existing.name;
          await lockScoringStandard(existing.year, normalizeBatchSemester(existing.semester), {
            batchId: existing.batchId,
            batchName: updatedName,
            variant: existing.isTest ? 'test' : 'formal',
            operator: `批次「${updatedName}」开始评价`,
            reason: '批次开始评价自动锁定',
          });
        }

        if (status === 'completed') {
          if (existing.status === 'draft') {
            return NextResponse.json(
              { error: '批次尚未开始评价（当前为草稿），请先开始评价并锁定该学期规则后再结束归档' },
              { status: 400 }
            );
          }
          // 结束评价：先锁定该学期规则（若尚未锁定），再统一归档
          try {
            await lockScoringStandard(existing.year, normalizeBatchSemester(existing.semester), {
              batchId: existing.batchId,
              batchName: updateData.name || existing.name,
              variant: existing.isTest ? 'test' : 'formal',
              operator: '批次结束归档',
              reason: '批次结束归档自动锁定规则',
            });
          } catch (lockError) {
            console.error('批次结束时锁定规则失败（继续归档）:', lockError);
          }
          // 结束评价：统一归档商户快照、评价数据、评分结果与学期标准快照
          const archiveResult = await archiveEvaluationBatch({
            ...existing,
            ...(updateData.name ? { name: updateData.name } : {}),
          });
          archiveCount = archiveResult.archivedCount;
        }
        updateData.status = status;
      }
    }

    await updateEvaluationBatch(id, updateData);
    const updated = await getEvaluationBatchById(id);

    // 结束并归档后，自动开始按时间顺序紧邻的下一个草稿批次（正式批次）
    let nextMessage = '';
    if (status === 'completed') {
      const next = await activateNextDraftBatch(existing);
      if (next.activated) {
        nextMessage = `，已自动开始下一个批次「${next.activated}」`;
      } else if (next.error) {
        nextMessage = `；下一个批次未能自动开始：${next.error}`;
      } else {
        nextMessage = '；当前没有待开始的批次，请新建下学期评价批次';
      }
    }

    return NextResponse.json({
      success: true,
      message: archiveCount !== undefined
        ? `更新成功，已结束评价并归档 ${archiveCount} 家商户${nextMessage}`
        : status === 'active'
          ? existing.isTest
            ? '测试批次已开始，并锁定测试批次专用规则（不影响正式规则）'
            : `已开始评价，并锁定 ${existing.year} 年${normalizeBatchSemester(existing.semester) === 'autumn' ? '秋季' : '春季'}学期正式评价规则`
          : '更新成功',
      archiveCount,
      data: updated,
    });
  } catch (error) {
    console.error('更新评价批次失败:', error);
    const message = error instanceof Error ? error.message : '未知错误';
    const isBusinessError = /已存在|未配置|已锁定|已结束|归档|不可修改|不能退回|尚未开始/.test(message);
    return NextResponse.json(
      { error: isBusinessError ? message : '更新评价批次失败: ' + message },
      { status: isBusinessError ? 400 : 500 }
    );
  }
}

// 删除评价批次
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await deleteEvaluationBatch(id);
    return NextResponse.json({ success: true, message: '删除成功' });
  } catch (error) {
    console.error('删除评价批次失败:', error);
    const message = error instanceof Error ? error.message : '未知错误';
    const isBusinessError = /不存在|不可删除|无法删除|归档|评价数据/.test(message);
    return NextResponse.json(
      { error: isBusinessError ? message : '删除评价批次失败: ' + message },
      { status: isBusinessError ? 400 : 500 }
    );
  }
}
