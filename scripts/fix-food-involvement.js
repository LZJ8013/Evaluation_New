#!/usr/bin/env node

const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

if (!process.env.MONGODB_URI) {
  console.error('请在.env.local文件中设置MONGODB_URI环境变量');
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);

// 根据业务类型推断食品涉及情况
function inferFoodInvolvement(businessScope) {
  if (!businessScope) return '否';
  
  const foodRelatedTypes = [
    '餐', '食', '咖啡', '饮', '超市', '便利', '小卖', '零食', '糖果', '烘焙', '蛋糕'
  ];
  
  return foodRelatedTypes.some(type => businessScope.includes(type)) ? '是' : '否';
}

// 根据经营项目推断分类
function inferCategories(businessScope) {
  if (!businessScope) return { primaryCategory: '', secondaryCategory: '' };
  
  const businessScopeStr = businessScope.toString();
  let primaryCategory = '';
  let secondaryCategory = '';
  
  if (businessTypeStr.includes('超市') || businessTypeStr.includes('便利店') || businessTypeStr.includes('专卖')) {
    primaryCategory = '购物';
    if (businessTypeStr.includes('超市')) secondaryCategory = '超市';
    else if (businessTypeStr.includes('便利店')) secondaryCategory = '便利店';
    else if (businessTypeStr.includes('食品')) secondaryCategory = '食品专卖店';
    else if (businessTypeStr.includes('药')) secondaryCategory = '药店';
    else if (businessTypeStr.includes('数码')) secondaryCategory = '数码专卖店';
    else secondaryCategory = '专卖店';
  } else if (businessTypeStr.includes('餐') || businessTypeStr.includes('食') || businessTypeStr.includes('咖啡') || businessTypeStr.includes('饮')) {
    primaryCategory = '餐饮';
    if (businessTypeStr.includes('咖啡')) secondaryCategory = '咖啡厅';
    else if (businessTypeStr.includes('档口')) secondaryCategory = '档口';
    else secondaryCategory = '餐厅';
  } else if (businessTypeStr.includes('书') || businessTypeStr.includes('文化') || businessTypeStr.includes('报刊')) {
    primaryCategory = '文化';
    if (businessTypeStr.includes('书')) secondaryCategory = '书店';
    else if (businessTypeStr.includes('报刊')) secondaryCategory = '报刊亭';
    else secondaryCategory = '文创店';
  } else {
    primaryCategory = '服务';
    if (businessTypeStr.includes('银行')) secondaryCategory = '银行';
    else if (businessTypeStr.includes('维修')) secondaryCategory = '维修';
    else if (businessTypeStr.includes('快递') || businessTypeStr.includes('邮政')) secondaryCategory = '邮政快递';
    else if (businessTypeStr.includes('电信') || businessTypeStr.includes('通信')) secondaryCategory = '电信';
    else if (businessTypeStr.includes('美发') || businessTypeStr.includes('理发')) secondaryCategory = '美容、美发';
    else if (businessTypeStr.includes('洗衣') || businessTypeStr.includes('洗鞋')) secondaryCategory = '洗衣、洗鞋';
    else if (businessTypeStr.includes('打印') || businessTypeStr.includes('复印')) secondaryCategory = '打印、复印';
    else if (businessTypeStr.includes('摄影')) secondaryCategory = '摄影';
    else if (businessTypeStr.includes('诊所') || businessTypeStr.includes('医')) secondaryCategory = '诊所';
    else secondaryCategory = '维修';
  }
  
  return { primaryCategory, secondaryCategory };
}

async function fixFoodInvolvement() {
  try {
    await client.connect();
    console.log('已连接到MongoDB');
    
    const db = client.db('merchant_evaluation');
    const collection = db.collection('merchants');
    
    // 查找所有缺少foodInvolvement字段或值不正确的记录
    const query = {
      $or: [
        { foodInvolvement: { $exists: false } },
        { foodInvolvement: null },
        { foodInvolvement: '' },
        { foodInvolvement: { $nin: ['是', '否'] } }
      ]
    };
    
    const merchants = await collection.find(query).toArray();
    console.log(`找到 ${merchants.length} 条需要修复的记录`);
    
    let updatedCount = 0;
    
    for (const merchant of merchants) {
      const businessScope = merchant.businessScope || '';
    const foodInvolvement = inferFoodInvolvement(businessScope);
    const categories = inferCategories(businessScope);
      
      const updateData = {
        foodInvolvement: foodInvolvement,
        updatedAt: new Date()
      };
      
      // 如果缺少分类信息，也一并更新
      if (!merchant.primaryCategory) {
        updateData.primaryCategory = categories.primaryCategory;
      }
      if (!merchant.secondaryCategory) {
        updateData.secondaryCategory = categories.secondaryCategory;
      }
      
      await collection.updateOne(
        { _id: merchant._id },
        { $set: updateData }
      );
      
      updatedCount++;
      console.log(`已更新商户: ${merchant.name} - 业务类型: ${businessScope} - 食品涉及: ${foodInvolvement}`);
    }
    
    console.log(`\n修复完成！共更新了 ${updatedCount} 条记录`);
    
    // 验证修复结果
    const invalidRecords = await collection.find({
      foodInvolvement: { $nin: ['是', '否'] }
    }).toArray();
    
    if (invalidRecords.length === 0) {
      console.log('✅ 所有记录的foodInvolvement字段都已正确设置');
    } else {
      console.log(`⚠️  仍有 ${invalidRecords.length} 条记录的foodInvolvement字段值不正确`);
      invalidRecords.forEach(record => {
        console.log(`- ${record.name}: ${record.foodInvolvement}`);
      });
    }
    
  } catch (error) {
    console.error('修复数据失败:', error);
  } finally {
    await client.close();
    console.log('已关闭MongoDB连接');
  }
}

fixFoodInvolvement();