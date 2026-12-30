import { redirect } from 'next/navigation';

// 旧的“加减分项管理”入口已废弃：加减分条款统一在「评价规则设置」中维护
export default function DeductionsPage() {
  redirect('/admin/evaluations/parameters');
}
