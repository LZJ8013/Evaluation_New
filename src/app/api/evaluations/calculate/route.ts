import { NextRequest, NextResponse } from 'next/server';
import { FormulaEngine, FormulaContext } from '@/lib/formula-engine';
import { connectToDatabase } from '@/lib/mongodb';
import { FormulaItem } from '@/models/formula';

/**
 * POST /api/evaluations/calculate
 * 计算评价分数
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 新口径：按年度标准计算完整评分（entry + year）
    if (body.entry) {
      const year = Number(body.year);
      if (!Number.isFinite(year)) {
        return NextResponse.json({ error: '缺少考核年度 year' }, { status: 400 });
      }
      const { getScoringStandard } = await import('@/lib/scoring/repository');
      const { calculateMerchantScore } = await import('@/lib/scoring/calculate');
      const standard = await getScoringStandard(year);
      const result = calculateMerchantScore(body.entry, standard, body.specialScore || null);
      return NextResponse.json({ success: true, data: result });
    }

    const { context, formulaCodes } = body as {
      context: FormulaContext;
      formulaCodes?: string[]; // 可选：指定要计算的公式代码
    };

    if (!context) {
      return NextResponse.json(
        { error: '缺少计算上下文' },
        { status: 400 }
      );
    }

    // 连接数据库
    const { db } = await connectToDatabase();
    
    // 获取公式项目
    const query = formulaCodes && formulaCodes.length > 0 
      ? { code: { $in: formulaCodes }, isActive: true }
      : { isActive: true };
    
    const formulaItems = await db
      .collection<FormulaItem>('params_formulaItems')
      .find(query)
      .toArray();

    if (formulaItems.length === 0) {
      return NextResponse.json(
        { error: '未找到有效的公式项目' },
        { status: 404 }
      );
    }

    // 创建公式引擎
    const engine = new FormulaEngine(context);

    // 计算各项分数
    const itemScores: { [key: string]: number } = {};
    const itemDetails: Array<{
      code: string;
      name: string;
      formula: string;
      weight: number;
      score: number;
      weightedScore: number;
    }> = [];

    formulaItems.forEach(item => {
      try {
        const score = engine.calculate(item.formula);
        const weightedScore = score * item.weight;
        
        itemScores[item.code] = score;
        itemDetails.push({
          code: item.code,
          name: item.name,
          formula: item.formula,
          weight: item.weight,
          score: Math.round(score * 100) / 100,
          weightedScore: Math.round(weightedScore * 100) / 100
        });
      } catch (error) {
        console.error(`计算公式 ${item.code} 时出错:`, error);
        itemScores[item.code] = 0;
        itemDetails.push({
          code: item.code,
          name: item.name,
          formula: item.formula,
          weight: item.weight,
          score: 0,
          weightedScore: 0
        });
      }
    });

    // 计算总分
    const totalScore = itemDetails.reduce((sum, item) => sum + item.weightedScore, 0);

    // 获取等级
    const gradeThresholds = await db
      .collection('params_gradeThresholds')
      .find({ isActive: true })
      .sort({ minScore: -1 })
      .toArray();

    let grade = 'F';
    let gradeColor = '#ff4d4f';
    let gradeDescription = '不合格';

    for (const threshold of gradeThresholds) {
      if (totalScore >= threshold.minScore && totalScore <= threshold.maxScore) {
        grade = threshold.grade;
        gradeColor = threshold.color || '#52c41a';
        gradeDescription = threshold.description || '';
        break;
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        totalScore: Math.round(totalScore * 100) / 100,
        grade,
        gradeColor,
        gradeDescription,
        itemScores,
        itemDetails,
        calculationTime: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('计算评价分数时出错:', error);
    return NextResponse.json(
      { error: '计算失败', details: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/evaluations/calculate/validate
 * 验证公式语法
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const formula = searchParams.get('formula');

    if (!formula) {
      return NextResponse.json(
        { error: '缺少公式参数' },
        { status: 400 }
      );
    }

    const { validateFormula } = await import('@/lib/formula-engine');
    const validation = validateFormula(formula);

    return NextResponse.json({
      success: true,
      data: validation
    });

  } catch (error) {
    console.error('验证公式时出错:', error);
    return NextResponse.json(
      { error: '验证失败', details: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}