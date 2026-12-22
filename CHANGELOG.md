# 开发日志

## [1.6.4] - 2026-12-22

### 评价批次补齐与相关页面修复
- 数据库补齐 2025 春/2025 秋/2026 春/2026 秋 四个学期评价批次（原仅 2025 春 1 个）
- 各批次 targetMerchants 按商户 presencePeriods 重新写入：160 / 143 / 135 / 131 家
- 锁定四个学期评分规则并关联对应批次，批次管理显示 4 个“进行中”批次且规则均已锁定
- 新增幂等脚本 `scripts/sync-evaluation-batches.mjs`
- 基本情况录入页增加评价批次选择，默认选中最新批次，并按批次年度+学期加载对应商户名册；录入列表增加“评价批次”列
- 修复旧版 `/admin/evaluations/batches/new` 缺少年度/学期导致创建失败的问题，统一跳转到新版新建批次页
- 修复评价归档页读取批次列表接口结构错误，批次筛选下拉可正常显示 4 个批次

## [1.6.3] - 2026-12-22

### 同事核对结论落库
- 蓝旗营富润德打印店：确认已腾退，商户改为停业、点位停用（2026秋），入驻关系结束于2026秋，2026春快照标记为已停业，异常解除
- 燕博园计算机培训：确认2026年7月新承租商户、2026秋起营业，保留营业，异常解除；具体点位/地址待补充
- 紫10修车确认已腾退不存在、紫20修车为2026秋新增商户，两者独立不合并
- C楼103移动确认已腾退不存在、C楼103四方打印为新增商户，两者独立不合并
- 南区35号翰皇洗衣房与蓝旗营智慧皮具洗衣店确认两个独立商户、位置不同，不合并
- 异常标注全部解除（当前异常待核查 0 个）
- 同步更新 `scripts/lifecycle-history-data.json`

## [1.6.2] - 2026-12-22

### 争议商户确认与异常标注
- 蓝旗营富润德打印店：按营业保留；2026秋评分表未出现（未评分）标注为异常，待核查
- 燕博园计算机培训：确认新增并保留营业；最新商户信息表未列（信息表可能不够新）、点位/地址待补充，标注为异常
- 紫10修车与紫20修车：确认是两个独立商户/点位，不合并，备注更新为已确认
- C楼103-1中国移动与C楼103四方打印：确认原移动撤出、C楼103换项目改为四方打印，属新增商户，不是合并
- 南区35号翰皇洗衣房与蓝旗营智慧皮具洗衣店：确认不同位置、独立商户，不合并
- 商户/点位增加 `anomalies`、`hasAnomaly` 字段；后台“点位管理”新增“异常待核查”统计卡片、红色异常徽标、异常标注区、备注展示及“仅看异常”筛选
- 同步脚本与核对数据 `scripts/lifecycle-history-data.json` 已更新

## [1.6.1] - 2026-12-22

