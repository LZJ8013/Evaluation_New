import { MongoClient, Db, Collection, ObjectId } from 'mongodb'
import { 
  SpecialScoreEntry, 
  CreateSpecialScoreEntryInput, 
  UpdateSpecialScoreEntryInput,
  SpecialScoreEntryQuery,
  SpecialScoreEntryStats
} from '@/models/special-score-entry'
import { resolveEvaluationYear } from './evaluation-year'

let client: MongoClient | undefined
let db: Db | undefined

async function connectToDatabase(): Promise<Db> {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error('请在环境变量中设置MONGODB_URI')
  }
  const dbName = process.env.MONGODB_DB || 'campus_evaluation'

  if (!client) {
    client = new MongoClient(uri)
    await client.connect()
  }
  if (!db) {
    db = client.db(dbName)
  }
  return db
}

export async function getSpecialScoreEntriesCollection(): Promise<Collection<SpecialScoreEntry>> {
  const database = await connectToDatabase()
  return database.collection<SpecialScoreEntry>('evaluation_specialScore')
}

// 生成录入编号
export function generateSpecialScoreEntryId(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const timestamp = now.getTime().toString().slice(-6)
  return `SSE${year}${month}${day}${timestamp}`
}

// 创建专项分数录入
export async function createSpecialScoreEntry(input: CreateSpecialScoreEntryInput): Promise<SpecialScoreEntry> {
  const collection = await getSpecialScoreEntriesCollection()
  
  // 计算汇总信息
  const totalDeductionPoints = input.scoreItems
    .filter(item => item.points < 0)
    .reduce((sum, item) => sum + Math.abs(item.points), 0)
  
  const totalBonusPoints = input.scoreItems
    .filter(item => item.points > 0)
    .reduce((sum, item) => sum + item.points, 0)
  
  const netPoints = totalBonusPoints - totalDeductionPoints

  // 解析考核年度：优先取批次年度，其次从评价周期文本解析，最后回退到当前年份
  const periodYearMatch = String(input.evaluationPeriod || '').match(/(?:19|20)\d{2}/)
  const year =
    (await resolveEvaluationYear(input.batchId)) ??
    (periodYearMatch ? Number(periodYearMatch[0]) : new Date().getFullYear())
  
  const entry: SpecialScoreEntry = {
    entryId: generateSpecialScoreEntryId(),
    batchId: input.batchId,
    year,
    merchantNumber: input.merchantNumber,
    merchantName: input.merchantName,
    evaluationDate: input.evaluationDate,
    evaluationPeriod: input.evaluationPeriod,
    scoreItems: input.scoreItems.map(item => ({
      ...item,
      status: 'active' as const
    })),
    totalDeductionPoints,
    totalBonusPoints,
    netPoints,
    status: 'draft',
    entryInfo: {
      entryPerson: input.entryPerson,
      entryDate: new Date()
    },
    remarks: input.remarks,
    createdAt: new Date(),
    updatedAt: new Date()
  }
  
  const result = await collection.insertOne(entry)
  return { ...entry, _id: result.insertedId }
}

// 获取专项分数录入列表
export async function getSpecialScoreEntries(query: SpecialScoreEntryQuery = {}) {
  const collection = await getSpecialScoreEntriesCollection()
  
  const filter: any = {}
  
  if (query.batchId) filter.batchId = query.batchId
  if (query.year !== undefined) filter.year = query.year
  if (query.semester) filter.semester = query.semester
  if (query.merchantNumber) filter.merchantNumber = { $regex: query.merchantNumber, $options: 'i' }
  if (query.merchantName) filter.merchantName = { $regex: query.merchantName, $options: 'i' }
  if (query.status) filter.status = query.status
  if (query.entryPerson) filter['entryInfo.entryPerson'] = { $regex: query.entryPerson, $options: 'i' }
  
  if (query.evaluationDateFrom || query.evaluationDateTo) {
    filter.evaluationDate = {}
    if (query.evaluationDateFrom) filter.evaluationDate.$gte = query.evaluationDateFrom
    if (query.evaluationDateTo) filter.evaluationDate.$lte = query.evaluationDateTo
  }
  
  const page = query.page || 1
  const limit = query.limit || 20
  const skip = (page - 1) * limit
  
  const [entries, total] = await Promise.all([
    collection.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments(filter)
  ])
  
  return {
    entries,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit)
  }
}

