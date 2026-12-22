# 数据维护脚本

本目录为一次性的历史数据维护 / 迁移脚本，运行前请**先备份数据库**。

## 使用前提

- 脚本通过 `dotenv` 读取项目根目录 `.env.local` 中的 `MONGODB_URI` 和 `MONGODB_DB`
- 在项目根目录执行：`node scripts/<脚本名>.js`

## 脚本说明

| 脚本 | 作用 |
| --- | --- |
| `import-merchants.js` | 导入示例商户数据 |
| `import-csv-merchants.js` | 从 `doc/merchants-list.csv` 导入商户 |
| `generate-merchant-numbers.js` | 为存量商户生成统一编号 `merchantNumber` |
| `fix-null-merchant-codes.js` | 修复 `merchantCode` 为 null 的商户记录 |
| `remove-merchant-code-fields.js` | 删除集合中废弃的 `merchantCode` 字段 |
| `fix-food-involvement.js` | 按经营范围推断并补全 `foodInvolvement` 字段 |
| `migrate-merchant-categories.js` | 为存量商户补充一级 / 二级分类 |
| `migrate-merchant-id-consolidation.js` | 将 `merchantId` 统一为 `merchantNumber`，移除重复字段 |
| `migrate-special-score-entries.js` | 将 `specialScoreEntries` 集合重命名为 `evaluation_specialScore` |
| `remove-service-type-data.js` | 清理已废弃的 `serviceType` 相关数据 |
| `update-missing-fields.js` | 补全商户记录缺失字段 |

| 脚本 | 说明 |
| --- | --- |
| `migrate-year-2025.mjs` | 写入 2025 年度评分标准，把存量批次/录入/加减分/参数数据归入 2025 年度，生成 155 家商户 2025 年度快照并为存量录入补齐商户快照、创建年度索引（幂等，可重复执行） |
| `verify-2025-scoring.ts` | 2025 年度评分公式验证（`npx -y tsx scripts/verify-2025-scoring.ts`，38 项断言） |
| `init-annual-lock.mjs` | 为已处于进行中/已完成的批次锁定对应年度评分规则，并创建 `evaluation_archives` 归档索引（幂等） |
| `migrate-period-rules.mjs` | 将规则/分值迁移到“年度+学期”周期，补齐 2025 秋、2026 春/秋规则草稿并重建索引（幂等） |
| `migrate-merchant-period.mjs` | 商户学期名册迁移：`merchant_years` 增加 `semester`、存量归入春季、重建 `(merchantNumber,year,semester)` 唯一索引 |
| `migrate-locations-occupancies.mjs` | 点位库与入驻关系迁移：新建 `locations`（点位/房屋库）和 `merchant_occupancies`（商户-点位入驻关系），商户/快照关联 `locationId`，统一已知商户别名并规范化主名称（幂等） |
| `sync-lifecycle-history.mjs` | 生命周期与历史状态同步：读取 `lifecycle-history-data.json`（由四个学期评分汇总表、0分商户明细、最新商户信息表和各学期商户信息采集表核对生成），补齐 2025春/2025秋/2026春/2026秋 商户快照，更新点位启用/停用学期、当前/历史商户，商户规范名称/企业名称/别名、active/closed/merged 生命周期与首末学期，以及商户-点位入驻关系的起止学期和出现学期（幂等） |

> 除 `migrate-year-2025.mjs` 外，以上脚本均为历史一次性脚本，仅用于旧数据修复；新环境的数据已迁移完成，日常业务无需执行。
