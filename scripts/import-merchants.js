// 导入示例商户数据到MongoDB

const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

if (!process.env.MONGODB_URI) {
  console.error('请在.env.local文件中设置MONGODB_URI环境变量');
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);

// 示例商户数据，基于网页内容
const sampleMerchants = [
  {
    businessScope: '超市',
    name: '北区便民果蔬超市',
    shortName: '菜鲜果美',
    location: '清华大学北门外/荷清苑社区南门',
    businessHours: '8:00-20:00',
    area: 177.44,
    companyName: '北京尧地农业科技发展有限公司荷清苑分店',
    license: '有',
    department: '正大商贸公司',
    phone: '15901357919',
    primaryCategory: '购物',
    secondaryCategory: '超市',
    foodInvolvement: '是',
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    businessScope: '美发',
    name: '荷清苑美容理发店',
    shortName: '',
    location: '荷清苑教师住宅小区商业配套楼二层局部',
    businessHours: '9:00-21:00',
    area: 90,
    companyName: '北京荷清苑美容美发中心',
    license: '有',
    department: '资产处',
    phone: '62795955',
    primaryCategory: '服务',
    secondaryCategory: '美容、美发',
    foodInvolvement: '否',
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    businessScope: '便利店',
    name: '南楼社区便利店-好邻居',
    shortName: '好邻居',
    location: '南楼社区商业街',
    businessHours: '7:00-22:00',
    area: 120,
    companyName: '北京好邻居连锁便利店有限公司',
    license: '有',
    department: '正大商贸公司',
    phone: '62794567',
    primaryCategory: '购物',
    secondaryCategory: '便利店',
    foodInvolvement: '是',
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    businessScope: '快餐',
    name: '清华园食堂',
    shortName: '清园',
    location: '清华大学校内',
    businessHours: '6:30-20:00',
    area: 1500,
    companyName: '清华大学餐饮服务中心',
    license: '有',
    department: '后勤集团',
    phone: '62783456',
    primaryCategory: '餐饮',
    secondaryCategory: '餐厅',
    foodInvolvement: '是',
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    businessScope: '咖啡厅',
    name: '星巴克清华店',
    shortName: '星巴克',
    location: '清华大学主楼西侧',
    businessHours: '7:30-22:00',
    area: 200,
    companyName: '星巴克（中国）有限公司',
    license: '有',
    department: '资产处',
    phone: '62789012',
    primaryCategory: '餐饮',
    secondaryCategory: '咖啡厅',
    foodInvolvement: '是',
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    businessScope: '银行',
    name: '中国建设银行清华支行',
    shortName: '建行',
    location: '清华大学东门附近',
    businessHours: '9:00-17:00',
    area: 300,
    companyName: '中国建设银行股份有限公司北京清华支行',
    license: '有',
    department: '资产处',
    phone: '62781234',
    primaryCategory: '服务',
    secondaryCategory: '银行',
    foodInvolvement: '否',
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

async function importMerchants() {
  try {
    await client.connect();
    console.log('已连接到MongoDB');
    
    const db = client.db('merchant_evaluation');
    const collection = db.collection('merchants');
    
    // 清空现有数据
    await collection.deleteMany({});
    console.log('已清空现有商户数据');
    
    // 插入示例数据
    const result = await collection.insertMany(sampleMerchants);
    console.log(`成功导入 ${result.insertedCount} 条商户数据`);
  } catch (error) {
    console.error('导入数据失败:', error);
  } finally {
    await client.close();
    console.log('已关闭MongoDB连接');
  }
}

importMerchants();