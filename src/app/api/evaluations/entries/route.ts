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
    const batchAliases = (searchParams.get('batchAliases') || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const query: EvaluationEntryQuery = {
      batchId: searchParams.get('batchId') || undefined,
      batchIds: batchAliases.length > 0 ? batchAliases : undefined,
      year: searchParams.get('year') ? parseInt(searchParams.get('year')!) : undefined,
      semester: (searchParams.get('semester') as 'spring' | 'autumn' | null) || undefined,
      merchantNumber: searchParams.get('merchantNumber') || undefined,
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
      merchantNumber: body.merchantNumber,
      merchantShortName: body.merchantShortName,
      totalRegisteredCapital: body.totalRegisteredCapital,
      projectRegisteredCapital: body.projectRegisteredCapital,
      totalPaidInCapital: body.totalPaidInCapital,
      paidInCapital: body.paidInCapital,
      brandRatingScore: body.brandRatingScore,
      adminPenaltyCount: body.adminPenaltyCount,
      businessOrderScore: body.businessOrderScore,
      responsibleAccident: body.responsibleAccident,
      foodInvolvement: body.foodInvolvement,
      baselineCapitalTotal: body.baselineCapitalTotal,
      baselineCapitalProject: body.baselineCapitalProject,
      baselineArea: body.baselineArea,
      baselineCategoryVariety: body.baselineCategoryVariety,
      baselineEfficiency: body.baselineEfficiency,
      baselineSocial: body.baselineSocial,
      baselineSocialMax: body.baselineSocialMax,
      baselinePriceMin: body.baselinePriceMin,
      campusBusinessStartDate: body.campusBusinessStartDate,
      businessType: body.businessType,
      socialInsuranceCount: body.socialInsuranceCount,
      missingDocuments: body.missingDocuments,
      isChainStore: body.isChainStore,
      missingProfessionalStaff: body.missingProfessionalStaff,
      indoorArea: body.indoorArea,
      outdoorArea: body.outdoorArea,
      totalArea: body.totalArea,
      decorationCost: body.decorationCost,
      equipmentCost: body.equipmentCost,
      totalInvestment: body.totalInvestment,
      unitAreaInvestment: body.unitAreaInvestment,
      renovationDate: body.renovationDate,
      depreciationRate: body.depreciationRate,
      hasHomeService: body.hasHomeService,
      hasLogisticsService: body.hasLogisticsService,
      hasSharedEquipment: body.hasSharedEquipment,
      publicPriceVarieties: body.publicPriceVarieties,
      priceEvaluation: body.priceEvaluation,
      priceEvaluationMethod: body.priceEvaluationMethod,
      priceWeightedAverage: body.priceWeightedAverage,
      priceComparisonRatio: body.priceComparisonRatio,
      noPriceTagCount: body.noPriceTagCount,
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
      hasUnlicensedOperation: body.hasUnlicensedOperation || false,
      hasRepeatedViolations: body.hasRepeatedViolations || false,
      hasRefusedInspection: body.hasRefusedInspection || false,
      hasFoodSafetyIncident: body.hasFoodSafetyIncident || false,
      remarks: body.remarks,
      entryPerson: body.entryPerson,
      secondaryCategory: body.secondaryCategory,
      businessYears: body.businessYears,
      brandName: body.brandName,
      brandScore: body.brandScore,
      professionalTraining: body.professionalTraining,
      categoryVarietyCount: body.categoryVarietyCount,
      timelinessCount: body.timelinessCount,
      fireSafetySeriousCount: body.fireSafetySeriousCount,
      fireSafetyGeneralCount: body.fireSafetyGeneralCount,
      businessOrderSeriousCount: body.businessOrderSeriousCount,
      businessOrderGeneralCount: body.businessOrderGeneralCount
    };
    
    // 验证必填字段
    if (!input.batchId || !input.merchantNumber || !input.entryPerson) {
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