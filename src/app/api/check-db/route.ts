import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

export async function GET() {
  const results: { [key: string]: any } = {};

  // Check environment variables
  const requiredEnvVars = ['MONGODB_URI', 'NEXTAUTH_URL', 'NEXTAUTH_SECRET'];
  let allEnvVarsSet = true;
  requiredEnvVars.forEach(variable => {
    if (!process.env[variable]) {
      results[`${variable}_SET`] = false;
      allEnvVarsSet = false;
    } else {
      results[`${variable}_SET`] = true;
    }
  });

  if (!allEnvVarsSet) {
    results.status = 'Environment variables missing';
    return NextResponse.json(results, { status: 400 });
  }

  // Check database connection（复用全局连接池）
  try {
    const { db } = await connectToDatabase();
    await db.command({ ping: 1 });
    results.db_connection = 'successful';
    results.status = 'All checks passed';
    return NextResponse.json(results, { status: 200 });
  } catch (error) {
    console.error('数据库连接检查失败:', error);
    results.db_connection = 'failed';
    results.db_error = '数据库连接失败，请查看服务端日志';
    results.status = 'Database connection failed';
    return NextResponse.json(results, { status: 500 });
  }
}
