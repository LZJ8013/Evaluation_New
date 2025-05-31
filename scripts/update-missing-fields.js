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
    '超市', '便利店', '食品专卖店', '餐厅', '咖啡厅', '咖啡吧', '档口',
    '快餐', '中餐', '西餐', '日料', '韩料', '火锅', '烧烤', '面食',
    '饮品', '奶茶', '果汁', '甜品', '蛋糕', '面包', '糕点', '食堂',
    '餐饮', '食品', '饮食'
  ];
  
  return foodRelatedTypes.some(type => businessScope.includes(type)) ? '是' : '否';
}

// 根据业务类型推断分类信息
function inferCategories(businessScope) {
  if (!businessScope) return { primaryCategory: '', secondaryCategory: '' };
  
  const businessScopeStr = businessScope.toString();
  let primaryCategory = '';
  let secondaryCategory = '';
  
  if (businessScopeStr.includes('超市') || businessScopeStr.includes('便利店') || businessScopeStr.includes('专卖')) {
    primaryCategory = '购物';
    if (businessScopeStr.includes('超市')) secondaryCategory = '超市';
    else if (businessScopeStr.includes('便利店')) secondaryCategory = '便利店';
    else if (businessScopeStr.includes('食品')) secondaryCategory = '食品专卖店';
    else if (businessScopeStr.includes('药')) secondaryCategory = '药店';
    else if (businessScopeStr.includes('数码')) secondaryCategory = '数码专卖店';
    else secondaryCategory = '其他专卖店';
  } else if (businessScopeStr.includes('餐') || businessScopeStr.includes('食') || businessScopeStr.includes('咖啡') || businessScopeStr.includes('饮')) {
    primaryCategory = '餐饮';
    if (businessScopeStr.includes('咖啡')) secondaryCategory = '咖啡厅';
    else if (businessScopeStr.includes('档口')) secondaryCategory = '档口';
    else secondaryCategory = '餐厅';
  } else if (businessScopeStr.includes('书') || businessScopeStr.includes('文化') || businessScopeStr.includes('报刊')) {
    primaryCategory = '文化';
    if (businessScopeStr.includes('书')) secondaryCategory = '书店';
    else if (businessScopeStr.includes('报刊')) secondaryCategory = '报刊亭';
    else secondaryCategory = '其他文化';
  } else {
    primaryCategory = '服务';
    if (businessScopeStr.includes('银行')) secondaryCategory = '银行';
    else if (businessScopeStr.includes('维修')) secondaryCategory = '维修';
    else if (businessScopeStr.includes('快递') || businessScopeStr.includes('邮政')) secondaryCategory = '邮政快递';
    else if (businessScopeStr.includes('电信') || businessScopeStr.includes('通信')) secondaryCategory = '电信';
    else if (businessScopeStr.includes('美发') || businessScopeStr.includes('理发')) secondaryCategory = '美容、美发';
    else if (businessScopeStr.includes('洗衣') || businessScopeStr.includes('洗鞋')) secondaryCategory = '洗衣、洗鞋';
    else if (businessScopeStr.includes('打印') || businessScopeStr.includes('复印')) secondaryCategory = '打印、复印';
    else if (businessScopeStr.includes('摄影')) secondaryCategory = '摄影';
    else if (businessScopeStr.includes('诊所') || businessScopeStr.includes('医')) secondaryCategory = '诊所';
    else secondaryCategory = '其他服务';
  }
  
  return { primaryCategory, secondaryCategory };
}

async function updateMissingFields() {
  try {
    await client.connect();
    console.log('已连接到MongoDB');
    
    const db = client.db('merchant_evaluation');
    const collection = db.collection('merchants');
    
    // 查找所有记录
    const merchants = await collection.find({}).toArray();
    console.log(`找到 ${merchants.length} 条商户记录`);
    
    let updatedCount = 0;
    let foodInvolvementUpdated = 0;
    let categoriesUpdated = 0;
    
    for (const merchant of merchants) {
      const businessScope = merchant.businessScope || '';
      const updateData = {};
      let needsUpdate = false;
      
      // 检查并更新foodInvolvement字段
      if (!merchant.foodInvolvement || 
          merchant.foodInvolvement === null || 
          merchant.foodInvolvement === '' ||
          (merchant.foodInvolvement !== '是' && merchant.foodInvolvement !== '否')) {
        updateData.foodInvolvement = inferFoodInvolvement(businessScope);
        needsUpdate = true;
        foodInvolvementUpdated++;
      }
      
      // 检查并更新分类字段
      const categories = inferCategories(businessScope);
      if (!merchant.primaryCategory || merchant.primaryCategory === '') {
        updateData.primaryCategory = categories.primaryCategory;
        needsUpdate = true;
        categoriesUpdated++;
      }
      if (!merchant.secondaryCategory || merchant.secondaryCategory === '') {
        updateData.secondaryCategory = categories.secondaryCategory;
        needsUpdate = true;
      }
      
      if (needsUpdate) {
        updateData.updatedAt = new Date();
        
        await collection.updateOne(
          { _id: merchant._id },
          { $set: updateData }
        );
        
        updatedCount++;
        console.log(`已更新商户: ${merchant.name} - 业务类型: ${businessScope}`);
        if (updateData.foodInvolvement) {
          console.log(`  - 食品涉及: ${updateData.foodInvolvement}`);
        }
        if (updateData.primaryCategory) {
          console.log(`  - 一级分类: ${updateData.primaryCategory}`);
        }
        if (updateData.secondaryCategory) {
          console.log(`  - 二级分类: ${updateData.secondaryCategory}`);
        }
      }
    }
    
    console.log(`\n更新完成！`);
    console.log(`- 共更新了 ${updatedCount} 条记录`);
    console.log(`- 其中 ${foodInvolvementUpdated} 条记录更新了foodInvolvement字段`);
    console.log(`- 其中 ${categoriesUpdated} 条记录更新了分类字段`);
    
    // 验证修复结果
    const invalidFoodInvolvement = await collection.find({
      $or: [
        { foodInvolvement: { $exists: false } },
        { foodInvolvement: null },
        { foodInvolvement: '' },
        { foodInvolvement: { $nin: ['是', '否'] } }
      ]
    }).toArray();
    
    if (invalidFoodInvolvement.length === 0) {
      console.log('✅ 所有记录的foodInvolvement字段都已正确设置');
    } else {
      console.log(`⚠️  仍有 ${invalidFoodInvolvement.length} 条记录的foodInvolvement字段值不正确`);
      invalidFoodInvolvement.forEach(record => {
        console.log(`- ${record.name}: ${record.foodInvolvement}`);
      });
    }
    
    // 检查缺少分类的记录
    const missingCategories = await collection.find({
      $or: [
        { primaryCategory: { $exists: false } },
        { primaryCategory: null },
        { primaryCategory: '' },
        { secondaryCategory: { $exists: false } },
        { secondaryCategory: null },
        { secondaryCategory: '' }
      ]
    }).toArray();
    
    if (missingCategories.length === 0) {
      console.log('✅ 所有记录的分类字段都已正确设置');
    } else {
      console.log(`⚠️  仍有 ${missingCategories.length} 条记录缺少分类信息`);
    }
    
  } catch (error) {
    console.error('更新数据失败:', error);
  } finally {
    await client.close();
    console.log('已关闭MongoDB连接');
  }
}

updateMissingFields();