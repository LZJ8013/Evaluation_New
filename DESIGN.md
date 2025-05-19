# 商户评估系统 - 程序设计文档

---

## 1. 项目概述

商户评估系统致力于为商贸项目提供高效、科学的商户质量管理与评估平台。系统涵盖商户基础信息、评价信息、评价规则与用户权限等核心模块，采用Next.js与MongoDB技术栈，支持直观的前端界面与强大的后端服务。

---

## 2. 技术栈

- **前端框架**：Next.js 15.3.1（基于 React 19.0.0）
- **UI 组件**：Shadcn UI + Tailwind CSS
- **数据可视化**：Chart.js
- **数据库**：MongoDB 6.16.0
- **认证机制**：JWT（jsonwebtoken）
- **API 设计**：Next.js API Routes
- **部署平台**：Vercel

---

## 3. 系统架构

系统采用 Next.js App Router 架构，结合服务器组件与客户端组件：
- **服务器组件**：负责数据获取、认证、业务逻辑处理
- **客户端组件**：负责用户交互、状态管理
- **API Routes**：提供 RESTful API 接口
- **数据库连接**：采用连接池优化访问性能

---

## 4. 功能模块设计

### 4.1 商户基础信息管理

#### 4.1.1 数据模型

```typescript
// 商户模型
export interface Merchant {
  _id?: string;
  name: string;             // 商户名称
  licenseNumber: string;    // 营业执照号
  establishDate: Date;      // 成立日期
  address: string;          // 地址
  contactPerson: string;    // 联系人
  contactPhone: string;     // 联系电话
  email?: string;           // 电子邮件
  category: string;         // 商户类别
  subcategory?: string;     // 子类别
  size: 'small' | 'medium' | 'large'; // 规模
  region: string;           // 所在区域
  description?: string;     // 描述
  status: 'active' | 'suspended' | 'closed'; // 状态
  hasFood: boolean;         // 是否含食品经营（true为含食品，false为不含食品）
  foodCategory?: string;    // 食品类别（仅当hasFood为true时填写）
  rating?: number;          // 评分（1-5）
  lastEvaluationDate?: Date; // 最后评估日期
  createdAt: Date;          // 创建时间
  updatedAt: Date;          // 更新时间
}
```

#### 4.1.2 功能模块

- 商户列表（分页、排序、筛选）
- 商户详情查看
- 商户信息增删改
- 商户多条件搜索
- 数据批量导入/导出

### 4.2 评价信息录入管理

#### 4.2.1 数据模型

```typescript
// 满意度评价模型
export interface Evaluation {
  _id?: string;
  merchantId: string;       // 关联商户ID
  evaluatorId: string;      // 评价人员ID
  date: Date;               // 评价日期
  satisfaction: {
    service: number;         // 服务满意度（1-5）
    product: number;         // 产品满意度（1-5）
    environment: number;     // 环境满意度（1-5）
    value: number;           // 性价比满意度（1-5）
    overall: number;         // 总体满意度（1-5）
  };
  foodCategories?: {
    hygiene: number;         // 卫生状况（1-5）
    freshness: number;       // 食材新鲜度（1-5）
    taste: number;           // 口味（1-5）
    presentation: number;    // 食品外观（1-5）
    safety: number;          // 食品安全（1-5）
  };
  comments?: string;         // 评价备注
  photos?: string[];         // 评价照片URL
  createdAt: Date;           // 创建时间
  updatedAt: Date;           // 更新时间
}

// 检查问题模型
export interface Issue {
  _id?: string;
  merchantId: string;       // 关联商户ID
  inspectorId: string;      // 检查人员ID
  date: Date;               // 检查日期
  category: string;         // 问题类别
  description: string;      // 问题描述
  severity: 'low' | 'medium' | 'high' | 'critical'; // 严重程度
  evidence?: string[];      // 证据（图片/文件）
  deadline?: Date;          // 整改期限
  status: 'open' | 'in_progress' | 'resolved' | 'verified'; // 问题状态
  resolution?: string;      // 解决方案
  verifiedBy?: string;      // 验证人员ID
  verificationDate?: Date;  // 验证日期
  isFoodSafety?: boolean;   // 是否为食品安全问题（true为食品安全问题）
  foodSafetyLevel?: 'minor' | 'major' | 'critical'; // 食品安全问题级别（仅当isFoodSafety为true时填写）
  createdAt: Date;          // 创建时间
  updatedAt: Date;          // 更新时间
}

// 投诉记录模型
export interface Complaint {
  _id?: string;
  merchantId: string;       // 关联商户ID
  customerId?: string;      // 投诉客户ID/信息
  receiverId: string;       // 接收投诉的人员ID
  date: Date;               // 投诉日期
  category: string;         // 投诉类别
  description: string;      // 投诉描述
  severity: 'low' | 'medium' | 'high'; // 严重程度
  evidence?: string[];      // 证据（图片/文件）
  response?: string;        // 商户回应
  resolution?: string;      // 解决方案
  status: 'new' | 'investigating' | 'responded' | 'resolved' | 'closed'; // 投诉状态
  satisfactionWithResolution?: number; // 解决满意度（1-5）
  isFoodRelated?: boolean;  // 是否为食品相关投诉（true为食品相关）
  foodIssueType?: string;   // 食品问题类型（仅当isFoodRelated为true时填写）
  createdAt: Date;          // 创建时间
  updatedAt: Date;          // 更新时间
}
```