### 生命周期、历史状态与名称核对完善
- 新增 `scripts/sync-lifecycle-history.mjs` 及核对数据 `scripts/lifecycle-history-data.json`，基于 2025春/2025秋/2026春/2026秋 四个学期评分汇总表、0分商户明细、最新商户信息表和各学期商户信息采集表，补齐全部学期历史
- 商户库 `merchants` 增加并写入：`lifecycleStatus`（active/closed/merged）、`openedYear/openedSemester`、`closedYear/closedSemester`、`closedReason`、`presencePeriods`、`aliases`、`canonicalName`、`companyName`；共 185 家（133 家在营、51 家已停业、1 家重复合并）
- 点位库 `locations` 增加并写入：`openedSemester/closedSemester`、`historicalMerchantNumbers`、`presencePeriods`、`majorCategory/minorCategory`、`notes`；共 179 个点位（133 个在用、46 个停用/撤点）
- 入驻关系 `merchant_occupancies` 写入起止学期、`periods`、active/ended 状态，共 186 条（133 条在点、53 条已结束），完整保留同点位换商户、商户搬迁（西区便民洗衣房→西南社区净衣坊）等历史
- 学期快照 `merchant_years` 补齐 2025春/2025秋/2026春/2026秋 共 569 条，2025春原有 155 条更新为规范名称并保留历史叫法
- 通过企业信息核对解决争议：
  - C楼D20-3-5“翰皇洗衣”与“U洗铺洗衣”为同一企业（北京明珠洲际科贸有限公司），统一规范为 U洗铺，历史别名保留翰皇
  - 蓝旗营智慧皮具洗衣店与洗衣店-二为同一企业两个摊位：一店持续营业，二店按最新表停业
  - C楼113卡迪普摄影（北京卡迪普）与 C楼地下摄影（北京清大嘉艺第二分公司）为不同企业/点位，历史都曾叫“咔咔摄影”，已分别规范并保留别名
  - 照澜院图片社/清澜园图文快印经核对更正为北京文玉豪图文制作有限公司第一分公司（照澜院10号图文快印）
  - B-05打印店公司名由误填的尧地农业更正为北京印艺佳美数码印刷科技有限公司（胶印厂）
  - 文化创意园南侧公司名以采集表“北京昀禾源丰文化发展有限公司”为准
  - 艺博纪念品商店与清华大学艺术博物馆艺术商店为同一企业同一点位重复记录，已合并（M25050051→M25050019，保留历史标记 merged）
  - 赛百味→必胜客、独峰书院→肯悦咖啡、鲜果便利店→文体店、休闲长廊电信→水果店、安家小厨→拉瓦萨/泉新高品、建馆清创致远→南联咖啡等均按不同企业/同点位换商户处理
  - 紫10修车与紫20修车、C楼103-1移动与C楼103四方打印因企业/房号不同，按不同点位/商户处理并标注待确认
- 后台“点位管理”页面补充显示启用/停用学期、在点学期、历史入驻企业，并支持按历史商户/企业搜索
- 验证：`npx tsc --noEmit`、`npm run build` 通过；数据库一致性校验无多点位多商户在营冲突

## [1.6.0] - 2026-12-22

### 点位库与商户库分离（年度演变数据梳理）
- 新增 `locations`（点位/房屋库）：一个点位一条稳定记录，包含点位编号 `locationId`、点位键 `locationKey`、名称、地址、楼宇、面积、归口、状态、启用/停用年度、当前在点商户；同地址多摊位（西区市场、蓝旗营2号楼一层、蓝旗营1号楼二层、原澜园超市、西北社区西侧平房、荷清苑二层）按业态细分点位，避免多个商户挤在同一个点位
- 新增 `merchant_occupancies`（商户-点位入驻关系）：记录商户编号、点位编号、起止年度/学期、状态、入驻时名称与单位，支持“点位固定、商户随租约更换”的年度演变追踪；建立 `(merchantNumber, locationId, startYear, startSemester)` 唯一索引
- 商户主体（`merchants`）补充 `locationId`、`canonicalName`、`aliases`；学期快照（`merchant_years`）补充 `locationId`，历史快照保留当时名称
- 商户新增/修改/关闭时自动同步点位库与入驻关系（位置变更自动结束旧点位关系并建立新关系；关闭时结束入驻并刷新点位状态）
- 名称规范化：对跨批次/新旧表中同一商户或同一点位的不同叫法统一主名称并保留别名，如
  - 蓝旗营智慧皮具洗衣店（原翰洗衣1/2、汉诺洗衣、翰皇、蓝旗营洗衣店）
  - 蓝旗营蔷薇林美容店（原再青椿）
  - 蓝旗营迎彩艺术培训（原五道口小美院）
  - 蓝旗营艺术培训-春畦（原蓝旗营钢琴培训）
  - 医学楼天伦佳印打印店（原医学楼文印/医学楼复印室）
  - C楼地下一层福奈特干洗店、清华园文化创意园门口B-05打印店、生物医学馆打印店、荷清苑二层保健养生馆、观畴园地下书店、蒙楼咖啡新学堂店（原国际交流中心咖啡）、生物医学馆咖啡厅、C楼一层打印店、C楼113卡迪普摄影、C楼地下一层格格快剪、C楼一层美发等
