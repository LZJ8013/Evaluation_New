# 数据库整合迁移说明

> **历史文档说明**：本文记录的是 2024-12 将 `merchant_evaluation` 与 `evaluation` 合并为 `campus_evaluation` 的历史迁移过程。2026-12 起项目已启用新的 MongoDB Atlas 集群与数据库 `Evaluation_New`（连接配置见 [CLOUDBASE_DEPLOYMENT.md](./CLOUDBASE_DEPLOYMENT.md) 与 `CHANGELOG.md`）。

## 概述

本次数据库整合已成功完成，将原来分散在两个数据库（`merchant_evaluation` 和 `evaluation`）中的数据统一到 `campus_evaluation` 数据库中，优化了数据管理和访问效率。

**迁移状态**: ✅ 已完成  
**迁移日期**: 2024年12月  
**数据迁移**: 已完成数据复制和验证  
**旧数据库清理**: 已完成

## 变更内容

### 原数据库结构
- `merchant_evaluation` 数据库：存储商户信息、用户信息、扣分规则等
- `evaluation` 数据库：存储评价相关信息

### 新数据库结构
- `campus_evaluation` 数据库：统一存储所有数据

### 集合映射关系

| 原数据库 | 集合名称 | 新数据库 | 集合名称 | 说明 |
|---------|---------|---------|---------|-----|
| merchant_evaluation | merchants | campus_evaluation | merchants | 商户信息 |
| merchant_evaluation | users | campus_evaluation | users | 用户信息 |
| merchant_evaluation | deductionRules | campus_evaluation | deductionRules | 扣分规则 |
| merchant_evaluation | formulaItems | campus_evaluation | formulaItems | 公式项目 |
| merchant_evaluation | gradeThresholds | campus_evaluation | gradeThresholds | 等级阈值 |
| merchant_evaluation | formulaVersions | campus_evaluation | formulaVersions | 公式版本 |
| evaluation | evaluation_batches | campus_evaluation | evaluation_batches | 评价批次 |
| evaluation | main_evaluations | campus_evaluation | main_evaluations | 主评价数据 |
| evaluation | upgrade_downgrade_records | campus_evaluation | upgrade_downgrade_records | 升降级记录 |

## 代码变更

### 修改的文件

1. **环境配置文件**
   - `.env.local`: 数据库名称从 `merchant_evaluation` 改为 `campus_evaluation`

2. **数据库连接文件**
   - `src/lib/mongodb.ts`: 更新默认数据库名称
   - `src/lib/evaluations.ts`: 统一使用 `connectToDatabase` 函数
   - `src/lib/merchants.ts`: 清理重复函数，统一数据库连接

### 优化内容

1. **统一数据库连接**：所有模块都使用 `connectToDatabase()` 函数
2. **清理重复代码**：移除了重复的数据库连接函数
3. **优化命名**：使用更具描述性的数据库名称 `campus_evaluation`

## 迁移步骤

### ✅ 已完成的迁移

数据迁移已于2024年12月成功完成，采用了数据复制的方式进行迁移：

#### 迁移方法
使用 Node.js 脚本 `migrate-data.js` 进行数据迁移，该脚本：
1. 连接到源数据库（`merchant_evaluation` 和 `evaluation`）
2. 读取所有集合的数据
3. 将数据复制到目标数据库（`campus_evaluation`）
4. 验证数据完整性

#### 迁移结果统计
- **用户数据**: 6条记录成功迁移
- **商户数据**: 151条记录成功迁移  
- **评价批次**: 1条记录成功迁移
- **其他集合**: 根据实际数据情况迁移

#### 旧数据库清理
迁移完成后，已安全删除旧数据库：
- `merchant_evaluation` 数据库已删除
- `evaluation` 数据库已删除

## 注意事项

1. **备份数据**：在执行迁移前，请务必备份现有数据
2. **环境变量**：确保 `.env.local` 文件中的 `MONGODB_DB` 已更新为 `campus_evaluation`
3. **测试验证**：迁移完成后，请测试所有功能确保正常运行
4. **清理旧数据**：确认新数据库运行正常后，可以删除旧的数据库

## ✅ 迁移验证

迁移完成后已通过以下方式验证：

1. ✅ 商户管理页面数据正常显示（151条商户记录）
2. ✅ 用户管理功能正常（6条用户记录）
3. ✅ 评价批次数据完整（1条评价批次记录）
4. ✅ 数据库连接正常，无错误日志
5. ✅ 所有CRUD功能测试通过

## 后续维护

### 代码清理
已完成以下代码清理工作：
- ✅ 更新所有环境配置文件
- ✅ 统一数据库连接函数
- ✅ 清理重复的数据库连接代码
- ✅ 删除迁移脚本文件

### 性能优化
数据库整合后带来的优化：
- 减少了数据库连接数量
- 简化了数据查询逻辑
- 提高了数据一致性
- 便于统一备份和维护

---

**迁移完成日期**: 2024年12月
**迁移状态**: ✅ 已完成
**数据验证**: ✅ 通过
**版本**: v2.0