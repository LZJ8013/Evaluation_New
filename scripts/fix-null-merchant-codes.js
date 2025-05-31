const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });
const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;

if (!uri || !dbName) {
  console.error('请确保.env.local文件中设置了MONGODB_URI和MONGODB_DB环境变量');
  process.exit(1);
}

async function fixNullMerchantCodes() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('已连接到MongoDB');
    
    const db = client.db(dbName);
    const collection = db.collection('merchants');
    
    // 查找所有merchantCode为null或不存在的文档
    const nullCodeDocs = await collection.find({
      $or: [
        { merchantCode: { $exists: false } },
        { merchantCode: null },
        { merchantCode: "" }
      ]
    }).toArray();
    
    console.log(`发现 ${nullCodeDocs.length} 个文档的merchantCode为空`);
    
    if (nullCodeDocs.length === 0) {
      console.log('没有需要修复的记录');
      return;
    }
    
    // 获取当前最大的商户编号
    const maxCodeDoc = await collection.findOne(
      { merchantCode: { $exists: true, $ne: null, $ne: "" } },
      { sort: { merchantCode: -1 } }
    );
    
    let nextCode = 1;
    if (maxCodeDoc && maxCodeDoc.merchantCode) {
      const maxCode = parseInt(maxCodeDoc.merchantCode);
      if (!isNaN(maxCode)) {
        nextCode = maxCode + 1;
      }
    }
    
    console.log(`开始从编号 ${nextCode} 分配新的商户编号...`);
    
    let updatedCount = 0;
    
    for (const doc of nullCodeDocs) {
      // 为每个文档分配一个新的商户编号
      const newMerchantCode = nextCode.toString().padStart(3, '0');
      
      await collection.updateOne(
        { _id: doc._id },
        { $set: { merchantCode: newMerchantCode } }
      );
      
      console.log(`已为文档 ${doc._id} 分配商户编号: ${newMerchantCode}`);
      
      nextCode++;
      updatedCount++;
    }
    
    console.log(`\n修复完成！共更新了 ${updatedCount} 个文档的merchantCode`);
    
    // 验证修复结果
    const remainingNullCodes = await collection.countDocuments({
      $or: [
        { merchantCode: { $exists: false } },
        { merchantCode: null },
        { merchantCode: "" }
      ]
    });
    
    console.log(`修复后仍有 ${remainingNullCodes} 个文档的merchantCode为空`);
    
    // 检查是否还有重复的商户编号
    const duplicateCodes = await collection.aggregate([
      {
        $group: {
          _id: "$merchantCode",
          count: { $sum: 1 },
          docs: { $push: "$_id" }
        }
      },
      {
        $match: {
          count: { $gt: 1 }
        }
      }
    ]).toArray();
    
    if (duplicateCodes.length > 0) {
      console.log(`\n仍发现 ${duplicateCodes.length} 个重复的商户编号:`);
      duplicateCodes.forEach(item => {
        console.log(`  商户编号: ${item._id}, 重复次数: ${item.count}`);
      });
    } else {
      console.log('\n✅ 所有商户编号现在都是唯一的');
    }
    
  } catch (error) {
    console.error('操作失败:', error);
  } finally {
    await client.close();
    console.log('\n数据库连接已关闭');
  }
}

// 运行修复函数
fixNullMerchantCodes().catch(console.error);