- 迁移脚本 `scripts/migrate-locations-occupancies.mjs`（幂等）：生成 155 个点位与 155 条入驻关系，更新全部商户/快照点位关联与规范名称
- 新增点位接口 `/api/locations`、`/api/locations/[id]`（列表/详情含入驻历史、新建、更新、软关闭）
- 新增后台“点位管理”页面 `/admin/locations`：展示点位编号、地址、在用/停用状态、当前商户与历史入驻记录，可搜索筛选；管理后台导航新增入口
- 验证：`npx tsc --noEmit`、`npm run build` 通过；本地验证点位列表/详情、商户学期名册关联；155 家商户与 155 个点位一一对应

## [1.5.0] - 2026-12-22

### 评价批次管理梳理与完善（按 2025/2026 年度 + 春秋学期）
- 批次唯一性：同一“考核年度 + 学期”只允许一个批次，`evaluation_batches` 建立 `(year, semester)` 与 `batchId` 唯一索引；批次编号稳定为 `BATCH_{year}_{SPRING|AUTUMN}`，兼容存量 `BATCH_2025_352084`
- 批次接口完善：
  - `GET /api/evaluations/batches` 默认附带统计摘要（名册商户、已评价/未评价、已完成算分、平均分、等级分布、规则锁定状态、归档数），支持按 `year/semester/status` 过滤，排序为最新年度优先、同年度秋季在前
  - `POST` 支持自动生成批次名称，`evaluator/endDate` 改为可选，学期必须明确为春季/秋季，重复学期返回 409
  - `PUT` 支持修改名称、评价员、起止日期、描述与状态；禁止修改所属年度/学期/批次编号；状态仅允许 `draft → active → completed`，开始评价锁定该学期规则，结束评价自动归档
  - `GET/PUT/DELETE` 同时兼容批次 `_id` 与批次编号；删除校验补齐录入、分值、专项分等关联数据
- 批次列表页重构：新增年度/学期/状态筛选与“新建批次”入口；卡片展示名册/已评价/未评价/平均分、完成进度、规则锁定与归档状态；支持查看详情、编辑、开始评价、结束并归档、查看归档、删除草稿；点击卡片进入批次详情
- 批次详情页：按批次所属年度+学期名册展示已评价/未评价商户（不再拉全量实时商户），统计与明细一致；已归档批次只读，不再提供编辑/算分入口；名册为空时提示前往商户管理导入
- 新建/编辑批次页：修复学期值 `fall` 误用为 `autumn`、移除不支持的“已取消”状态；新建页自动生成名称并检测重复学期与规则状态；编辑页年度/学期只读，草稿→开始评价→结束归档有明确确认提示，已归档只读
- 评价录入与算分衔接：从批次详情进入录入时按该批次学期名册加载商户并写入所选批次；算分页按批次年度+学期读取规则与录入（修复秋季批次误用春季规则的问题）
- 归档逻辑按学期隔离：商户快照、评分结果、评分标准与专项分均按当前学期过滤，避免同年度春秋两季数据串用
- 验证：`npx tsc --noEmit` 通过；本地 API 验证批次创建/重复校验/编辑/周期保护/状态流转/删除；2025 春季统计为名册 155、已评价 2、未评价 153；相关页面均返回 200

## [1.4.1] - 2026-12-22

### 商户名册与评价录入升级为“年度 + 学期”周期
- `merchant_years` 增加 `semester` 字段，唯一索引改为 `(merchantNumber, year, semester)`，同一商户同一年春秋两季名册互不覆盖；存量 2025 数据迁移为 `spring`
- `evaluation_entries` 增加 `semester`，录入时按批次解析“年度+学期”，校验并冻结对应学期商户快照；批次归档冻结/归档快照也按学期过滤
- 商户主体/新建/修改/关闭/CSV 导入均支持指定年度+学期；导入不删除历史，按 `(年度, 学期)` 写入独立快照
- 商户目录页面新增视图切换：默认“实时现状（最新）”，可切换查看 2025 春/秋、2026 春/秋历史快照（只读提示）；数据大屏仍读实时主体
- 新增迁移脚本 `scripts/migrate-merchant-period.mjs` 并已执行：155 条 2025 商户快照归入 2025 春季，重建索引
- 已验证：实时 155 家；2025 春季 155 家；2025 秋季/2026 春秋为空待导入；新建 2026 秋季商户只出现在 2026 秋季名册，不影响其他学期；录入/批次按学期隔离

