import { NextRequest, NextResponse } from 'next/server';
import {
  getEvaluationEntryById,
  updateEvaluationEntry,
  deleteEvaluationEntry,
  submitEvaluationEntry,
  reviewEvaluationEntry
} from '@/lib/evaluation-entries';
import { UpdateEvaluationEntryInput, ReviewEvaluationEntryInput } from '@/models/evaluation-entry';
import { assertBatchEditable } from '@/lib/evaluation-archiving';

// GET /api/evaluations/entries/[id] - 获取单个评价录入
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const entry = await getEvaluationEntryById(id);
    
    if (!entry) {
      return NextResponse.json(
        {
          success: false,
          error: '评价录入不存在'
        },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: entry
    });
  } catch (error) {
    console.error('获取评价录入失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '获取评价录入失败'
      },
      { status: 500 }
    );
  }
}

// PUT /api/evaluations/entries/[id] - 更新评价录入
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { action } = body;

    const existingEntry = await getEvaluationEntryById(id);
    if (!existingEntry) {
      return NextResponse.json({ success: false, error: '评价录入不存在' }, { status: 404 });
    }
    await assertBatchEditable(existingEntry.batchId);
    
    if (action === 'submit') {
      // 提交评价录入
      const entry = await submitEvaluationEntry(id);
      
      if (!entry) {
        return NextResponse.json(
          {
            success: false,
            error: '评价录入不存在或状态不允许提交'
          },
          { status: 404 }
        );
      }
      
      return NextResponse.json({
        success: true,
        data: entry
      });
    }
    
    if (action === 'review') {
      // 审核评价录入
      const reviewInput: ReviewEvaluationEntryInput = {
        reviewer: body.reviewer,
        reviewNotes: body.reviewNotes,
        reviewResult: body.reviewResult
      };
      
      if (!reviewInput.reviewer || !reviewInput.reviewNotes || !reviewInput.reviewResult) {
        return NextResponse.json(
          {
            success: false,
            error: '审核人、审核备注和审核结果为必填字段'
          },
          { status: 400 }
        );
      }
      
      const entry = await reviewEvaluationEntry(id, reviewInput);
      
      if (!entry) {
        return NextResponse.json(
          {
            success: false,
            error: '评价录入不存在'
          },
          { status: 404 }
        );
      }
      
      return NextResponse.json({
        success: true,
        data: entry
      });
    }
    
    // 普通更新（只写入请求中实际提供的字段）
    const allowedFields: Array<keyof UpdateEvaluationEntryInput> = [
      'merchantShortName', 'totalRegisteredCapital', 'projectRegisteredCapital',
      'campusBusinessStartDate', 'businessType', 'socialInsuranceCount',
      'missingDocuments', 'isChainStore', 'missingProfessionalStaff',
      'indoorArea', 'outdoorArea', 'totalArea', 'decorationCost', 'equipmentCost',
      'totalInvestment', 'unitAreaInvestment', 'renovationDate', 'depreciationRate',
      'hasHomeService', 'hasLogisticsService', 'hasSharedEquipment',
      'publicPriceVarieties', 'priceEvaluation', 'priceEvaluationMethod',
      'priceWeightedAverage', 'priceComparisonRatio', 'noPriceTagCount',
      'has24HourService', 'averageRevenue3Years', 'businessArea', 'areaEfficiency',
      'publicSatisfactionScore', 'publicReviewScore', 'checkScore',
      'departmentEvaluationScore', 'complaintsCount', 'resolvedCount',
      'seriousViolations', 'generalViolations', 'foodSafetyScore',
      'hasUnlicensedOperation', 'hasRepeatedViolations', 'hasRefusedInspection',
      'hasFoodSafetyIncident', 'remarks', 'status', 'lastModifiedBy',
      'secondaryCategory', 'businessYears', 'brandName', 'brandScore',
      'brandRatingScore', 'adminPenaltyCount', 'businessOrderScore', 'responsibleAccident',
      'foodInvolvement', 'totalPaidInCapital', 'paidInCapital',
      'baselineCapitalTotal', 'baselineCapitalProject', 'baselineArea',
      'baselineCategoryVariety', 'baselineEfficiency', 'baselineSocial',
      'baselineSocialMax', 'baselinePriceMin',
      'professionalTraining', 'categoryVarietyCount', 'timelinessCount',
      'fireSafetySeriousCount', 'fireSafetyGeneralCount',
      'businessOrderSeriousCount', 'businessOrderGeneralCount',
      'totalScore', 'grade', 'scoreCalculationDetails', 'completedAt'
    ];
    const updateInput: UpdateEvaluationEntryInput = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        (updateInput as any)[field] = body[field];
      }
    }
    
    const entry = await updateEvaluationEntry(id, updateInput);
    
    if (!entry) {
      return NextResponse.json(
        {
          success: false,
          error: '评价录入不存在'
        },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: entry
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '更新评价录入失败';
    console.error('更新评价录入失败:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: /归档/.test(message) ? 400 : 500 }
    );
  }
}

// DELETE /api/evaluations/entries/[id] - 删除评价录入
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existingEntry = await getEvaluationEntryById(id);
    if (!existingEntry) {
      return NextResponse.json(
        { success: false, error: '评价录入不存在' },
        { status: 404 }
      );
    }
    await assertBatchEditable(existingEntry.batchId);
    
    const success = await deleteEvaluationEntry(id);
    
    if (!success) {
      return NextResponse.json(
        {
          success: false,
          error: '评价录入不存在'
        },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: '评价录入删除成功'
    });
  } catch (error) {
    console.error('删除评价录入失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '删除评价录入失败'
      },
      { status: 500 }
    );
  }
}