#### 4.2.2 功能模块

- **满意度评价表单**：用于录入商户满意度评价
  - 含食品商户评价表单（包含食品特定评分项）
  - 不含食品商户评价表单
- **问题检查表单**：用于记录检查中发现的问题
- **投诉记录表单**：用于记录客户投诉
- **评价历史记录**：查看特定商户的所有评价历史
- **问题跟踪系统**：跟踪问题的整改和验证过程
- **投诉处理流程**：管理投诉从接收到解决的全过程
- **数据可视化**：展示评价、问题和投诉的统计数据

### 4.3 评价规则公式管理

#### 4.3.1 数据模型

```typescript
// 评价规则公式类型
export enum FormulaType {
  STANDARD = 'standard',         // 标准公式（不含食品）
  FOOD_INCLUDED = 'food_included' // 含食品公式
}

// 评价规则公式模型
export interface Formula {
  _id?: string;
  name: string;                 // 公式名称
  description: string;          // 公式描述
  type: FormulaType;            // 公式类型（standard标准/food_included含食品）
  version: string;              // 版本号
  isActive: boolean;            // 是否激活
  createdBy: string;            // 创建者ID
  baseComponents: {
    satisfactionWeight: number; // 满意度权重（0-1）
    issueWeight: number;        // 问题权重（0-1）
    complaintWeight: number;    // 投诉权重（0-1）
    satisfactionComponents: {
      service: number;           // 服务权重（0-1）
      product: number;           // 产品权重（0-1）
      environment: number;       // 环境权重（0-1）
      value: number;             // 性价比权重（0-1）
    };
    issueSeverityWeights: {
      low: number;               // 低（分值）
      medium: number;            // 中（分值）
      high: number;              // 高（分值）
      critical: number;          // 严重（分值）
    };
    complaintSeverityWeights: {
      low: number;               // 低（分值）
      medium: number;            // 中（分值）
      high: number;              // 高（分值）
    };
  };
  foodComponents?: {
    foodSatisfactionWeight: number; // 食品满意度权重（0-1）
    foodSatisfactionComponents: {
      hygiene: number;          // 卫生状况权重（0-1）
      freshness: number;        // 食材新鲜度权重（0-1）
      taste: number;            // 口味权重（0-1）
      presentation: number;     // 食品外观权重（0-1）
      safety: number;           // 食品安全权重（0-1）
    };
    foodSafetyIssueWeights: {
      minor: number;            // 轻微（分值）
      major: number;            // 严重（分值）
      critical: number;         // 危急（分值）
    };
    foodComplaintExtraWeight: number; // 食品相关投诉额外权重（分值）
  };
  bonusFactors?: {
    quickResolution: number;     // 快速解决问题加分（分值）
    customerFeedback: number;    // 积极收集客户反馈加分（分值）
    qualityCertification?: number; // 食品质量认证加分（分值，含食品特有）
  };
  penaltyFactors?: {
    repeatedIssues: number;      // 重复问题减分（分值）
    missedDeadlines: number;     // 错过整改期限减分（分值）
    foodSafetyViolation?: number; // 食品安全违规减分（分值，含食品特有）
  };
  createdAt: Date;              // 创建时间
  updatedAt: Date;              // 更新时间
}

// 评价结果模型
export interface EvaluationResult {
  _id?: string;
  merchantId: string;           // 关联商户ID
  formulaId: string;            // 使用的公式ID
  formulaType: FormulaType;     // 使用的公式类型（standard/food_included）
  calculatedBy: string;         // 计算人员ID
  date: Date;                   // 计算日期
  period: {
    start: Date;                // 评价周期起始
    end: Date;                  // 评价周期结束
  };
  inputData: {
    satisfactionCount: number;  // 满意度评价数量
    issueCount: number;         // 问题数量
    complaintCount: number;     // 投诉数量
    foodRelatedCount?: number;  // 食品相关评价/问题/投诉数量（如适用）
  };
  score: number;                // 最终得分
  breakdown: {
    satisfactionScore: number;  // 满意度得分
    issueScore: number;         // 问题得分
    complaintScore: number;     // 投诉得分
    foodScore?: number;         // 食品相关得分（如适用）
    bonusScore: number;         // 加分
    penaltyScore: number;       // 减分
  };
  rating: 'excellent' | 'good' | 'average' | 'poor' | 'critical'; // 评级
  comments?: string;            // 评语
  recommendations?: string;     // 建议
  createdAt: Date;              // 创建时间
  updatedAt: Date;              // 更新时间
}
```

