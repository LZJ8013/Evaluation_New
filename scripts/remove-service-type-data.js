const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });
const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;

if (!uri) {
  console.error('请在.env.local文件中设置MONGODB_URI环境变量');
  console.error('当前MONGODB_URI:', uri);
  process.exit(1);
}

if (!dbName) {
  console.error('请在.env.local文件中设置MONGODB_DB环境变量');
  console.error('当前MONGODB_DB:', dbName);
  process.exit(1);
}

async function removeServiceTypeData() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('已连接到MongoDB');
    
    const db = client.db(dbName);
    const collection = db.collection('merchants');
    
    // 1. 检查有多少文档包含serviceType字段
    const documentsWithServiceType = await collection.countDocuments({ serviceType: { $exists: true } });
    console.log(`发现 ${documentsWithServiceType} 个文档包含serviceType字段`);
    
    if (documentsWithServiceType > 0) {
      // 2. 删除serviceType字段
      const result = await collection.updateMany(
        { serviceType: { $exists: true } },
        { $unset: { serviceType: "" } }
      );
      console.log(`已从 ${result.modifiedCount} 个文档中删除serviceType字段`);
    }
    
    // 3. 检查其他可能的无用数据
    console.log('\n检查其他无用数据...');
    
    // 检查空的businessScope
    const emptyBusinessScope = await collection.countDocuments({
      $or: [
        { businessScope: { $exists: false } },
        { businessScope: null },
        { businessScope: "" },
        { businessScope: [] }
      ]
    });
    console.log(`发现 ${emptyBusinessScope} 个文档的businessScope为空`);
    
    // 检查空的primaryCategory
    const emptyPrimaryCategory = await collection.countDocuments({
      $or: [
        { primaryCategory: { $exists: false } },
        { primaryCategory: null },
        { primaryCategory: "" }
      ]
    });
    console.log(`发现 ${emptyPrimaryCategory} 个文档的primaryCategory为空`);
    
    // 检查空的secondaryCategory
    const emptySecondaryCategory = await collection.countDocuments({
      $or: [
        { secondaryCategory: { $exists: false } },
        { secondaryCategory: null },
        { secondaryCategory: "" }
      ]
    });
    console.log(`发现 ${emptySecondaryCategory} 个文档的secondaryCategory为空`);
    
    // 检查重复的商户编号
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
      console.log(`发现 ${duplicateCodes.length} 个重复的商户编号:`);
      duplicateCodes.forEach(item => {
        console.log(`  商户编号: ${item._id}, 重复次数: ${item.count}`);
      });
    } else {
      console.log('未发现重复的商户编号');
    }
    
    // 检查是否有未定义的字段
    const sampleDoc = await collection.findOne({});
    if (sampleDoc) {
      console.log('\n示例文档的字段:');
      console.log(Object.keys(sampleDoc));
    }
    
  } catch (error) {
    console.error('操作失败:', error);
  } finally {
    await client.close();
    console.log('\n数据库连接已关闭');
  }
}

// 运行脚本
removeServiceTypeData().catch(console.error);