import { redirect } from 'next/navigation';

// 原公式演示页面已废弃，统一跳转到真实的年度/学期评价规则设置
export default function FormulaPage() {
  redirect('/admin/evaluations/parameters');
}
