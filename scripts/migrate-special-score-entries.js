const { MongoClient } = require('mongodb')

// 专项分数录入集合迁移脚本
// 将 specialScoreEntries 集合重命名为 evaluation_specialScore

require('dotenv').config({ path: '.env.local' })

async function migrateSpecialScoreEntries() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/campus_evaluation'
  const client = new MongoClient(uri)
  
  try {
    await client.connect()
    console.log('连接到 MongoDB')
    
    const dbName = process.env.MONGODB_DB || 'evaluation'
    const db = client.db(dbName)
    const oldCollectionName = 'specialScoreEntries'
    const newCollectionName = 'evaluation_specialScore'
    
    // 检查旧集合是否存在
    const collections = await db.listCollections({ name: oldCollectionName }).toArray()
    
    if (collections.length === 0) {
      console.log(`集合 ${oldCollectionName} 不存在，无需迁移`)
      return
    }
    
    const oldCollection = db.collection(oldCollectionName)
    const count = await oldCollection.countDocuments()
    console.log(`找到 ${count} 条专项分数录入记录`)
    
    if (count > 0) {
      // 检查新集合是否已存在
      const newCollections = await db.listCollections({ name: newCollectionName }).toArray()
      
      if (newCollections.length > 0) {
        console.log(`目标集合 ${newCollectionName} 已存在，请先处理冲突`)
        return
      }
      
      // 重命名集合
      await db.renameCollection(oldCollectionName, newCollectionName)
      console.log(`成功将集合 ${oldCollectionName} 重命名为 ${newCollectionName}`)
      
      // 验证迁移结果
      const newCollection = db.collection(newCollectionName)
      const newCount = await newCollection.countDocuments()
      console.log(`迁移完成，新集合包含 ${newCount} 条记录`)
    } else {
      console.log('集合为空，直接删除旧集合')
      await oldCollection.drop()
      console.log(`已删除空集合 ${oldCollectionName}`)
    }
    
  } catch (error) {
    console.error('迁移失败:', error)
  } finally {
    await client.close()
    console.log('断开 MongoDB 连接')
  }
}

// 运行迁移
migrateSpecialScoreEntries().catch(console.error)