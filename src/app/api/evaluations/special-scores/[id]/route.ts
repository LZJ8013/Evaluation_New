import { NextRequest, NextResponse } from 'next/server'
import { 
  getSpecialScoreEntryById, 
  updateSpecialScoreEntry, 
  deleteSpecialScoreEntry 
} from '@/lib/special-score-entries'
import { UpdateSpecialScoreEntryInput } from '@/models/special-score-entry'
import { assertBatchEditable } from '@/lib/evaluation-archiving'

// GET - 根据ID获取专项分数录入
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    const entry = await getSpecialScoreEntryById(id)
    
    if (!entry) {
      return NextResponse.json(
        { success: false, error: '专项分数录入不存在' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      data: entry
    })
  } catch (error) {
    console.error('获取专项分数录入失败:', error)
    return NextResponse.json(
      { success: false, error: '获取专项分数录入失败' },
      { status: 500 }
    )
  }
}

// PUT - 更新专项分数录入
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const existing = await getSpecialScoreEntryById(id)
    if (!existing) {
      return NextResponse.json({ success: false, error: '专项分数录入不存在' }, { status: 404 })
    }
    await assertBatchEditable(existing.batchId)
    
    // 转换日期字段
    const input: UpdateSpecialScoreEntryInput = {
      ...body
    }
    
    if (body.evaluationDate) {
      input.evaluationDate = new Date(body.evaluationDate)
    }
    
    const success = await updateSpecialScoreEntry(id, input)
    
    if (!success) {
      return NextResponse.json(
        { success: false, error: '专项分数录入不存在或更新失败' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: '专项分数录入更新成功'
    })
  } catch (error) {
    console.error('更新专项分数录入失败:', error)
    const message = error instanceof Error ? error.message : '更新专项分数录入失败'
    const isBusinessError = /归档|已结束|不可修改/.test(message)
    return NextResponse.json(
      { success: false, error: isBusinessError ? message : '更新专项分数录入失败' },
      { status: isBusinessError ? 400 : 500 }
    )
  }
}

// DELETE - 删除专项分数录入
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const existing = await getSpecialScoreEntryById(id)
    if (!existing) {
      return NextResponse.json({ success: false, error: '专项分数录入不存在' }, { status: 404 })
    }
    await assertBatchEditable(existing.batchId)
    
    const success = await deleteSpecialScoreEntry(id)
    
    if (!success) {
      return NextResponse.json(
        { success: false, error: '专项分数录入不存在或删除失败' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: '专项分数录入删除成功'
    })
  } catch (error) {
    console.error('删除专项分数录入失败:', error)
    const message = error instanceof Error ? error.message : '删除专项分数录入失败'
    const isBusinessError = /归档|已结束|不可修改/.test(message)
    return NextResponse.json(
      { success: false, error: isBusinessError ? message : '删除专项分数录入失败' },
      { status: isBusinessError ? 400 : 500 }
    )
  }
}