## [1.4.0] - 2026-12-22

### 评分规则升级为“年度 + 学期”周期
- `scoring_standards` 唯一键由 `year` 改为 `(year, semester)`，支持春季 `spring` / 秋季 `autumn` 两套规则同年度独立存在与锁定
- 规则增加 `calculatorVersion` 字段：`v2025`（2025 春/秋、2026 春沿用）与 `v2026-autumn`（2026 秋新规则）
- 批次开始评价时按 `(批次年度, 批次学期)` 锁定对应学期规则，锁定互不影响；归档与算分均按年度+学期取标准
- 商户年度分值 `evaluation_scores` 增加 `semester`，唯一键改为 `(merchantNumber, year, semester)`；批次归档记录同步带学期
- 系统设置“年度/学期评价规则”页面支持选择/新建年度学期规则（复制现有规则到新年度学期），草稿可编辑、锁定后只读
- 迁移脚本 `scripts/migrate-period-rules.mjs` 已执行：存量 2025 规则归入 2025 春季，补齐 2025 秋季、2026 春季（沿用 2025 规则）与 2026 秋季（新规则）草稿

### 2026 秋季新评分计算器（v2026-autumn）
- 新增算法文件 `2026-autumn.json` 与计算器 `src/lib/scoring/calculators/v2026-autumn.ts`，支持 2026 秋季 16% / 5% / 79% 体系：
  - 企业实力 16：资本情况 5（支持实缴字段）+ 经营年限 3 + 商业品牌 3（直接评分）+ 企业类型 4 + 社保 1（取消管理规范）
  - 硬件设施 5：经营面积 2 + 配套服务 3（取消基础投入）
  - 运营情况 79：品类 3 + 时效 1 + 坪效 5 + 满意度 20（清点评×2 + 二级单位折算）+ 投诉扣分（下限 -20）+ 监管问题 50（专业领域处罚/食品安全/商贸秩序，非食品单独折算；取消价格）
  - 7 项加减分；新增责任事故直接评级 E；等级序列 A/B/C/D/E
- 评价录入模型/接口新增可选字段：`totalPaidInCapital`、`paidInCapital`、`brandRatingScore`、`adminPenaltyCount`、`businessOrderScore`、`responsibleAccident`
- 已验证：2026 秋季满分 100 分 A 级、责任事故直接 E、非食品监管折算 50 分、投诉下限 -20、2026 春季仍走 v2025 计算器；学期规则锁定互不影响

## [1.3.0] - 2026-12-18

### 年度评价规则设置与锁定
- 年度评分规则增加状态 `status(draft/locked)`、`lockedAt`、`lockedByBatchId/Name`：草稿状态可编辑，**评价批次开始评价（状态变为 active）时自动锁定该年度规则，锁定后不可再修改**
- 系统设置“评价参数设置”页重做为**年度评价规则**页面（`/admin/evaluations/parameters`）：按年度选择/新建（复制上一年规则到新年度），可视化编辑等级阈值、加减分规则、基准值及三大维度参数，已锁定年度只读并显示锁定批次与时间
- `PUT /api/evaluations/standards` 增加保存校验（满分必须 100、阈值/规则/基准/维度必填等），并拒绝修改已锁定年度
- 批次 API 支持指定评价年度；草稿批次未开始前不锁定规则，开始评价时若该年度没有规则会拒绝开始并提示先配置
- 已为当前进行中的 2025 批次锁定 2025 年度规则（`scripts/init-annual-lock.mjs`）

### 批次结束统一归档
- 新增 `evaluation_archives` 集合与归档接口 `GET /api/evaluations/archives`：批次结束（状态变为 completed）时自动为批次每个商户生成统一归档，包含**商户年度快照、评价录入完整数据、专项加减分记录、商户年度评分与算分明细、主评价/升降级记录、当年评分标准快照**
- 归档同时冻结对应年度商户快照（`snapshotLocked=true, archived=true`），记录批次 `archivedAt/archiveCount`
- 归档后禁止修改该批次评价数据：录入新增/修改/删除、专项分新增/修改/删除、重新算分、批次重新开启/删除均会拦截
- 新增“评价归档备查”页面（`/admin/evaluations/archives`），支持按批次/商户查询并查看完整归档 JSON
- 商户目录（`/api/merchants` 默认及数据大屏“商户目录”）始终读取商户主体实时现状；评价归档与历史年度快照单独留存，改商户现状不影响已归档年度

