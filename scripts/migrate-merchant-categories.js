/**
 * 商户分类迁移脚本
 * 为现有商户自动添加一级分类和二级分类
 */

const { MongoClient } = require('mongodb');

// 分类配置
const PRIMARY_CATEGORIES = {
  SHOPPING: '购物',
  DINING: '餐饮', 
  CULTURE: '文化',
  SERVICE: '服务'
};

const SECONDARY_CATEGORIES = {
  // 购物类
  SUPERMARKET: '超市',
  CONVENIENCE_STORE: '便利店',
  BOOKSTORE: '书店',
  STATIONERY: '文具店',
  CLOTHING: '服装店',
  
  // 餐饮类
  RESTAURANT: '餐厅',
  FAST_FOOD: '快餐店',
  CAFE: '咖啡厅',
  SNACK_BAR: '小食店',
  CANTEEN: '食堂',
  
  // 文化类
  LIBRARY: '图书馆',
  MUSEUM: '博物馆',
  CINEMA: '电影院',
  GALLERY: '画廊',
  CULTURAL_CENTER: '文化中心',
  
  // 服务类
  BANK: '银行',
  ATM: 'ATM',
  POST_OFFICE: '邮局',
  COURIER: '快递点',
  REPAIR: '维修店',
  LAUNDRY: '洗衣店',
  BARBER: '理发店',
  CLINIC: '诊所'
};

// 根据商户的businessScope自动推断分类
function inferCategoryFromBusinessScope(businessScope) {
  if (!businessScope) {
    return { primaryCategory: PRIMARY_CATEGORIES.SERVICE, secondaryCategory: '其他' };
  }

  const type = businessScope.toLowerCase();
  
  // 购物类匹配
  if (type.includes('超市') || type.includes('商店') || type.includes('市场')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SHOPPING, secondaryCategory: SECONDARY_CATEGORIES.SUPERMARKET };
  }
  if (type.includes('便利') || type.includes('小卖')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SHOPPING, secondaryCategory: SECONDARY_CATEGORIES.CONVENIENCE_STORE };
  }
  if (type.includes('书店') || type.includes('图书')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SHOPPING, secondaryCategory: SECONDARY_CATEGORIES.BOOKSTORE };
  }
  if (type.includes('文具') || type.includes('办公用品')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SHOPPING, secondaryCategory: SECONDARY_CATEGORIES.STATIONERY };
  }
  if (type.includes('服装') || type.includes('衣服') || type.includes('鞋') || type.includes('包')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SHOPPING, secondaryCategory: SECONDARY_CATEGORIES.CLOTHING };
  }
  
  // 餐饮类匹配
  if (type.includes('餐厅') || type.includes('饭店') || type.includes('酒店') || type.includes('餐馆')) {
    return { primaryCategory: PRIMARY_CATEGORIES.DINING, secondaryCategory: SECONDARY_CATEGORIES.RESTAURANT };
  }
  if (type.includes('快餐') || type.includes('汉堡') || type.includes('炸鸡')) {
    return { primaryCategory: PRIMARY_CATEGORIES.DINING, secondaryCategory: SECONDARY_CATEGORIES.FAST_FOOD };
  }
  if (type.includes('咖啡') || type.includes('茶') || type.includes('奶茶')) {
    return { primaryCategory: PRIMARY_CATEGORIES.DINING, secondaryCategory: SECONDARY_CATEGORIES.CAFE };
  }
  if (type.includes('小食') || type.includes('零食') || type.includes('小吃')) {
    return { primaryCategory: PRIMARY_CATEGORIES.DINING, secondaryCategory: SECONDARY_CATEGORIES.SNACK_BAR };
  }
  if (type.includes('食堂') || type.includes('餐厅')) {
    return { primaryCategory: PRIMARY_CATEGORIES.DINING, secondaryCategory: SECONDARY_CATEGORIES.CANTEEN };
  }
  
  // 文化类匹配
  if (type.includes('图书馆')) {
    return { primaryCategory: PRIMARY_CATEGORIES.CULTURE, secondaryCategory: SECONDARY_CATEGORIES.LIBRARY };
  }
  if (type.includes('博物馆')) {
    return { primaryCategory: PRIMARY_CATEGORIES.CULTURE, secondaryCategory: SECONDARY_CATEGORIES.MUSEUM };
  }
  if (type.includes('电影') || type.includes('影院')) {
    return { primaryCategory: PRIMARY_CATEGORIES.CULTURE, secondaryCategory: SECONDARY_CATEGORIES.CINEMA };
  }
  if (type.includes('画廊') || type.includes('美术')) {
    return { primaryCategory: PRIMARY_CATEGORIES.CULTURE, secondaryCategory: SECONDARY_CATEGORIES.GALLERY };
  }
  if (type.includes('文化中心') || type.includes('文化馆')) {
    return { primaryCategory: PRIMARY_CATEGORIES.CULTURE, secondaryCategory: SECONDARY_CATEGORIES.CULTURAL_CENTER };
  }
  
  // 服务类匹配
  if (type.includes('银行')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SERVICE, secondaryCategory: SECONDARY_CATEGORIES.BANK };
  }
  if (type.includes('atm') || type.includes('取款机')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SERVICE, secondaryCategory: SECONDARY_CATEGORIES.ATM };
  }
  if (type.includes('邮局') || type.includes('邮政')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SERVICE, secondaryCategory: SECONDARY_CATEGORIES.POST_OFFICE };
  }
  if (type.includes('快递') || type.includes('物流')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SERVICE, secondaryCategory: SECONDARY_CATEGORIES.COURIER };
  }
  if (type.includes('维修') || type.includes('修理')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SERVICE, secondaryCategory: SECONDARY_CATEGORIES.REPAIR };
  }
  if (type.includes('洗衣') || type.includes('干洗')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SERVICE, secondaryCategory: SECONDARY_CATEGORIES.LAUNDRY };
  }
  if (type.includes('理发') || type.includes('美发') || type.includes('发廊')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SERVICE, secondaryCategory: SECONDARY_CATEGORIES.BARBER };
  }
  if (type.includes('诊所') || type.includes('医院') || type.includes('医疗')) {
    return { primaryCategory: PRIMARY_CATEGORIES.SERVICE, secondaryCategory: SECONDARY_CATEGORIES.CLINIC };
  }
  
  // 默认分类
  return { primaryCategory: PRIMARY_CATEGORIES.SERVICE, secondaryCategory: '其他' };
}

