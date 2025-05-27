import { NextRequest, NextResponse } from 'next/server';
import {
  createEvaluationEntry,
  getEvaluationEntries,
  getEvaluationEntryStats,
  batchCreateEvaluationEntries
} from '@/lib/evaluation-entries';
import { CreateEvaluationEntryInput, EvaluationEntryQuery } from '@/models/evaluation-entry';

// GET /api/evaluations/entries - 获取评价录入列表或统计信息
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    
    if (action === 'stats') {
      // 获取统计信息
      const stats = await getEvaluationEntryStats();
      return NextResponse.json({
        success: true,
        data: stats
      });
    }
    
    // 获取评价录入列表
    const query: EvaluationEntryQuery = {
      batchId: searchParams.get('batchId') || undefined,
      merchantCode: searchParams.get('merchantCode') || undefined,
      status: searchParams.get('status') as any || undefined,
      entryPerson: searchParams.get('entryPerson') || undefined,
      page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : undefined,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined
    };
    
    // 处理日期范围
    if (searchParams.get('startDate')) {
      query.startDate = new Date(searchParams.get('startDate')!);
    }
    if (searchParams.get('endDate')) {
      query.endDate = new Date(searchParams.get('endDate')!);
    }
    
    const result = await getEvaluationEntries(query);
    
    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('获取评价录入列表失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '获取评价录入列表失败'
      },
      { status: 500 }
    );
  }
}

// POST /api/evaluations/entries - 创建评价录入或批量导入
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;
    
    if (action === 'batch') {
      // 批量导入
      const { entries } = body;
      if (!Array.isArray(entries) || entries.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: '请提供有效的评价录入数据数组'
          },
          { status: 400 }
        );
      }
      
      const result = await batchCreateEvaluationEntries(entries);
      
      return NextResponse.json({
        success: true,
        data: result
      });
    }
    
    // 单个创建
    const input: CreateEvaluationEntryInput = {
      batchId: body.batchId,
      merchantCode: body.merchantCode,
      businessInfo: body.businessInfo,
      staffAndFiles: body.staffAndFiles,
      venueInfo: body.venueInfo,
      equipmentInfo: body.equipmentInfo,
      serviceInfo: body.serviceInfo,
      entryPerson: body.entryPerson,
      notes: body.notes
    };
    
    // 验证必填字段
    if (!input.batchId || !input.merchantCode || !input.entryPerson) {
      return NextResponse.json(
        {
          success: false,
          error: '批次ID、商户编号和录入人员为必填字段'
        },
        { status: 400 }
      );
    }
    
    const entry = await createEvaluationEntry(input);
    
    return NextResponse.json({
      success: true,
      data: entry
    });
  } catch (error) {
    console.error('创建评价录入失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '创建评价录入失败'
      },
      { status: 500 }
    );
  }
}