### 页面巡检
- 逐一检查全部 44 个页面路由均返回 200（前台/登录/商户目录/管理后台/评价批次/参数/归档等）
- 端到端验证：草稿规则可保存 → 开始批次自动锁定 → 锁定后编辑被拒 → 算分保存 → 结束批次归档（归档字段齐全）→ 归档后改录入/重算/重开批次均被拦截 → 商户现状改名不影响归档快照

## [1.2.0] - 2026-12-18

### 商户按年度独立留痕（主体表 + 年度快照混合方案）
- 新增 `merchant_years` 集合（`merchantNumber + year` 唯一）：保存商户每年度的名册与信息快照（名称、分类、位置、面积、证照等）及年度状态（active/closed/pending），支持 `locationKey` 铺位标识追踪同位置换商户
- 商户主体 `merchants` 增加生命周期字段 `lifecycleStatus`、`openedYear`、`closedYear`、`closedReason`、`locationKey`，主体只增不删
- 删除商户改为**软关闭**：标记 `lifecycleStatus=closed`、关闭年度并结束年度在册状态，商户主体与历史年度快照永久保留，不再物理删除
- 创建/更新商户自动维护当前评估年度快照；导入 CSV 改为按商户编号增量 upsert 主体 + 写入目标年度快照，不再覆盖或清空历史数据；旧导入脚本去掉 `deleteMany` 改为增量写入
- 评价录入创建时校验商户在对应年度名册中，并把商户年度快照冻结写入 `evaluation_entries.merchantSnapshot`，`secondaryCategory` 缺省自动取当年快照
- 评分保存成功后锁定对应年度商户快照（`snapshotLocked=true`），防止历史年度信息被误改
- 商户 API 支持年度隔离查询：`GET /api/merchants?year=2025` 返回该年度名册，`?code=xxx&year=2025` 返回该年度快照；无年度参数时保持原有主体查询兼容
- 迁移脚本已执行：155 家存量商户写入 2025 年度快照，2 条存量评价录入冻结商户快照，新增相关索引

### 验证
- 2025 名册 155 家、2026 名册为空（年度不串数据）
- 新建 2026 商户仅出现在 2026 名册，2025 名册不变；改名同步更新 2026 快照；软关闭后主体保留、2026 年度状态为 closed 且历史可查
- `npx tsc --noEmit` 通过

## [1.1.0] - 2026-12-18

### 2025 年度评分公式修复（对照官方 2024-12-01 修订版标准）
- 新增年度算法文件 [2025.json](src/lib/scoring/standards/2025.json) 与统一算分核心 [calculate.ts](src/lib/scoring/calculate.ts)，前后端共用，替换原算分页硬编码公式
- 企业与基础项：注册资金改为按基准封顶计算（非连锁总公司按 0 计）、经营年限按完整年限比例（封顶 6 年）、补充商业品牌（3 分）与社保人数（2 分）、管理规范改为规章制度（连锁 3 / 独立 2，缺项扣分）+ 专业人才（持证 2 / 无培训 1 / 无任命 0，缺项扣分）
- 硬件设施：经营面积按 `室内 + 0.5×室外` 折算；基础投入按 `max(总投入基准, 单位投入基准)×5×折旧系数`（每多一年递减 10%）修正；补充外部设施 3 分
- 运营情况：补充品类 5 分、时效 1 分、外部设施；价格上限修正为 8 分并保留连锁 +2、未标价扣分；坪效增加 0 面积回退；满意度按各渠道满分归一化后加权到 20 分；实现官方投诉扣分公式 `(-3a+2b)/坪效`（下限 -10）；**补齐原缺失的监管问题 26 分**（消防严重/一般、食品安全评估百分比、经营秩序严重/一般）
- 专项项：按官方 8 项重建 2025 减分/加分规则，并实现“降一级/降两级”对最终等级的影响（基础等级 → 按违规降级 → 最终等级）
- 等级阈值修正为官方 A≥90 / B≥75 / C≥60 / D<60，连续小数无等级空洞

