/**
 * 删除数据库中所有集合的merchantCode字段
 * 将merchantCode字段统一改为使用merchantNumber
 */

const { MongoClient } = require('mongodb');

// 数据库连接配置
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DATABASE_NAME = process.env.DATABASE_NAME || 'evaluation';

async function removeMerchantCodeFields() {
  const client = new MongoClient(MONGODB_URI);
  
  try {
    await client.connect();
    console.log('已连接到MongoDB');
    
    const db = client.db(DATABASE_NAME);
    
    // 需要处理的集合列表
    const collections = [
      'evaluationEntries',
      'specialScoreEntries'
    ];
    
    for (const collectionName of collections) {
      console.log(`\n处理集合: ${collectionName}`);
      
      const collection = db.collection(collectionName);
      
      // 查找包含merchantCode字段的文档数量
      const docsWithMerchantCode = await collection.countDocuments({
        merchantCode: { $exists: true }
      });
      
      console.log(`发现 ${docsWithMerchantCode} 个文档包含merchantCode字段`);
      
      if (docsWithMerchantCode > 0) {
        // 删除merchantCode字段
        const result = await collection.updateMany(
          { merchantCode: { $exists: true } },
          { $unset: { merchantCode: "" } }
        );
        
        console.log(`已从 ${result.modifiedCount} 个文档中删除merchantCode字段`);
      }
    }
    
    console.log('\n所有merchantCode字段删除完成！');
    
  } catch (error) {
    console.error('删除merchantCode字段时出错:', error);
  } finally {
    await client.close();
    console.log('数据库连接已关闭');
  }
}

// 运行脚本
removeMerchantCodeFields().catch(console.error);