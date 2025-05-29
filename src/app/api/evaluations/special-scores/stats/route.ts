import { NextRequest, NextResponse } from 'next/server'
import { getSpecialScoreEntryStats } from '@/lib/special-score-entries'

// GET - 获取专项分数录入统计信息
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const batchId = searchParams.get('batchId') || undefined
    
    const stats = await getSpecialScoreEntryStats(batchId)
    
    return NextResponse.json({
      success: true,
      data: stats
    })
  } catch (error) {
    console.error('获取专项分数录入统计信息失败:', error)
    return NextResponse.json(
      { success: false, error: '获取专项分数录入统计信息失败' },
      { status: 500 }
    )
  }
}