// MongoDB 连接配置
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/campus_evaluation';

async function connectWithRetry(maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      console.log(`正在尝试连接到 MongoDB... (尝试 ${i + 1}/${maxRetries})`);
      const client = new MongoClient(MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
      });
      await client.connect();
      console.log('MongoDB 连接成功');
      return client;
    } catch (error) {
      console.log(`连接失败: ${error.message}`);
      if (i === maxRetries - 1) {
        throw new Error('无法连接到 MongoDB。请确保 MongoDB 服务正在运行。\n\n请尝试以下步骤：\n1. 检查 MongoDB 是否已安装\n2. 启动 MongoDB 服务\n3. 确认连接字符串正确');
      }
      console.log('等待 2 秒后重试...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
}

async function migrateMerchantCategories() {
  let client;
  
  try {
    client = await connectWithRetry();
    
    const db = client.db();
    const merchantsCollection = db.collection('merchants');
    
    // 查找所有需要更新的商户（没有分类信息的）
    const merchantsToUpdate = await merchantsCollection.find({
      $or: [
        { primaryCategory: { $exists: false } },
        { secondaryCategory: { $exists: false } },
        { primaryCategory: null },
        { secondaryCategory: null }
      ]
    }).toArray();
    
    console.log(`找到 ${merchantsToUpdate.length} 个需要更新分类的商户`);
    
    if (merchantsToUpdate.length === 0) {
      console.log('所有商户都已有分类信息，无需更新');
      return;
    }
    
    let updatedCount = 0;
    
    for (const merchant of merchantsToUpdate) {
      const { primaryCategory, secondaryCategory } = inferCategoryFromBusinessScope(merchant.businessScope);
      
      try {
        await merchantsCollection.updateOne(
          { _id: merchant._id },
          {
            $set: {
              primaryCategory,
              secondaryCategory
            }
          }
        );
        
        console.log(`✓ 更新商户: ${merchant.name} -> ${primaryCategory}/${secondaryCategory}`);
        updatedCount++;
      } catch (updateError) {
        console.error(`✗ 更新商户失败: ${merchant.name}`, updateError.message);
      }
    }
    
    console.log(`\n迁移完成！成功更新了 ${updatedCount} 个商户的分类信息`);
    
  } catch (error) {
    console.error('迁移过程中发生错误:', error.message);
    process.exit(1);
  } finally {
    if (client) {
      console.log('数据库连接已关闭');
      await client.close();
    }
  }
}

// 运行迁移
if (require.main === module) {
  migrateMerchantCategories().catch(console.error);
}

module.exports = { migrateMerchantCategories, inferCategoryFromBusinessScope };