// 根据ID获取专项分数录入
export async function getSpecialScoreEntryById(id: string): Promise<SpecialScoreEntry | null> {
  const collection = await getSpecialScoreEntriesCollection()
  
  try {
    // 尝试使用 ObjectId 查询
    const entry = await collection.findOne({ _id: new ObjectId(id) })
    if (entry) return entry
  } catch (error) {
    // 如果 ObjectId 转换失败，忽略错误
  }
  
  // 使用 entryId 查询
  return await collection.findOne({ entryId: id })
}

// 更新专项分数录入
export async function updateSpecialScoreEntry(
  id: string, 
  input: UpdateSpecialScoreEntryInput
): Promise<boolean> {
  const collection = await getSpecialScoreEntriesCollection()
  
  const updateData: any = {
    ...input,
    updatedAt: new Date()
  }
  
  if (input.lastModifiedBy) {
    updateData['entryInfo.lastModifiedBy'] = input.lastModifiedBy
    updateData['entryInfo.lastModifiedAt'] = new Date()
  }
  
  // 如果更新了分数项目，重新计算汇总信息
  if (input.scoreItems) {
    const totalDeductionPoints = input.scoreItems
      .filter(item => item.points < 0)
      .reduce((sum, item) => sum + Math.abs(item.points), 0)
    
    const totalBonusPoints = input.scoreItems
      .filter(item => item.points > 0)
      .reduce((sum, item) => sum + item.points, 0)
    
    updateData.totalDeductionPoints = totalDeductionPoints
    updateData.totalBonusPoints = totalBonusPoints
    updateData.netPoints = totalBonusPoints - totalDeductionPoints
  }
  
  try {
    // 尝试使用 ObjectId 更新
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    )
    if (result.modifiedCount > 0) return true
  } catch (error) {
    // 如果 ObjectId 转换失败，忽略错误
  }
  
  // 使用 entryId 更新
  const result = await collection.updateOne(
    { entryId: id },
    { $set: updateData }
  )
  
  return result.modifiedCount > 0
}

// 删除专项分数录入
export async function deleteSpecialScoreEntry(id: string): Promise<boolean> {
  const collection = await getSpecialScoreEntriesCollection()
  
  try {
    // 尝试使用 ObjectId 删除
    const result = await collection.deleteOne({ _id: new ObjectId(id) })
    if (result.deletedCount > 0) return true
  } catch (error) {
    // 如果 ObjectId 转换失败，忽略错误
  }
  
  // 使用 entryId 删除
  const result = await collection.deleteOne({ entryId: id })
  return result.deletedCount > 0
}

// 获取专项分数录入统计信息
export async function getSpecialScoreEntryStats(batchId?: string): Promise<SpecialScoreEntryStats> {
  const collection = await getSpecialScoreEntriesCollection()
  
  const filter = batchId ? { batchId } : {}
  
  const pipeline = [
    { $match: filter },
    {
      $group: {
        _id: null,
        totalEntries: { $sum: 1 },
        draftEntries: {
          $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] }
        },
        submittedEntries: {
          $sum: { $cond: [{ $eq: ['$status', 'submitted'] }, 1, 0] }
        },
        reviewedEntries: {
          $sum: { $cond: [{ $eq: ['$status', 'reviewed'] }, 1, 0] }
        },
        approvedEntries: {
          $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
        },
        rejectedEntries: {
          $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
        },
        totalDeductionPoints: { $sum: '$totalDeductionPoints' },
        totalBonusPoints: { $sum: '$totalBonusPoints' },
        averageNetPoints: { $avg: '$netPoints' }
      }
    }
  ]
  
  const result = await collection.aggregate(pipeline).toArray()
  
  if (result.length === 0) {
    return {
      totalEntries: 0,
      draftEntries: 0,
      submittedEntries: 0,
      reviewedEntries: 0,
      approvedEntries: 0,
      rejectedEntries: 0,
      totalDeductionPoints: 0,
      totalBonusPoints: 0,
      averageNetPoints: 0
    }
  }
  
  return result[0] as SpecialScoreEntryStats
}