import { redirect } from 'next/navigation'

// 旧版新建批次入口已废弃，统一跳转到新版页面（包含年度/学期设置）
export default function LegacyNewBatchPage() {
  redirect('/admin/evaluations/new')
}
