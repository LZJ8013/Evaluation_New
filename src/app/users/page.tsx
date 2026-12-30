import { redirect } from 'next/navigation';

// 旧版独立用户管理页已废弃：统一使用后台「系统管理 → 用户管理」（/admin/users）
export default function LegacyUsersPage() {
  redirect('/admin/users');
}
