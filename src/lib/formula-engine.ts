/**
 * 公式计算引擎
 * 用于执行评价系统中的各种数学公式
 */

export interface FormulaContext {
  // 企业基本信息
  totalCompanyCapital?: number; // 总公司实缴资金
  storeCapital?: number; // 本店实缴资金
  maxTotalCapital?: number; // 二级分类最高值（总公司）
  maxStoreCapital?: number; // 二级分类最高值（本店）
  currentYear?: number; // 当前年份
  registrationYear?: number; // 注册年份
  enterpriseType?: string; // 企业类型
  
  // 硬件设施
  indoorArea?: number; // 室内面积
  outdoorArea?: number; // 室外面积
  baselineArea?: number; // 基准面积
  totalInvestment?: number; // 装修+设备总投入
  depreciationRate?: number; // 折旧率
  years?: number; // 经营年数
  area?: number; // 面积
  
  // 运营情况
  priceType?: string; // 价格类型（调研报告、对比表、其他）
  weightedAverage?: number; // 加权平均
  chainUnifiedPrice?: boolean; // 连锁统一定价
  unmarkedPriceCount?: number; // 未明码标价次数
  averageRevenue3Years?: number; // 近三年均营业额
  businessArea?: number; // 经营面积
  baselineEfficiency?: number; // 基准坪效
  
  // 满意度评分
  dianpingScore?: number; // 大众点评分数
  qingdianpingScore?: number; // 清点评分数
  secondaryUnitScore?: number; // 二级单位评分
  questionnaireScore?: number; // 问卷评分
  
  // 其他动态变量
  [key: string]: any;
}

/**
 * 企业类型评分函数
 */
export function getEnterpriseTypeScore(enterpriseType: string): number {
  const typeScores: { [key: string]: number } = {
    '国有企业': 4,
    '股份公司': 4,
    '有限责任公司': 3,
    '个人独资': 2,
    '个体户': 1,
    '免证照': 1
  };
  
  return typeScores[enterpriseType] || 1;
}

/**
 * 价格水平评分函数
 */
export function getPriceLevelScore(
  priceType: string,
  weightedAverage: number = 0,
  chainUnifiedPrice: boolean = false,
  unmarkedPriceCount: number = 0
): number {
  let baseScore = 0;
  
  switch (priceType) {
    case '调研报告':
      baseScore = (1 - weightedAverage) * 5;
      break;
    case '对比表':
      // 假设 B/b 的值需要从上下文获取
      baseScore = 6; // 简化处理
      break;
    default:
      baseScore = 5;
      break;
  }
  
  // 加分项：连锁统一定价
  const chainBonus = chainUnifiedPrice ? 2 : 0;
  
  // 减分项：未明码标价
  const unmarkedPenalty = unmarkedPriceCount * 1;
  
  return baseScore + chainBonus - unmarkedPenalty;
}

/**
 * 公式计算引擎类
 */
export class FormulaEngine {
  private context: FormulaContext;
  
  constructor(context: FormulaContext = {}) {
    this.context = context;
  }
  
  /**
   * 更新计算上下文
   */
  updateContext(newContext: Partial<FormulaContext>): void {
    this.context = { ...this.context, ...newContext };
  }
  
  /**
   * 执行公式计算
   */
  calculate(formula: string): number {
    try {
      // 替换公式中的函数调用
      let processedFormula = formula
        .replace(/getEnterpriseTypeScore\(([^)]+)\)/g, (match, param) => {
          const value = this.getContextValue(param.trim());
          return getEnterpriseTypeScore(value).toString();
        })
        .replace(/getPriceLevelScore\(([^)]+)\)/g, (match, params) => {
          const paramList = params.split(',').map((p: string) => p.trim());
          const priceType = this.getContextValue(paramList[0]);
          const weightedAverage = this.getContextValue(paramList[1]) || 0;
          const chainUnifiedPrice = this.getContextValue(paramList[2]) || false;
          const unmarkedPriceCount = this.getContextValue(paramList[3]) || 0;
          return getPriceLevelScore(priceType, weightedAverage, chainUnifiedPrice, unmarkedPriceCount).toString();
        });
      