#### 4.3.2 功能模块

- **公式管理界面**：创建、编辑、删除评价规则公式
  - 标准公式（不含食品）管理
  - 含食品公式管理
- **公式版本控制**：管理不同版本的评价规则公式
- **权重调整界面**：可视化调整各项指标的权重
  - 基础指标权重调整
  - 食品特定指标权重调整（适用于含食品公式）
- **公式测试工具**：使用历史数据测试新公式效果
- **评价计算引擎**：根据商户类型自动选择并应用相应公式
- **评价结果展示**：展示计算结果和详细得分明细
- **趋势分析**：分析商户评价结果的历史趋势

#### 4.3.3 评价公式详细说明

---

##### 标准公式（不含食品经营）
**说明：** 适用于不含食品经营的商户。

**公式：**
最终得分 = (满意度得分 × 满意度权重) + (问题得分 × 问题权重) + (投诉得分 × 投诉权重) + 加分 - 减分

- 满意度得分 = (服务得分 × 30% + 产品得分 × 30% + 环境得分 × 20% + 性价比得分 × 20%) / 100
- 问题得分 = 100 - (Σ(问题严重程度权重) / 问题总数)
  - 权重：低(5分)、中(15分)、高(30分)、严重(50分)
- 投诉得分 = 100 - (Σ(投诉严重程度权重) / 投诉总数)
  - 权重：低(10分)、中(25分)、高(40分)
- 加分项：快速解决问题+5分，积极收集客户反馈+3分
- 减分项：重复问题-10分，错过整改期限-15分

**分值：** 满分100分

---

##### 含食品公式
**说明：** 适用于含食品经营的商户。

**公式：**
最终得分 = (基础满意度得分 × 基础满意度权重) + (食品满意度得分 × 食品满意度权重) + (问题得分 × 问题权重) + (投诉得分 × 投诉权重) + 加分 - 减分

- 基础满意度得分 = (服务得分 × 25% + 产品得分 × 25% + 环境得分 × 25% + 性价比得分 × 25%) / 100
- 食品满意度得分 = (卫生状况 × 30% + 食材新鲜度 × 20% + 口味 × 15% + 外观 × 10% + 安全 × 25%) / 100
- 问题得分 = 100 - (Σ(问题严重程度权重) + Σ(食品安全问题权重)) / 问题总数
  - 问题权重同上，食品安全问题额外权重：轻微(+10分)、严重(+25分)、危急(+40分)
