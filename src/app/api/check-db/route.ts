import { NextResponse } from 'next/server';
import mongoose from 'mongoose';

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

  // Check database connection
  try {
    if (mongoose.connection.readyState === 0) { // 0 = disconnected
      await mongoose.connect(process.env.MONGODB_URI as string);
    }
    results.db_connection = 'successful';
    results.status = 'All checks passed';
    return NextResponse.json(results, { status: 200 });
  } catch (error: any) {
    results.db_connection = 'failed';
    results.db_error = error.message;
    results.status = 'Database connection failed';
    return NextResponse.json(results, { status: 500 });
  }
}