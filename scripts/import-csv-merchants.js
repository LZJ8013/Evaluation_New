#!/usr/bin/env node

const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });

if (!process.env.MONGODB_URI) {
  console.error('请在.env.local文件中设置MONGODB_URI环境变量');
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'campus_evaluation';
const client = new MongoClient(uri);

// CSV文件路径
const csvFilePath = path.join(__dirname, '../doc/merchants-list.csv');

function parseCSVLine(line) {
  // 简单的CSV解析，处理逗号分隔的字段
  const fields = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

// 根据业务类型推断食品涉及情况
function inferFoodInvolvement(businessScope) {
  const foodRelatedTypes = [
    '超市', '便利店', '食品专卖店', '餐厅', '咖啡厅', '咖啡吧', '档口',
    '快餐', '中餐', '西餐', '日料', '韩料', '火锅', '烧烤', '面食',
    '饮品', '奶茶', '果汁', '甜品', '蛋糕', '面包', '糕点'
  ];
  
  return foodRelatedTypes.some(type => businessScope.includes(type)) ? '是' : '否';
}

function convertToMerchant(fields) {
  // CSV格式: 业务类型,商户名称,简称,位置,营业时间,面积,公司名称,许可证,部门,电话
  const [businessScope, name, shortName, location, businessHours, area, companyName, license, department, phone] = fields;
  
  // 推断分类
  const businessScopeStr = businessScope || '';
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
  
  return {
    businessScope: businessScopeStr,
    name: name || '',
    shortName: shortName || '',
    location: location || '',
    businessHours: businessHours || '',
    area: parseFloat(area) || 0,
    companyName: companyName || '',
    license: license || '',
    department: department || '',
    phone: phone || '',
    primaryCategory: primaryCategory,
    secondaryCategory: secondaryCategory,
    foodInvolvement: inferFoodInvolvement(businessScope),
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

async function importMerchantsFromCSV() {
  try {
    // 检查CSV文件是否存在
    if (!fs.existsSync(csvFilePath)) {
      console.error('CSV文件不存在:', csvFilePath);
      process.exit(1);
    }

    // 读取CSV文件
    const csvContent = fs.readFileSync(csvFilePath, 'utf8');
    const lines = csvContent.split('\n').filter(line => line.trim());
    
    console.log(`读取到 ${lines.length} 行数据`);

    // 解析CSV数据
    const merchants = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      try {
        const fields = parseCSVLine(line);
        if (fields.length >= 8) { // 至少需要8个字段
          const merchant = convertToMerchant(fields);
          if (merchant.name) { // 确保有商户名称
            merchants.push(merchant);
          }
        }
      } catch (error) {
        console.warn(`解析第 ${i + 1} 行时出错:`, error.message);
      }
    }

    console.log(`成功解析 ${merchants.length} 条商户数据`);

    if (merchants.length === 0) {
      console.log('没有有效的商户数据可导入');
      return;
    }

    // 连接数据库
    await client.connect();
    console.log('已连接到MongoDB');
    console.log('数据库:', dbName);
    
    const db = client.db(dbName);
    const collection = db.collection('merchants');
    
    // 检查现有数据
    const existingCount = await collection.countDocuments();
    console.log(`数据库中现有商户数量: ${existingCount}`);
    
    // 不再清空数据：按商户编号增量更新主体，历史数据永久保留
    if (existingCount > 0) {
      console.log('数据库中已有商户数据，将按商户编号增量更新，不删除历史数据');
    }

    const targetYear = Number(process.env.IMPORT_YEAR || 2025);
    const yearsCollection = db.collection('merchant_years');
    const now = new Date();
    let insertedCount = 0;
    let updatedCount = 0;

    for (const merchant of merchants) {
      const { _id, createdAt, updatedAt, ...fields } = merchant;
      const locationKey = fields.location ? `LOC:${String(fields.location).trim().replace(/\s+/g, '')}` : undefined;

      const result = await collection.updateOne(
        { merchantNumber: fields.merchantNumber },
        {
          $set: {
            ...fields,
            locationKey,
            updatedAt: now,
          },
          $setOnInsert: {
            status: fields.status || 'active',
            lifecycleStatus: 'active',
            openedYear: targetYear,
            createdAt: now,
            evaluations: [],
          },
        },
        { upsert: true }
      );
      if (result.upsertedCount > 0) insertedCount++;
      else updatedCount++;

      // 写入目标年度快照（不影响其他年度）
      await yearsCollection.updateOne(
        { merchantNumber: fields.merchantNumber, year: targetYear },
        {
          $set: {
            merchantNumber: fields.merchantNumber,
            year: targetYear,
            name: fields.name,
            shortName: fields.shortName,
            primaryCategory: fields.primaryCategory,
            secondaryCategory: fields.secondaryCategory,
            foodInvolvement: fields.foodInvolvement,
            businessScope: fields.businessScope,
            location: fields.location,
            locationKey,
            businessHours: fields.businessHours,
            area: fields.area,
            companyName: fields.companyName,
            license: fields.license,
            department: fields.department,
            phone: fields.phone,
            notes: fields.notes,
            annualStatus: 'active',
            source: 'import-script',
            updatedAt: now,
          },
          $setOnInsert: { createdAt: now, snapshotLocked: false },
        },
        { upsert: true }
      );
    }
    console.log(`主体导入完成：新增 ${insertedCount} 条，更新 ${updatedCount} 条，年度快照 ${targetYear} 已写入`);

    // 验证导入结果
    const finalCount = await collection.countDocuments();
    console.log(`导入后数据库中商户总数: ${finalCount}`);
    
  } catch (error) {
    console.error('导入数据失败:', error);
  } finally {
    await client.close();
    console.log('已关闭MongoDB连接');
  }
}

// 运行导入脚本
importMerchantsFromCSV();