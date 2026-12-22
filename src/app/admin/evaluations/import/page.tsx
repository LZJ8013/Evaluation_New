import { redirect } from 'next/navigation';

// 评价数据导入通过后台脚本完成，原演示页面统一跳转到批次管理
export default function ImportPage() {
  redirect('/admin/evaluations');
}
