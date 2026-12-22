import { redirect } from 'next/navigation';

// 原“评分记录管理”为演示页面，统一跳转到真实专项分记录页面
export default function ScoringRecordsPage() {
  redirect('/admin/evaluations/special-scores');
}
