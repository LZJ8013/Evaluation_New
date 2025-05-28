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

function convertToMerchant(fields) {
  // CSV格式: 服务类型,业务类型,商户名称,简称,位置,营业时间,面积,公司名称,许可证,部门,电话
  const [serviceType, businessType, name, shortName, location, businessHours, area, companyName, license, department, phone] = fields;
  
  return {
    serviceType: serviceType || '',
    businessType: businessType || '',
    name: name || '',
    shortName: shortName || '',
    location: location || '',
    businessHours: businessHours || '',
    area: parseFloat(area) || 0,
    companyName: companyName || '',
    license: license || '',
    department: department || '',
    phone: phone || '',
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
    
    // 询问是否清空现有数据
    if (existingCount > 0) {
      console.log('警告: 数据库中已有商户数据');
      console.log('将清空现有数据并导入新数据...');
      await collection.deleteMany({});
      console.log('已清空现有商户数据');
    }
    
    // 插入新数据
    const result = await collection.insertMany(merchants);
    console.log(`成功导入 ${result.insertedCount} 条商户数据`);
    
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