import type { EvaluationBatch } from '@/models/evaluation';

// 批次可录入状态：全站（批次列表、批次详情、录入页）共用同一判断，避免各处口径不一致
export type BatchUiState = 'editable' | 'draft' | 'completed' | 'archived';

type BatchLike = Pick<EvaluationBatch, 'status'> & { archivedAt?: unknown };

export function getBatchUiState(batch?: BatchLike | null): BatchUiState {
  if (!batch) return 'draft';
  if (batch.archivedAt) return 'archived';
  if (batch.status === 'completed') return 'completed';
  if (batch.status === 'active') return 'editable';
  return 'draft';
}

/** 只有进行中且未归档的批次允许录入/导入/算分 */
export function isBatchEditable(batch?: BatchLike | null): boolean {
  return getBatchUiState(batch) === 'editable';
}

export function getBatchUiStateLabel(batch?: BatchLike | null): string {
  switch (getBatchUiState(batch)) {
    case 'editable':
      return '进行中 · 可录入';
    case 'completed':
      return '已完成 · 只读';
    case 'archived':
      return '已归档 · 只读';
    default:
      return '草稿 · 未开始';
  }
}