### 按年度隔离的数据结构
- 新增 `scoring_standards` 集合（year 唯一），每年一份算法文件；`evaluation_batches`、`evaluation_entries`、`evaluation_specialScore` 增加 `year` 字段并关联当年标准
- 新增 `evaluation_scores` 集合（merchantNumber + year 唯一），保存商户年度总分、各维度得分、原始/最终等级及完整算分明细快照
- score-calculation 页面改为按录入年度加载对应评分标准并展示官方维度；提交时由 `/api/evaluations/scores` 服务端用该年度标准重算并保存年度分值、同步更新录入记录
- 新增接口：`GET /api/evaluations/standards`（按 year/batchId 查询年度标准或年度列表）、`GET/POST /api/evaluations/scores`（年度分值查询/算分保存/预览）
- 新增迁移与验证脚本：`scripts/migrate-year-2025.mjs`（存量数据归入 2025 年度并写入 2025 标准、建索引）、`scripts/verify-2025-scoring.ts`（38 项公式断言）
- 后续新增年度：在 `src/lib/scoring/standards/` 放入 `yyyy.json` 并在 `standards.ts` 注册，创建该年度批次即可自动按年度隔离数据与标准

### 验证
- `npx -y tsx scripts/verify-2025-scoring.ts`：38 项公式断言全部通过
- 本地 API 验证：年度标准查询、预览计算、正式算分保存（年度分值写入 + 录入记录同步）、跨年度缺失标准报错、存量数据 year=2025 全部通过

## [1.0.1] - 2026-12-17

代码审查后的安全与稳定性修复（保留 `ENABLE_LOGIN_AUTH=false`，不启用网页登录验证，便于调试）。

### 修复

- 修复重置密码 / 管理员修改密码后无法登录的问题：密码哈希统一为 bcrypt，登录校验同时兼容历史 HMAC-SHA512 哈希，旧账号登录成功后自动升级为 bcrypt
- 统一密码重置令牌密钥读取顺序为 `NEXTAUTH_SECRET || JWT_SECRET`，避免不同环境密钥不一致
- 移除 JWT 密钥硬编码默认回退值（中间件、auth、忘记/重置密码），密钥缺失时校验失败或返回配置错误
- `/api/admin/env-check` 对敏感环境变量（`MONGODB_URI`、`NEXTAUTH_SECRET`、`JWT_SECRET`）在服务端脱敏，并补充 `JWT_SECRET`、`NEXT_PUBLIC_BASE_URL`、`ENABLE_LOGIN_AUTH` 检查及数据库名文案修正
- 登录 Cookie 在生产环境启用 `secure`；登录、注册、改密、用户列表等接口不再向客户端返回内部错误详情
- 避免账号枚举：登录失败统一提示“邮箱或密码错误”，忘记密码接口将 SMTP 配置校验提前并对存在/不存在的邮箱返回一致提示
- `/api/check-db` 改用全局缓存的 MongoDB 连接并执行 `ping`，不再单独创建连接，也不再返回数据库错误细节

## [1.0.0] - 2026-12-17

时隔约一年半（2025-06 → 2026-12）重启项目开发，开发环境整体切换到 Trae 国内版并换用新一代大模型，项目重新完成国内化部署与上线验证，正式发布 1.0.0。

### 开发环境

- 开发工具：Trae 海外版 → Trae 国内版，模型能力大幅提升，重新梳理并修复了历史遗留的部署与配置问题
- 本地运行环境：Node.js 22.15.0 / npm 10.9.2，`npm run dev` 默认端口 `3000`
- 依赖镜像：新增项目级 `.npmrc`，npm registry 切换为 `https://registry.npmmirror.com` 并启用 `replace-registry-host=always`，本地与云端构建均走国内源

### 部署迁移（Vercel → 腾讯云开发 CloudBase 云托管）

