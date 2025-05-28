import { NextRequest, NextResponse } from 'next/server';
import {
  getEvaluationEntryById,
  updateEvaluationEntry,
  deleteEvaluationEntry,
  submitEvaluationEntry,
  reviewEvaluationEntry
} from '@/lib/evaluation-entries';
import { UpdateEvaluationEntryInput, ReviewEvaluationEntryInput } from '@/models/evaluation-entry';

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
    
    // 普通更新
    const updateInput: UpdateEvaluationEntryInput = {
      merchantShortName: body.merchantShortName,
      totalRegisteredCapital: body.totalRegisteredCapital,
      projectRegisteredCapital: body.projectRegisteredCapital,
      businessYears: body.businessYears,
      brandName: body.brandName,
      businessType: body.businessType,
      socialInsuranceCount: body.socialInsuranceCount,
      missingDocuments: body.missingDocuments,
      isChainStore: body.isChainStore,
      missingProfessionalStaff: body.missingProfessionalStaff,
      professionalTraining: body.professionalTraining,
      indoorArea: body.indoorArea,
      outdoorArea: body.outdoorArea,
      totalArea: body.totalArea,
      totalInvestment: body.totalInvestment,
      unitAreaInvestment: body.unitAreaInvestment,
      depreciationRate: body.depreciationRate,
      hasHomeService: body.hasHomeService,
      hasLogisticsService: body.hasLogisticsService,
      hasSharedEquipment: body.hasSharedEquipment,
      publicPriceVarieties: body.publicPriceVarieties,
      priceEvaluation: body.priceEvaluation,
      has24HourService: body.has24HourService,
      averageRevenue3Years: body.averageRevenue3Years,
      businessArea: body.businessArea,
      areaEfficiency: body.areaEfficiency,
      publicSatisfactionScore: body.publicSatisfactionScore,
      publicReviewScore: body.publicReviewScore,
      checkScore: body.checkScore,
      departmentEvaluationScore: body.departmentEvaluationScore,
      complaintsCount: body.complaintsCount,
      resolvedCount: body.resolvedCount,
      seriousViolations: body.seriousViolations,
      generalViolations: body.generalViolations,
      foodSafetyScore: body.foodSafetyScore,
      remarks: body.remarks,
      status: body.status,
      lastModifiedBy: body.lastModifiedBy
    };
    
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
    console.error('更新评价录入失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '更新评价录入失败'
      },
      { status: 500 }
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