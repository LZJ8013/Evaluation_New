// 公式字段名称到中文说明的映射
export const formulaFieldDescriptions: Record<string, string> = {
  // 企业实力相关字段
  'CAPITAL_SITUATION': '资本情况 - 包括注册资金、实缴资金等企业资本状况评估',
  'BASIC_SITUATION': '基础情况 - 企业基本信息，包括经营年限、企业类型等',
  'MANAGEMENT_STANDARD': '管理规范 - 企业管理制度和规范化程度评估',
  
  // 硬件设施相关字段
  'BUSINESS_AREA': '经营面积 - 室内外经营场所面积计算',
  'FACILITY_INVESTMENT': '设施投入 - 装修和设备投入情况评估',
  
  // 运营情况相关字段
  'SERVICE_QUALITY': '服务质量 - 基础服务质量评价，包括服务态度、效率等',
  'PRICE_LEVEL': '价格水平 - 商品价格合理性和竞争力评估',
  'BUSINESS_EFFICIENCY': '经营效率 - 坪效等经营效率指标',
  'SATISFACTION': '满意度 - 顾客满意度评价，包括大众点评、问卷调查等',
  'ENVIRONMENT_HYGIENE': '环境卫生 - 经营场所环境卫生状况评估',
  'BUSINESS_COMPLIANCE': '经营合规 - 证照齐全性和合规经营情况',
  
  // 具体评分字段
  'service_score': '服务评分 - 服务质量的具体评分',
  'environment_score': '环境评分 - 环境卫生的具体评分',
  'efficiency_score': '效率评分 - 服务效率的具体评分',
  'cleanliness_score': '清洁评分 - 清洁卫生状况评分',
  'facility_score': '设施评分 - 硬件设施状况评分',
  'license_score': '证照评分 - 证照齐全性评分',
  'regulation_score': '合规评分 - 规章制度遵守情况评分',
  
  // 计算相关字段
  'a_Z': '总公司实缴资金 - 总公司的实际缴纳资金',
  'a_D': '本店实缴资金 - 本店铺的实际缴纳资金',
  'A_Z': '总公司资金基准 - 总公司资金评估基准值',
  'A_D': '本店资金基准 - 本店资金评估基准值',
  'Now': '当前年份 - 用于计算经营年限',
  'a_室内': '室内面积 - 室内经营面积',
  'b_室外': '室外面积 - 室外经营面积（按0.5系数计算）',
  'C_基准': '面积基准 - 面积评估的基准值',
  'a_加权': '价格加权 - 价格水平的加权计算值',
  'X_基准': '坪效基准 - 坪效评估的基准值'
};

// 获取字段描述的函数
export function getFieldDescription(fieldName: string): string {
  return formulaFieldDescriptions[fieldName] || `${fieldName} - 暂无描述`;
}

// 检查是否为已知字段的函数
export function isKnownField(fieldName: string): boolean {
  return fieldName in formulaFieldDescriptions;
}