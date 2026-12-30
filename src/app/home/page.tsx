import { redirect } from 'next/navigation';

// 旧版首页已废弃：统一进入数据大屏首页
export default function HomePage() {
  redirect('/');
}
