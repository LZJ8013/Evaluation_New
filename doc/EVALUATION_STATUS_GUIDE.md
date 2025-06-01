# 评价状态管理指南

本文档详细说明商户评价系统中三种状态的设计理念、实现逻辑和使用规范。

## 状态概览

商户评价系统采用简化的三状态设计，确保状态清晰、逻辑简单、易于理解：

| 状态 | 英文标识 | 中文显示 | 描述 |
|------|----------|----------|------|
| 已完成 | `completed` | 已完成 | 评价信息已录入且有最终得分 |
| 草稿 | `draft` | 草稿 | 评价信息已录入但尚未完成（无最终得分） |
| 待评价 | `pending` | 待评价 | 商户尚未开始评价录入 |

## 状态判断逻辑

### 1. 数据源
- **商户数据**: 来自 `/api/merchants` 接口，包含所有注册商户
- **评价数据**: 来自 `/api/evaluations/entries` 接口，包含特定批次的评价录入记录

### 2. 状态判断规则

```typescript
// 状态判断伪代码
function determineStatus(merchant, evaluationEntry) {
  if (!evaluationEntry) {
    // 没有评价录入记录
    return 'pending';
  }
  
  if (evaluationEntry.finalScore !== undefined && evaluationEntry.finalScore !== null) {
    // 有评价记录且有最终得分
    return 'completed';
  }
  
  // 有评价记录但无最终得分
  return 'draft';
}
```

### 3. 实现细节

#### 数据关联
- 通过 `merchantNumber` 字段关联商户和评价记录
- 使用 Map 数据结构提高查询效率
- 支持一个商户在同一批次中只有一条评价记录

#### 状态计算
```typescript
// 实际实现代码片段
const evaluatedMap = new Map();
entries.forEach((entry: any) => {
  evaluatedMap.set(entry.merchantNumber, {
    score: entry.finalScore,
    evaluationDate: entry.entryInfo?.entryDate ? new Date(entry.entryInfo.entryDate).toLocaleDateString() : '',
    status: entry.finalScore !== undefined && entry.finalScore !== null ? 'completed' : 'draft',
    entryId: entry.entryId
  });
});
```

## 统计规则

### 1. 基础统计
- **总商户数**: 系统中所有注册商户的数量
- **已评价商户数**: 状态为 `completed` 或 `draft` 的商户数量
- **未评价商户数**: 状态为 `pending` 的商户数量

### 2. 进度计算
- **完成进度**: `已评价商户数 / 总商户数 × 100%`
- **平均分计算**: 仅基于状态为 `completed` 的商户的最终得分

### 3. 统计实现
```typescript
// 统计计算逻辑
const evaluatedMerchantNumbers = new Set(entries.map(entry => entry.merchantNumber));
const evaluatedCount = evaluatedMerchantNumbers.size;
const totalCount = allMerchants.data?.length || 0;
const unevaluatedCount = totalCount - evaluatedCount;

const completedEntries = entries.filter(entry => entry.status === 'completed');
const averageScore = completedEntries.length > 0 
  ? completedEntries.reduce((sum, entry) => sum + (entry.finalScore || 0), 0) / completedEntries.length
  : 0;
```

## 页面显示规则

### 1. 批次卡片
- 显示已评价和未评价商户数量
- 提供"已评价"和"未评价"按钮快速切换视图
- 显示完成进度条

### 2. 统计信息面板
显示四个关键指标：
- 总商户数
- 已评价数
- 未评价数  
- 平均分（仅基于已完成的评价）

### 3. 商户列表
#### 已评价标签页
- 显示所有状态为 `completed` 或 `draft` 的商户
- 包含评价得分、评价日期、状态标签
- 提供编辑和查看详情功能

#### 未评价标签页
- 显示所有状态为 `pending` 的商户
- 提供"开始评价"按钮
- 显示"待评价"状态标签

## 状态流转

### 1. 正常流程
```
pending → draft → completed
```

### 2. 状态变更触发条件
- `pending` → `draft`: 创建评价录入记录
- `draft` → `completed`: 填入最终得分
- `completed` → `draft`: 清除最终得分（编辑时）

### 3. 不可逆操作
- 删除评价记录会将状态从 `draft`/`completed` 回退到 `pending`
- 批次锁定后，状态不可再变更

## 技术实现

### 1. 前端组件
- **文件**: `src/app/admin/evaluations/page.tsx`
- **状态管理**: React useState hooks
- **数据获取**: fetch API 调用

### 2. API 接口
- **商户列表**: `GET /api/merchants`
- **评价记录**: `GET /api/evaluations/entries?batchId={id}`
- **批次统计**: 前端计算，无专门接口

### 3. 数据结构
```typescript
interface MerchantEvaluation {
  merchantNumber: string;
  merchantName: string;
  industry: string;
  score?: number;
  evaluationDate?: string;
  status: 'completed' | 'draft' | 'pending';
  entryId?: string;
}
```

## 最佳实践

### 1. 状态一致性
- 确保前端显示状态与后端数据状态一致
- 定期刷新数据以获取最新状态
- 使用乐观更新提升用户体验

### 2. 性能优化
- 使用 Map 数据结构提高查询效率
- 避免重复的 API 调用
- 合理使用缓存机制

### 3. 用户体验
- 提供清晰的状态标识
- 支持快速筛选和切换视图
- 显示实时的统计信息

## 故障排查

### 1. 常见问题
- **状态显示错误**: 检查 `merchantNumber` 字段是否正确关联
- **统计数据不准确**: 验证 API 返回的数据格式和字段
- **状态不更新**: 确认评价记录的 `finalScore` 字段是否正确设置

### 2. 调试方法
- 查看浏览器控制台的调试日志
- 检查 API 响应数据格式
- 验证状态判断逻辑

### 3. 日志输出
系统在关键位置输出调试信息：
```javascript
console.log('=== 评价管理页面 - 数据关联调试信息 ===');
console.log('批次ID:', batchId);
console.log('评价条目数组:', entries);
console.log('evaluatedMap 映射结果:', Array.from(evaluatedMap.entries()));
```

---

**维护说明**: 本文档应随着系统功能演进及时更新，确保状态管理规则的准确性和完整性。