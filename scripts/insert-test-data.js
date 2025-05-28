// 测试数据插入脚本
const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });
const crypto = require('crypto');

// 检查MongoDB连接字符串
if (!process.env.MONGODB_URI) {
  console.error('错误: 请在.env.local文件中添加MONGODB_URI环境变量');
  process.exit(1);
}

// 连接到MongoDB
const client = new MongoClient(process.env.MONGODB_URI);

/**
 * 生成密码盐值
 * @returns {string} 盐值
 */
function generateSalt() {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * 使用盐值哈希密码
 * @param {string} password - 原始密码
 * @param {string} salt - 盐值
 * @returns {string} 哈希后的密码
 */
function hashPassword(password, salt) {
  const hash = crypto.createHmac('sha512', salt);
  hash.update(password);
  return hash.digest('hex');
}

/**
 * 插入测试数据
 */
async function insertTestData() {
  try {
    // 连接到数据库
    await client.connect();
    console.log('已连接到MongoDB');
    
    const db = client.db(process.env.MONGODB_DB || 'campus_evaluation');
    
    // 获取集合
    const merchantsCollection = db.collection('merchants');
    const usersCollection = db.collection('users');
    
    // 清空现有数据（谨慎使用）
    await merchantsCollection.deleteMany({});
    await usersCollection.deleteMany({});
    console.log('已清空现有数据');
    
    // 准备商户测试数据
    const merchants = [
      {
        name: '阳光超市',
        category: '零售',
        address: '北京市海淀区中关村大街1号',
        contactPerson: '张三',
        phone: '13800138001',
        email: 'zhangsan@example.com',
        rating: 4.5,
        evaluationDate: new Date('2023-12-15'),
        status: 'active',
        notes: '大型连锁超市，经营状况良好',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: '星辰咖啡',
        category: '餐饮',
        address: '上海市静安区南京西路100号',
        contactPerson: '李四',
        phone: '13900139002',
        email: 'lisi@example.com',
        rating: 4.0,
        evaluationDate: new Date('2023-11-20'),
        status: 'active',
        notes: '精品咖啡连锁店，客流量大',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: '科技电器',
        category: '电子产品',
        address: '广州市天河区天河路385号',
        contactPerson: '王五',
        phone: '13700137003',
        email: 'wangwu@example.com',
        rating: 3.5,
        evaluationDate: new Date('2023-10-10'),
        status: 'pending',
        notes: '电子产品零售商，需要进一步评估',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: '健康药房',
        category: '医药',
        address: '深圳市南山区科技园路10号',
        contactPerson: '赵六',
        phone: '13600136004',
        email: 'zhaoliu@example.com',
        rating: 4.2,
        evaluationDate: new Date('2023-09-05'),
        status: 'active',
        notes: '连锁药店，经营状况稳定',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: '时尚服饰',
        category: '服装',
        address: '成都市锦江区春熙路99号',
        contactPerson: '钱七',
        phone: '13500135005',
        email: 'qianqi@example.com',
        rating: 3.8,
        evaluationDate: new Date('2023-08-15'),
        status: 'inactive',
        notes: '服装零售店，近期业绩下滑',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    // 准备用户测试数据
    const users = [
      {
        username: 'admin',
        email: 'admin@example.com',
        salt: generateSalt(),
        role: 'admin',
        createdAt: new Date(),
        updatedAt: new Date(),
        lastLogin: new Date(),
        isActive: true
      },
      {
        username: 'manager',
        email: 'manager@example.com',
        salt: generateSalt(),
        role: 'manager',
        createdAt: new Date(),
        updatedAt: new Date(),
        lastLogin: new Date(),
        isActive: true
      },
      {
        username: 'user',
        email: 'user@example.com',
        salt: generateSalt(),
        role: 'user',
        createdAt: new Date(),
        updatedAt: new Date(),
        lastLogin: new Date(),
        isActive: true
      },
      {
        username: 'inactive_user',
        email: 'inactive@example.com',
        salt: generateSalt(),
        role: 'user',
        createdAt: new Date(),
        updatedAt: new Date(),
        lastLogin: new Date('2023-01-01'),
        isActive: false
      }
    ];
    
    // 为用户设置密码
    users.forEach(user => {
      if (user.username === 'admin') {
        user.passwordHash = hashPassword('62782313', user.salt);
      } else {
        user.passwordHash = hashPassword('62798001', user.salt);
      }
    });
    
    // 插入商户数据
    const merchantResult = await merchantsCollection.insertMany(merchants);
    console.log(`已插入 ${merchantResult.insertedCount} 条商户数据`);
    
    // 插入用户数据
    const userResult = await usersCollection.insertMany(users);
    console.log(`已插入 ${userResult.insertedCount} 条用户数据`);
    
    console.log('测试数据插入完成！');
    console.log('\n用户登录信息:');
    console.log('管理员: admin@example.com / 62782313');
    console.log('经理: manager@example.com / 62798001');
    console.log('普通用户: user@example.com / 62798001');
    
  } catch (error) {
    console.error('插入测试数据时出错:', error);
  } finally {
    // 关闭数据库连接
    await client.close();
    console.log('数据库连接已关闭');
  }
}

// 执行数据插入
insertTestData();