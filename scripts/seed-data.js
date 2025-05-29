const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

// 数据库连接配置
const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.MONGODB_DB || 'campus_evaluation';

if (!MONGODB_URI) {
  console.error('请在.env.local文件中设置MONGODB_URI');
  process.exit(1);
}

// 模拟数据
const formulaItems = [
  // 企业实力（22%）
  {
    code: 'ENTERPRISE_STRENGTH',
    name: '企业实力',
    category: 'CORE',
    weight: 0.22,
    description: '企业实力综合评估，包括资本情况、基础情况、管理规范',
    formula: 'CAPITAL_SITUATION * 0.08 + BASIC_SITUATION * 0.09 + MANAGEMENT_STANDARD * 0.05',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    code: 'REGISTERED_CAPITAL',
    name: '注册资金',
    category: 'CORE',
    weight: 0.05,
    description: '注册资金评估（5分）',
    formula: '(totalCompanyCapital / maxTotalCapital) * 2 + (storeCapital / maxStoreCapital) * 3',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    code: 'BUSINESS_YEARS',
    name: '经营年限',
    category: 'CORE',
    weight: 0.03,
    description: '经营年限评估（3分）',
    formula: 'Math.min((currentYear - registrationYear) / 6 * 3, 3)',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    code: 'ENTERPRISE_TYPE',
    name: '企业类型',
    category: 'CORE',
    weight: 0.04,
    description: '企业类型评估（4分）',
    formula: 'getEnterpriseTypeScore(enterpriseType)', // 国有企业/股份公司:4, 有限责任公司:3, 个人独资:2, 个体户/免证照:1
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  // 硬件设施（10%）
  {
    code: 'HARDWARE_FACILITIES',
    name: '硬件设施',
    category: 'CORE',
    weight: 0.10,
    description: '硬件设施综合评估',
    formula: 'BUSINESS_AREA + DECORATION_EQUIPMENT',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    code: 'BUSINESS_AREA',
    name: '经营面积',
    category: 'CORE',
    weight: 0.02,
    description: '经营面积评估（2分）',
    formula: '((indoorArea + 0.5 * outdoorArea) / baselineArea) * 2',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    code: 'DECORATION_EQUIPMENT',
    name: '装修设备',
    category: 'CORE',
    weight: 0.08,
    description: '装修设备投入评估',
    formula: '(totalInvestment * (1 - depreciationRate * years)) / area',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  // 运营情况（68%）
  {
    code: 'OPERATION_STATUS',
    name: '运营情况',
    category: 'CORE',
    weight: 0.68,
    description: '运营情况综合评估',
    formula: 'PRICE_LEVEL + EFFICIENCY + SATISFACTION',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    code: 'PRICE_LEVEL',
    name: '价格水平',
    category: 'CORE',
    weight: 0.20,
    description: '价格水平评估',
    formula: 'getPriceLevelScore(priceType, weightedAverage, chainUnifiedPrice, unmarkedPriceCount)',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    code: 'EFFICIENCY',
    name: '坪效',
    category: 'CORE',
    weight: 0.08,
    description: '坪效评估（8分）',
    formula: '(averageRevenue3Years / businessArea) / baselineEfficiency * 8',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    code: 'SATISFACTION',
    name: '满意度',
    category: 'CORE',
    weight: 0.20,
    description: '满意度评估（20分）',
    formula: '(4 * dianpingScore + 4 * qingdianpingScore + 2 * secondaryUnitScore + 2 * questionnaireScore) / 4',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

const gradeThresholds = [
  {
    grade: 'A+',
    minScore: 95,
    maxScore: 100,
    description: '优秀',
    color: '#52c41a',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    grade: 'A',
    minScore: 90,
    maxScore: 94,
    description: '良好',
    color: '#1890ff',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    grade: 'B',
    minScore: 80,
    maxScore: 89,
    description: '一般',
    color: '#faad14',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    grade: 'C',
    minScore: 70,
    maxScore: 79,
    description: '较差',
    color: '#fa8c16',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    grade: 'D',
    minScore: 0,
    maxScore: 69,
    description: '不合格',
    color: '#f5222d',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

const deductionRules = [
  {
    name: '无证经营',
    points: -30,
    description: '无证经营扣30分',
    recoveryCondition: '证照齐全',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '证照不全',
    points: -15,
    description: '证照不全扣15分',
    recoveryCondition: '证照齐全',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '超范围经营',
    points: -15,
    description: '超范围经营扣15分',
    recoveryCondition: '整改后免除',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '价格违法',
    points: -10,
    description: '价格违法扣10分',
    recoveryCondition: '整改后免除',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '质量问题',
    points: -10,
    description: '质量问题扣10分',
    recoveryCondition: '整改后免除',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '服务问题',
    points: -5,
    description: '服务问题扣5分',
    recoveryCondition: '整改后免除',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '环境问题',
    points: -5,
    description: '环境问题扣5分',
    recoveryCondition: '整改后免除',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '安全问题',
    points: -10,
    description: '安全问题扣10分',
    recoveryCondition: '整改后免除',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '重复问题',
    points: -15,
    description: '重复问题扣15分',
    recoveryCondition: '整改后次年免除',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '抗拒检查',
    points: -30,
    description: '抗拒检查扣30分',
    recoveryCondition: '整改半年后免除',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '食品安全事故',
    points: -30,
    description: '食品安全事故扣30分',
    recoveryCondition: '恢复营业满一年免除',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

async function seedData() {
  const client = new MongoClient(MONGODB_URI);
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db(DB_NAME);
    
    // 清空现有数据
    console.log('Clearing existing data...');
  await db.collection('params_formulaItems').deleteMany({});
  await db.collection('params_gradeThresholds').deleteMany({});
  await db.collection('params_deductionRules').deleteMany({});

  // 插入公式项目
  console.log('Inserting formula items...');
  const formulaResult = await db.collection('params_formulaItems').insertMany(formulaItems);
  console.log(`Inserted ${formulaResult.insertedCount} formula items`);

  // 插入等级阈值
  console.log('Inserting grade thresholds...');
  const gradeResult = await db.collection('params_gradeThresholds').insertMany(gradeThresholds);
  console.log(`Inserted ${gradeResult.insertedCount} grade thresholds`);

  // 插入减分项规则
  console.log('Inserting deduction rules...');
  const deductionResult = await db.collection('params_deductionRules').insertMany(deductionRules);
    console.log(`Inserted ${deductionResult.insertedCount} deduction rules`);
    
    console.log('\nSeed data inserted successfully!');
    console.log('Summary:');
    console.log(`- Formula Items: ${formulaResult.insertedCount}`);
    console.log(`- Grade Thresholds: ${gradeResult.insertedCount}`);
    console.log(`- Deduction Rules: ${deductionResult.insertedCount}`);
    
  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    await client.close();
    console.log('\nDisconnected from MongoDB');
  }
}

// 运行脚本
if (require.main === module) {
  seedData();
}

module.exports = { seedData };