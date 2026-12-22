import { NextRequest, NextResponse } from 'next/server'
import { 
  createSpecialScoreEntry, 
  getSpecialScoreEntries,
  getSpecialScoreEntryStats
} from '@/lib/special-score-entries'
import { CreateSpecialScoreEntryInput, SpecialScoreEntryQuery } from '@/models/special-score-entry'
import { assertBatchEditable } from '@/lib/evaluation-archiving'

// GET - 获取专项分数录入列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    const query: SpecialScoreEntryQuery = {
      batchId: searchParams.get('batchId') || undefined,
      year: searchParams.get('year') ? parseInt(searchParams.get('year')!) : undefined,
      semester: searchParams.get('semester') || undefined,
      merchantNumber: searchParams.get('merchantNumber') || undefined,
      merchantName: searchParams.get('merchantName') || undefined,
      status: searchParams.get('status') as any || undefined,
      entryPerson: searchParams.get('entryPerson') || undefined,
      page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : undefined,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined
    }
    
    // 处理日期参数
    if (searchParams.get('evaluationDateFrom')) {
      query.evaluationDateFrom = new Date(searchParams.get('evaluationDateFrom')!)
    }
    if (searchParams.get('evaluationDateTo')) {
      query.evaluationDateTo = new Date(searchParams.get('evaluationDateTo')!)
    }
    
    const result = await getSpecialScoreEntries(query)
    
    return NextResponse.json({
      success: true,
      data: result
    })
  } catch (error) {
    console.error('获取专项分数录入列表失败:', error)
    return NextResponse.json(
      { success: false, error: '获取专项分数录入列表失败' },
      { status: 500 }
    )
  }
}

// POST - 创建专项分数录入
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // 验证必填字段
    const requiredFields = ['batchId', 'merchantNumber', 'merchantName', 'evaluationDate', 'evaluationPeriod', 'entryPerson']
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { success: false, error: `缺少必填字段: ${field}` },
          { status: 400 }
        )
      }
    }
    
    await assertBatchEditable(body.batchId)

    // 转换日期字段
    const input: CreateSpecialScoreEntryInput = {
      ...body,
      evaluationDate: new Date(body.evaluationDate),
      scoreItems: body.scoreItems || []
    }
    
    const entry = await createSpecialScoreEntry(input)
    
    return NextResponse.json({
      success: true,
      data: entry
    })
  } catch (error) {
    console.error('创建专项分数录入失败:', error)
    return NextResponse.json(
      { success: false, error: '创建专项分数录入失败' },
      { status: 500 }
    )
  }
}