      // 替换变量
      processedFormula = this.replaceVariables(processedFormula);
      
      // 安全执行公式
      return this.safeEval(processedFormula);
    } catch (error) {
      console.error('公式计算错误:', error, '公式:', formula);
      return 0;
    }
  }
  
  /**
   * 从上下文获取值
   */
  private getContextValue(key: string): any {
    // 移除引号
    const cleanKey = key.replace(/['"`]/g, '');
    return this.context[cleanKey];
  }
  
  /**
   * 替换公式中的变量
   */
  private replaceVariables(formula: string): string {
    let result = formula;
    
    // 替换上下文中的变量
    Object.keys(this.context).forEach(key => {
      const value = this.context[key];
      if (typeof value === 'number') {
        result = result.replace(new RegExp(`\\b${key}\\b`, 'g'), value.toString());
      } else if (typeof value === 'boolean') {
        result = result.replace(new RegExp(`\\b${key}\\b`, 'g'), value.toString());
      } else if (typeof value === 'string') {
        result = result.replace(new RegExp(`\\b${key}\\b`, 'g'), `"${value}"`);
      }
    });
    
    return result;
  }
  
  /**
   * 安全执行数学表达式
   */
  private safeEval(expression: string): number {
    // 只允许数学运算符和函数
    const allowedPattern = /^[0-9+\-*/.()\s,Math.minmaxabsfloorceiltruncroundpowsqrtlogsincostan]+$/;
    
    if (!allowedPattern.test(expression)) {
      throw new Error('不安全的表达式');
    }
    
    // 使用 Function 构造器安全执行
    const func = new Function('Math', `return ${expression}`);
    const result = func(Math);
    
    return typeof result === 'number' ? result : 0;
  }
  
  /**
   * 批量计算多个公式
   */
  calculateMultiple(formulas: { [key: string]: string }): { [key: string]: number } {
    const results: { [key: string]: number } = {};
    
    Object.entries(formulas).forEach(([key, formula]) => {
      results[key] = this.calculate(formula);
    });
    
    return results;
  }
  
  /**
   * 计算综合评分
   */
  calculateTotalScore(formulaItems: Array<{ code: string; formula: string; weight: number }>): number {
    let totalScore = 0;
    
    formulaItems.forEach(item => {
      const itemScore = this.calculate(item.formula);
      totalScore += itemScore * item.weight;
    });
    
    return Math.round(totalScore * 100) / 100; // 保留两位小数
  }
}

/**
 * 创建默认的公式引擎实例
 */
export function createFormulaEngine(context: FormulaContext = {}): FormulaEngine {
  return new FormulaEngine(context);
}

/**
 * 验证公式语法
 */
export function validateFormula(formula: string): { isValid: boolean; error?: string } {
  try {
    const engine = new FormulaEngine({
      // 提供测试数据
      totalCompanyCapital: 1000,
      storeCapital: 500,
      maxTotalCapital: 3000,
      maxStoreCapital: 1000,
      currentYear: 2024,
      registrationYear: 2020,
      enterpriseType: '有限责任公司',
      indoorArea: 100,
      outdoorArea: 50,
      baselineArea: 80,
      totalInvestment: 200000,
      depreciationRate: 0.1,
      years: 3,
      area: 100,
      priceType: '调研报告',
      weightedAverage: 0.1,
      chainUnifiedPrice: true,
      unmarkedPriceCount: 0,
      averageRevenue3Years: 500000,
      businessArea: 100,
      baselineEfficiency: 5000,
      dianpingScore: 4.5,
      qingdianpingScore: 4.2,
      secondaryUnitScore: 4.0,
      questionnaireScore: 4.3
    });
    
    engine.calculate(formula);
    return { isValid: true };
  } catch (error) {
    return { isValid: false, error: error instanceof Error ? error.message : '未知错误' };
  }
}