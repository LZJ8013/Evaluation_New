/**
 * 商户编号生成脚本
 * 为现有商户数据生成统一的编号规则
 */

require('dotenv').config({ path: '.env.local' });
const { MongoClient } = require('mongodb');

// MongoDB连接配置
const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'campus_evaluation';

/**
 * 商户编号规则：
 * 格式：M + 年份后两位 + 月份 + 4位序号
 * 示例：M2501001（2025年1月第1个商户）
 * 
 * 规则说明：
 * - M：商户标识前缀
 * - 年份后两位：如2025年为25
 * - 月份：01-12，补零
 * - 序号：4位数字，从0001开始，补零
 */

/**
 * 生成商户编号
 * @param {Date} createdAt - 商户创建时间
 * @param {number} sequence - 序列号
 * @returns {string} 商户编号
 */
function generateMerchantNumber(createdAt, sequence) {
  const year = createdAt.getFullYear().toString().slice(2);
  const month = (createdAt.getMonth() + 1).toString().padStart(2, '0');
  const sequenceStr = sequence.toString().padStart(4, '0');
  return `M${year}${month}${sequenceStr}`;
}

/**
 * 主函数：检查并生成商户编号
 */
async function main() {
  let client;
  
  try {
    console.log('连接到MongoDB...');
    client = new MongoClient(uri);
    await client.connect();
    
    const db = client.db(dbName);
    const collection = db.collection('merchants');
    
    // 获取所有商户
    console.log('获取商户数据...');
    const merchants = await collection.find({}).sort({ createdAt: 1 }).toArray();
    console.log(`总商户数量: ${merchants.length}`);
    
    // 检查缺少编号的商户
    const withoutNumber = merchants.filter(m => !m.merchantNumber || m.merchantNumber === '');
    console.log(`缺少编号的商户数量: ${withoutNumber.length}`);
    
    if (withoutNumber.length === 0) {
      console.log('所有商户都已有编号，无需处理。');
      return;
    }
    
    console.log('\n缺少编号的商户列表:');
    withoutNumber.forEach((m, i) => {
      console.log(`${i + 1}. ${m.name} (创建时间: ${m.createdAt ? m.createdAt.toISOString().split('T')[0] : '未知'})`);
    });
    
    // 按创建时间分组，为每个月份生成连续编号
    const monthlyGroups = new Map();
    
    withoutNumber.forEach(merchant => {
      const createdAt = merchant.createdAt || new Date();
      const year = createdAt.getFullYear();
      const month = createdAt.getMonth() + 1;
      const key = `${year}-${month.toString().padStart(2, '0')}`;
      
      if (!monthlyGroups.has(key)) {
        monthlyGroups.set(key, []);
      }
      monthlyGroups.get(key).push(merchant);
    });
    
    console.log('\n开始生成编号...');
    let totalUpdated = 0;
    
    // 为每个月份的商户生成编号
    for (const [monthKey, monthMerchants] of monthlyGroups) {
      console.log(`\n处理 ${monthKey} 的 ${monthMerchants.length} 个商户...`);
      
      // 检查该月份已有的最大编号
      const [year, month] = monthKey.split('-');
      const yearSuffix = year.slice(2);
      const prefix = `M${yearSuffix}${month}`;
      
      const existingNumbers = await collection
        .find({ merchantNumber: new RegExp(`^${prefix}`) })
        .toArray();
      
      let maxSequence = 0;
      existingNumbers.forEach(m => {
        if (m.merchantNumber && m.merchantNumber.startsWith(prefix)) {
          const sequence = parseInt(m.merchantNumber.slice(prefix.length));
          if (sequence > maxSequence) {
            maxSequence = sequence;
          }
        }
      });
      
      // 为该月份的商户生成编号
      for (let i = 0; i < monthMerchants.length; i++) {
        const merchant = monthMerchants[i];
        const sequence = maxSequence + i + 1;
        const merchantNumber = generateMerchantNumber(merchant.createdAt || new Date(), sequence);
        
        // 更新数据库
        await collection.updateOne(
          { _id: merchant._id },
          { 
            $set: { 
              merchantNumber: merchantNumber,
              updatedAt: new Date()
            }
          }
        );
        
        console.log(`  ${merchant.name} -> ${merchantNumber}`);
        totalUpdated++;
      }
    }
    
    console.log(`\n✅ 成功为 ${totalUpdated} 个商户生成编号`);
    
    // 验证结果
    console.log('\n验证结果...');
    const updatedMerchants = await collection.find({}).toArray();
    const stillWithoutNumber = updatedMerchants.filter(m => !m.merchantNumber || m.merchantNumber === '');
    
    if (stillWithoutNumber.length === 0) {
      console.log('✅ 所有商户都已有编号');
    } else {
      console.log(`❌ 仍有 ${stillWithoutNumber.length} 个商户缺少编号`);
    }
    
    // 显示编号统计
    console.log('\n编号统计:');
    const numberStats = new Map();
    updatedMerchants.forEach(m => {
      if (m.merchantNumber) {
        const prefix = m.merchantNumber.substring(0, 5); // M + 年月
        numberStats.set(prefix, (numberStats.get(prefix) || 0) + 1);
      }
    });
    
    for (const [prefix, count] of numberStats) {
      console.log(`  ${prefix}xxxx: ${count} 个商户`);
    }
    
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
    }
  }
}

// 运行脚本
if (require.main === module) {
  main().then(() => {
    console.log('\n脚本执行完成');
    process.exit(0);
  }).catch(error => {
    console.error('脚本执行失败:', error);
    process.exit(1);
  });
}

module.exports = { generateMerchantNumber };