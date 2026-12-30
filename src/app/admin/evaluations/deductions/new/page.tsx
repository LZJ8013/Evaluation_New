import { redirect } from 'next/navigation';

// 旧版“新增扣分项”页面已废弃：加减分条款统一在「评价规则设置 → 加减分与降级条款」中维护
export default function NewDeductionPage() {
  redirect('/admin/evaluations/parameters');
}
