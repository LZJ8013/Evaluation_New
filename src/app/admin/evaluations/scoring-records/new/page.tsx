import { redirect } from 'next/navigation';

// 原“新增评分记录”为演示页面，统一跳转到专项分录入页面
export default function NewScoringRecordPage() {
  redirect('/admin/evaluations/special-scores/new');
}