- 移除 Vercel 部署方案（原 `vercel.json` 已删除），改为腾讯云开发 CloudBase **云托管（容器服务）**
- 新增根目录 `Dockerfile`（多阶段构建，Node 20，`output: 'standalone'`）与 `.dockerignore`，容器监听 `0.0.0.0:3000`
- `Dockerfile` 基础镜像默认使用国内可访问的 `docker.m.daocloud.io/library/node:20-slim`，支持 `--build-arg NODE_IMAGE=...` 覆盖
- 修复 `next.config.js` 末尾重复 `module.exports` 覆盖 `standalone` 等配置的问题
- 数据库连接改为请求时懒加载，构建阶段不再校验 `MONGODB_URI`，无环境变量也可正常构建
- 线上环境：CloudBase 环境 `sporting-rattlesnake-d7a3d30a759`（上海），服务 `evaluation-new`
- 公网访问地址：`https://evaluation-new-367644-14-1528764400.sh.run.tcloudbase.com`

### 数据库

- 原 MongoDB Atlas 集群 `evaluationcluster.zoylzwg.mongodb.net` 已失效（域名 NXDOMAIN），无法连接
- 新建 MongoDB Atlas 集群 `cluster0.8tcvm2j.mongodb.net`，数据库名 `Evaluation_New`，已恢复业务数据：
  - `merchants` 155 条、`users` 4 条、`evaluation_batches` 1 条、`evaluation_entries` 2 条、`evaluation_specialScore` 3 条
  - 参数集合：`params_formulaItems` 11 条、`params_deductionRules` 11 条、`params_gradeThresholds` 5 条
- Atlas **Network Access** 添加 `0.0.0.0/0`（备注 `CloudBase cloudrun access`），放通云托管出口访问
- 本地 `.env.local` 与 CloudBase 环境变量同步更新 `MONGODB_URI`、`MONGODB_DB=Evaluation_New`

### CloudBase 环境变量

已在云托管服务中配置：`MONGODB_URI`、`MONGODB_DB`、`NODE_ENV=production`、`NEXTAUTH_SECRET`、`JWT_SECRET`、`NEXTAUTH_URL`、`NEXT_PUBLIC_BASE_URL`、`ENABLE_LOGIN_AUTH=false`（密钥随机生成，仅保存在环境变量中）。

### 验证结果

- 本地：`/api/check-db` 返回 `All checks passed`，`/login`、`/`、`/api/merchants` 均正常
- 线上：CloudBase 版本 `evaluation-new-005` 正常，`/api/check-db` 数据库连接成功，商户数据接口返回正常

### 文档与项目整理

- 重写 [CLOUDBASE_DEPLOYMENT.md](./CLOUDBASE_DEPLOYMENT.md) 为完整的 CloudBase 云托管部署教程（含控制台步骤、环境变量、常见问题）
- 更新 [ARCHITECTURE.md](./ARCHITECTURE.md) 的项目结构与部署配置说明，同步 [README.md](./README.md) 技术栈与文档链接
- 重写 `scripts/README.md`，与现有数据维护脚本保持一致
- 清理无用文件：仓库中的 `.DS_Store`、旧 Webify 构建日志 `doc/webify-build-log_*.txt`、未使用的 Next.js 模板 SVG（`public/*.svg`，保留 `public/.gitkeep` 占位）、临时测试脚本 `scripts/test-update-merchant.js`

## [0.1.5] - 2026-12-17

- 更新 CloudBase 云托管部署教程
- 版本号由 0.1.4 升级至 0.1.5

## [0.1.4] - 2026-12-17

- 部署方式由 Vercel 切换为腾讯云开发 CloudBase 云托管（新增 `Dockerfile`、`.dockerignore`）
- 移除静态托管插件配置与 `vercel.json`
- 修复 `next.config.js` 配置覆盖问题与数据库连接懒加载
- 项目更名为 `Evaluation_New`（仓库 `github.com:LZJ8013/Evaluation_New`）

## [2.0] - 2024-12

- 数据库整合：`merchant_evaluation` 与 `evaluation` 合并为 `campus_evaluation`（见 [DATABASE_MIGRATION.md](./DATABASE_MIGRATION.md)）
- 评价状态三态管理（completed / draft / pending）与商户编号规则完善
