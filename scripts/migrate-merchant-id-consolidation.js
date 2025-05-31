/**
 * 数据库迁移脚本：整合商户编号字段
 * 将 merchantId 字段统一为 merchantNumber，移除重复字段
 * 
 * 执行方式：node scripts/migrate-merchant-id-consolidation.js
 */

const { MongoClient } = require('mongodb');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

async function migrateMerchantIdConsolidation() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('错误：未找到 MONGODB_URI 环境变量');
    process.exit(1);
  }

  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('已连接到 MongoDB');
    
    const db = client.db('evaluation');
    
    // 1. 迁移 merchants 集合
    console.log('\n=== 迁移 merchants 集合 ===');
    const merchantsCollection = db.collection('merchants');
    
    // 检查现有数据
    const merchantsCount = await merchantsCollection.countDocuments();
    console.log(`发现 ${merchantsCount} 个商户记录`);
    
    if (merchantsCount > 0) {
      // 查看示例数据
      const sampleMerchant = await merchantsCollection.findOne({});
      console.log('示例商户数据:', {
        _id: sampleMerchant._id,
        name: sampleMerchant.name,
        merchantNumber: sampleMerchant.merchantNumber,
        merchantId: sampleMerchant.merchantId
      });
      
      // 对于有 merchantId 但没有 merchantNumber 的记录，将 merchantId 复制到 merchantNumber
      const updateResult1 = await merchantsCollection.updateMany(
        { 
          merchantId: { $exists: true },
          $or: [
            { merchantNumber: { $exists: false } },
            { merchantNumber: null },
            { merchantNumber: '' }
          ]
        },
        [
          {
            $set: {
              merchantNumber: '$merchantId'
            }
          }
        ]
      );
      console.log(`更新了 ${updateResult1.modifiedCount} 个商户的 merchantNumber 字段`);
      
      // 移除 merchantId 字段
      const updateResult2 = await merchantsCollection.updateMany(
        { merchantId: { $exists: true } },
        { $unset: { merchantId: '' } }
      );
      console.log(`移除了 ${updateResult2.modifiedCount} 个商户的 merchantId 字段`);
    }
    
    // 2. 迁移 evaluations 集合（主评价）
    console.log('\n=== 迁移 main_evaluations 集合 ===');
    const mainEvaluationsCollection = db.collection('main_evaluations');
    
    const mainEvalsCount = await mainEvaluationsCollection.countDocuments();
    console.log(`发现 ${mainEvalsCount} 个主评价记录`);
    
    if (mainEvalsCount > 0) {
      // 将 merchantId 重命名为 merchantNumber
      const renameResult1 = await mainEvaluationsCollection.updateMany(
        { merchantId: { $exists: true } },
        { $rename: { merchantId: 'merchantNumber' } }
      );
      console.log(`重命名了 ${renameResult1.modifiedCount} 个主评价记录的字段`);
    }
    
    // 3. 迁移 upgrade_downgrade_records 集合
    console.log('\n=== 迁移 upgrade_downgrade_records 集合 ===');
    const upgradeRecordsCollection = db.collection('upgrade_downgrade_records');
    
    const upgradeRecordsCount = await upgradeRecordsCollection.countDocuments();
    console.log(`发现 ${upgradeRecordsCount} 个升降级记录`);
    
    if (upgradeRecordsCount > 0) {
      // 将 merchantId 重命名为 merchantNumber
      const renameResult2 = await upgradeRecordsCollection.updateMany(
        { merchantId: { $exists: true } },
        { $rename: { merchantId: 'merchantNumber' } }
      );
      console.log(`重命名了 ${renameResult2.modifiedCount} 个升降级记录的字段`);
    }
    
    // 4. 迁移 deduction_records 集合
    console.log('\n=== 迁移 deduction_records 集合 ===');
    const deductionRecordsCollection = db.collection('deduction_records');
    
    const deductionRecordsCount = await deductionRecordsCollection.countDocuments();
    console.log(`发现 ${deductionRecordsCount} 个扣分记录`);
    
    if (deductionRecordsCount > 0) {
      // 将 merchantId 重命名为 merchantNumber
      const renameResult3 = await deductionRecordsCollection.updateMany(
        { merchantId: { $exists: true } },
        { $rename: { merchantId: 'merchantNumber' } }
      );
      console.log(`重命名了 ${renameResult3.modifiedCount} 个扣分记录的字段`);
    }
    
    // 5. 验证迁移结果
    console.log('\n=== 验证迁移结果 ===');
    
    // 检查是否还有 merchantId 字段
    const remainingMerchantIds = await merchantsCollection.countDocuments({ merchantId: { $exists: true } });
    const remainingMainEvalIds = await mainEvaluationsCollection.countDocuments({ merchantId: { $exists: true } });
    const remainingUpgradeIds = await upgradeRecordsCollection.countDocuments({ merchantId: { $exists: true } });
    const remainingDeductionIds = await deductionRecordsCollection.countDocuments({ merchantId: { $exists: true } });
    
    console.log(`剩余的 merchantId 字段:`);
    console.log(`- merchants: ${remainingMerchantIds}`);
    console.log(`- main_evaluations: ${remainingMainEvalIds}`);
    console.log(`- upgrade_downgrade_records: ${remainingUpgradeIds}`);
    console.log(`- deduction_records: ${remainingDeductionIds}`);
    
    // 检查 merchantNumber 字段
    const merchantNumberCount = await merchantsCollection.countDocuments({ merchantNumber: { $exists: true, $ne: null, $ne: '' } });
    console.log(`\n具有有效 merchantNumber 的商户: ${merchantNumberCount}`);
    
    if (remainingMerchantIds === 0 && remainingMainEvalIds === 0 && remainingUpgradeIds === 0 && remainingDeductionIds === 0) {
      console.log('\n✅ 迁移成功完成！所有 merchantId 字段已整合为 merchantNumber');
    } else {
      console.log('\n⚠️  迁移可能未完全完成，请检查剩余的 merchantId 字段');
    }
    
  } catch (error) {
    console.error('迁移过程中发生错误:', error);
    process.exit(1);
  } finally {
    await client.close();
    console.log('\n数据库连接已关闭');
  }
}

// 执行迁移
if (require.main === module) {
  migrateMerchantIdConsolidation()
    .then(() => {
      console.log('\n迁移脚本执行完成');
      process.exit(0);
    })
    .catch((error) => {
      console.error('迁移脚本执行失败:', error);
      process.exit(1);
    });
}

module.exports = { migrateMerchantIdConsolidation };