- 投诉得分 = 100 - (Σ(投诉严重程度权重) + 食品相关投诉额外权重) / 投诉总数
  - 投诉权重同上，食品相关投诉额外权重：+15分
- 加分项：快速解决问题+5分，积极收集客户反馈+3分，食品质量认证+8分
- 减分项：重复问题-10分，错过整改期限-15分，食品安全违规-30分

**分值：** 满分100分

---

##### 评级标准
**说明：** 根据最终得分划分等级。

**公式：**
- 优秀（Excellent）：90-100分
- 良好（Good）：80-89分
- 一般（Average）：70-79分
- 较差（Poor）：60-69分
- 危急（Critical）：0-59分

**分值：** 评级区间

### 4.4 用户及权限管理

#### 4.4.1 数据模型

```typescript
// 用户角色枚举
export enum UserRole {
  ADMIN = 'admin',            // 系统管理员
  MANAGER = 'manager',        // 部门经理
  EVALUATOR = 'evaluator',    // 评价员
  INSPECTOR = 'inspector',    // 检查员
  COMPLAINT_HANDLER = 'complaint_handler', // 投诉处理员
  FORMULA_DESIGNER = 'formula_designer',   // 公式设计师
  FOOD_INSPECTOR = 'food_inspector',       // 食品安全检查员
  VIEWER = 'viewer'           // 只读用户
}

// 用户模型
export interface User {
  _id?: string;
  username: string;         // 用户名
  email: string;            // 电子邮件
  passwordHash: string;     // 密码哈希值
  salt: string;             // 密码盐值
  role: UserRole;           // 用户角色
  department?: string;      // 所属部门
  permissions?: string[];   // 特定权限列表
  regions?: string[];       // 负责的区域
  merchantCategories?: string[]; // 负责的商户类别
  canEvaluateFood?: boolean; // 是否可以评价食品相关商户（true为可评价）
  foodCertifications?: string[]; // 食品安全相关认证
  createdAt: Date;          // 创建时间
  updatedAt: Date;          // 更新时间
  lastLogin?: Date;         // 最后登录时间
  isActive: boolean;        // 账户是否激活
}

// 权限组模型
export interface PermissionGroup {
  _id?: string;
  name: string;             // 权限组名称
  description: string;      // 权限组描述
  permissions: string[];    // 权限列表
  createdBy: string;        // 创建者ID
  createdAt: Date;          // 创建时间
  updatedAt: Date;          // 更新时间
}
```

#### 4.4.2 功能模块

- **用户管理界面**：创建、编辑、删除用户
- **角色管理**：定义和管理不同的用户角色
- **权限配置**：为角色分配权限
- **权限组管理**：创建和管理权限组
- **区域和类别分配**：为用户分配负责的区域和商户类别
- **食品评价资质管理**：管理用户的食品评价资质和认证
- **登录和认证**：用户登录、JWT认证、密码重置
- **用户活动日志**：记录用户的关键操作

## 5. API 设计

### 5.1 认证 API

- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/logout` - 用户登出
- `POST /api/auth/reset-password` - 密码重置

### 5.2 用户和权限 API

- `GET /api/users` - 获取用户列表
- `GET /api/users/:id` - 获取用户详情
- `POST /api/users` - 创建新用户
- `PUT /api/users/:id` - 更新用户信息
- `DELETE /api/users/:id` - 删除用户
- `GET /api/permissions` - 获取权限列表
- `GET /api/permission-groups` - 获取权限组列表
- `POST /api/permission-groups` - 创建权限组

### 5.3 商户 API

- `GET /api/merchants` - 获取商户列表
- `GET /api/merchants/:id` - 获取商户详情
- `POST /api/merchants` - 创建新商户
- `PUT /api/merchants/:id` - 更新商户信息
- `DELETE /api/merchants/:id` - 删除商户
- `GET /api/merchants/categories` - 获取商户类别列表
- `GET /api/merchants/regions` - 获取区域列表

### 5.4 评价信息 API

- `GET /api/evaluations` - 获取满意度评价列表
- `GET /api/evaluations/:id` - 获取评价详情
- `POST /api/evaluations` - 创建新评价
- `PUT /api/evaluations/:id` - 更新评价信息
- `DELETE /api/evaluations/:id` - 删除评价
- `GET /api/merchants/:id/evaluations` - 获取特定商户的评价历史

- `GET /api/issues` - 获取问题列表
- `GET /api/issues/:id` - 获取问题详情
- `POST /api/issues` - 创建新问题
- `PUT /api/issues/:id` - 更新问题信息
- `GET /api/merchants/:id/issues` - 获取特定商户的问题历史

- `GET /api/complaints` - 获取投诉列表
- `GET /api/complaints/:id` - 获取投诉详情
- `POST /api/complaints` - 创建新投诉
- `PUT /api/complaints/:id` - 更新投诉信息
- `GET /api/merchants/:id/complaints` - 获取特定商户的投诉历史

### 5.5 评价规则公式 API

- `GET /api/formulas` - 获取公式列表
- `GET /api/formulas/:id` - 获取公式详情
- `POST /api/formulas` - 创建新公式
- `PUT /api/formulas/:id` - 更新公式
- `POST /api/formulas/:id/activate` - 激活特定公式
- `POST /api/formulas/:id/test` - 测试公式效果
- `GET /api/formulas/types/:type` - 获取特定类型的公式列表

- `GET /api/evaluation-results` - 获取评价结果列表
- `GET /api/evaluation-results/:id` - 获取评价结果详情
- `POST /api/evaluation-results/calculate` - 计算新的评价结果
- `GET /api/merchants/:id/evaluation-results` - 获取特定商户的评价结果历史

## 6. 安全考虑

- 密码哈希存储（已实现）
- JWT 令牌认证（已实现）
- API 路由保护
- 输入验证和清洁
- CSRF 保护
- 数据库访问控制
- 敏感操作的审计日志
- 权限细粒度控制

## 7. 性能优化

- 数据库索引优化
- 服务端组件和客户端组件合理分配
- 图片和静态资源优化
- API 响应缓存
- 分页加载大数据集
- 评价计算的异步处理

## 8. 部署策略

- Vercel 平台部署 Next.js 应用
- MongoDB Atlas 云数据库服务
- 环境变量管理
- CI/CD 流程
- 数据备份策略

## 9. 后续开发计划

### 第一阶段：基础功能实现
- 完成用户认证系统和权限管理
- 实现商户基础信息管理
- 基本 UI 界面开发

### 第二阶段：评价功能开发
- 实现满意度评价、问题检查和投诉记录功能
- 开发评价表单和数据录入界面
- 实现基础的数据可视化

### 第三阶段：评价规则公式功能
- 开发公式管理界面
- 实现评价计算引擎
- 开发评价结果展示和分析功能
- 实现含食品和不含食品两种不同的评价公式

### 第四阶段：高级功能
- 报表和高级数据分析
- 批量导入/导出
- 通知系统
- 移动端适配优化
- API 集成接口

## 10. 前端设计规范

### 10.1 设计风格

系统UI设计追求简洁、时尚、专业的视觉风格，遵循以下设计原则：
- **简洁性**：界面元素精简，减少视觉干扰
- **一致性**：统一的设计语言和交互模式
- **可用性**：注重用户体验和操作效率
- **专业性**：符合商业评估系统的专业形象

### 10.2 色彩方案

- **主色调**：深蓝色(#1E40AF)，传达专业和可靠感
- **辅助色**：浅灰(#F3F4F6)作为背景，白色(#FFFFFF)作为卡片背景
- **强调色**：橙色(#F59E0B)，用于重要按钮和提示
- **状态色**：
  - 成功：绿色(#10B981)
  - 警告：黄色(#FBBF24)
  - 错误：红色(#EF4444)
  - 信息：蓝色(#3B82F6)

### 10.3 排版系统

- **字体**：系统默认无衬线字体，保证跨平台一致性
- **标题层级**：
  - H1: 28px, 700 字重
  - H2: 24px, 700 字重
  - H3: 20px, 600 字重
  - H4: 18px, 600 字重
  - H5: 16px, 600 字重
  - H6: 14px, 600 字重
- **正文**：16px，行高1.5，字重400
- **小字**：14px，用于辅助信息和标签

### 10.4 组件设计

基于Shadcn UI组件库，实现以下核心组件：
- **导航组件**：侧边栏导航+顶部应用栏
- **数据展示**：表格、卡片、列表、统计卡片
- **表单控件**：输入框、选择器、日期选择器、评分组件
- **反馈组件**：对话框、通知、加载状态、进度指示器
- **数据可视化**：使用Chart.js实现评分趋势图、对比图表、分布图

### 10.5 响应式设计

- **移动优先**：从小屏幕设计开始，逐步扩展到大屏幕
- **断点设计**：
  - sm: 640px
  - md: 768px
  - lg: 1024px
  - xl: 1280px
- **布局适配**：在小屏幕上转为单列布局，隐藏次要信息

### 10.6 交互设计

- **微动效**：按钮、卡片和表单元素添加细微的过渡效果
- **即时反馈**：操作后立即提供视觉反馈
- **骨架屏**：数据加载过程中显示内容轮廓
- **渐进式表单**：复杂表单分步完成，减轻认知负担

### 10.7 可访问性

- 符合WCAG 2.1 AA级标准
- 支持键盘导航
- 保持足够的色彩对比度
- 提供替代文本和屏幕阅读器支持

---

## 11. 测试策略

### 11.1 测试类型

- **单元测试**：使用Jest测试框架，测试关键组件和函数
- **集成测试**：测试API接口和数据流
- **端到端测试**：使用Cypress进行UI自动化测试
- **性能测试**：评估系统在高负载下的表现

### 11.2 测试覆盖范围

- **前端测试**：组件渲染、状态管理、用户交互
- **后端测试**：API接口、数据验证、业务逻辑
- **数据库测试**：查询性能、数据完整性
- **安全测试**：认证授权、输入验证、CSRF防护

### 11.3 测试自动化

- 集成CI/CD流程中的自动化测试
- 设置测试覆盖率目标（至少80%）
- 关键功能的回归测试自动化

## 12. 用户体验设计

### 12.1 用户旅程

- **管理员旅程**：系统配置、用户管理、公式设计
- **评价员旅程**：商户评价、问题记录、数据分析
- **查看者旅程**：数据浏览、报表查看、趋势分析

### 12.2 交互流程优化

- **评价流程**：简化评分过程，减少操作步骤
- **数据录入**：智能表单，自动保存，批量操作
- **数据分析**：直观的图表展示，多维度筛选

### 12.3 错误处理与反馈

- 友好的错误提示
- 操作成功的即时反馈
- 引导式帮助信息
- 上下文相关的提示

---

## 13. 监控与日志

### 13.1 系统监控

- **性能监控**：使用Vercel Analytics监控应用性能
- **错误跟踪**：集成Sentry进行错误捕获和分析
- **API监控**：记录API请求响应时间和成功率
- **资源使用**：监控服务器资源使用情况

### 13.2 日志管理

- **应用日志**：记录系统关键操作和错误
- **用户活动日志**：记录用户登录和重要操作
- **安全日志**：记录认证尝试和权限变更
- **数据库操作日志**：记录关键数据修改

### 13.3 告警机制

- **性能告警**：当响应时间超过阈值时触发
- **错误告警**：当出现严重错误或异常时通知
- **安全告警**：检测到可疑活动时发出警报
- **资源告警**：当资源使用接近限制时提醒

---

## 14. 国际化与本地化

### 14.1 多语言支持

- **支持语言**：简体中文（默认）、英文
- **翻译管理**：使用next-intl管理翻译资源
- **动态切换**：允许用户在界面中切换语言
- **内容翻译**：界面文本、错误消息、帮助信息的多语言支持

### 14.2 本地化配置

- **日期格式**：根据语言环境显示适当的日期格式
- **数字格式**：根据语言环境格式化数字和货币
- **时区处理**：支持不同时区的日期时间显示
- **区域特定内容**：根据用户区域显示相关内容

### 14.3 实现策略

- 使用JSON文件存储翻译键值对
- 组件级别的翻译资源加载
- 服务器端和客户端的一致性处理
- 默认回退机制确保内容始终可见

---