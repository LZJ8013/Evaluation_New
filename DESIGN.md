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
- **部署平台**：腾讯云开发 CloudBase 云托管

---

## 3. 系统架构

系统采用 Next.js App Router 架构，结合服务器组件与客户端组件：
- **服务器组件**：负责数据获取、认证、业务逻辑处理
- **客户端组件**：负责用户交互、状态管理
- **API Routes**：提供 RESTful API 接口
- **数据库连接**：采用连接池优化访问性能

系统分为两个主要部分：
- **数据大屏**：面向决策层，提供直观的数据可视化展示
- **管理后台**：面向操作人员，提供完整的商户和评估管理功能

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
- 数据批量导入/导出（仅支持CSV格式）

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

#### 4.2.3 评价状态定义

**商户评价状态**（简化版）：
- `completed`：已完成状态，评价信息已录入且有最终得分
- `draft`：草稿状态，评价信息已录入但尚未完成（无最终得分）
- `pending`：待评价状态，商户尚未开始评价录入

**状态判断逻辑**：
- 当商户有评价录入记录且存在最终得分时，状态为 `completed`
- 当商户有评价录入记录但无最终得分时，状态为 `draft`
- 当商户没有任何评价录入记录时，状态为 `pending`

**评价统计规则**：
- **已评价商户**：状态为 `completed` 或 `draft` 的商户（即有评价录入记录的商户）
- **未评价商户**：状态为 `pending` 的商户（即没有评价录入记录的商户）
- **完成进度**：已评价商户数 / 总商户数 × 100%
- **平均分计算**：仅基于状态为 `completed` 的商户的最终得分

**评价批次状态**：
- `draft`：草稿状态，批次创建但未开始
- `active`：进行中，批次正在进行评价
- `completed`：已完成，批次全部评价完成并锁定，不可再修改

**页面显示规则**：
- 批次卡片显示已评价和未评价商户数量统计
- 统计信息包含：总商户数、已评价数、未评价数、平均分、完成进度条
- 商户列表分为已评价和未评价两个标签页
- 已评价列表显示所有状态为 `completed` 或 `draft` 的商户
- 未评价列表显示所有状态为 `pending` 的商户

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
  foodComponents?: {            // 仅当type为food_included时需要
    hygieneWeight: number;      // 卫生权重（0-1）
    freshnessWeight: number;    // 新鲜度权重（0-1）
    tasteWeight: number;        // 口味权重（0-1）
    presentationWeight: number; // 外观权重（0-1）
    safetyWeight: number;       // 安全权重（0-1）
    foodSafetyIssueWeights: {
      minor: number;             // 轻微（分值）
      major: number;             // 严重（分值）
      critical: number;          // 危急（分值）
    };
  };
  createdAt: Date;              // 创建时间
  updatedAt: Date;              // 更新时间
}
```

#### 4.3.2 功能模块

- **公式管理**：创建、编辑、删除评价规则公式
- **公式版本控制**：管理不同版本的评价规则公式
- **公式激活/停用**：控制当前使用的评价规则公式
- **公式测试**：测试评价规则公式的计算结果
- **公式应用**：将评价规则公式应用于商户评价

### 4.4 用户权限管理

#### 4.4.1 数据模型

```typescript
// 用户角色
export enum UserRole {
  ADMIN = 'admin',             // 管理员
  EVALUATOR = 'evaluator',     // 评价员
  INSPECTOR = 'inspector',     // 检查员
  MERCHANT = 'merchant',       // 商户
  VIEWER = 'viewer'            // 查看者
}

// 用户模型
export interface User {
  _id?: string;
  username: string;           // 用户名
  password: string;           // 密码（加密存储）
  email: string;              // 电子邮件
  name: string;               // 姓名
  role: UserRole;             // 角色
  permissions: string[];      // 权限列表
  department?: string;        // 部门
  position?: string;          // 职位
  phone?: string;             // 电话
  avatar?: string;            // 头像URL
  lastLogin?: Date;           // 最后登录时间
  isActive: boolean;          // 是否激活
  createdAt: Date;            // 创建时间
  updatedAt: Date;            // 更新时间
}
```

#### 4.4.2 功能模块

- **用户管理**：创建、编辑、删除用户
- **角色管理**：定义和管理用户角色
- **权限管理**：设置和管理用户权限
- **登录认证**：用户登录和身份验证
- **密码管理**：密码重置和修改
- **用户日志**：记录用户操作日志

---

## 5. 界面设计

### 5.1 数据大屏

数据大屏是系统的可视化展示界面，主要面向决策层，提供直观的数据可视化展示，包括：

- **总体评分概览**：展示所有商户的平均评分和评分分布
- **分类评分对比**：按商户类别展示评分对比
- **评分趋势分析**：展示评分随时间的变化趋势
- **问题统计分析**：展示问题的类别分布和严重程度分布
- **投诉统计分析**：展示投诉的类别分布和处理状态
- **食品安全监控**：专门展示食品安全相关的评分和问题

### 5.2 管理后台

管理后台是系统的操作界面，主要面向操作人员，提供完整的商户和评估管理功能，包括：

- **商户管理**：商户信息的增删改查
- **评估管理**：评价记录的创建和查看
- **问题跟踪**：问题的记录和跟踪
- **投诉管理**：投诉的记录和处理
- **用户管理**：用户和权限的管理
- **系统设置**：系统参数和评价规则的设置

---

## 6. 数据流设计

### 6.1 商户评价流程

1. 评价员登录系统
2. 选择要评价的商户
3. 填写评价表单（根据商户类型选择含食品或不含食品表单）
4. 提交评价
5. 系统根据评价规则计算评分
6. 更新商户评分和评价历史
7. 生成评价报告

### 6.2 问题检查流程

1. 检查员登录系统
2. 选择要检查的商户
3. 记录发现的问题
4. 设置问题严重程度和整改期限
5. 提交问题记录
6. 系统通知相关人员
7. 跟踪问题整改进度
8. 验证问题解决情况

### 6.3 投诉处理流程

1. 接收投诉
2. 记录投诉信息
3. 分配处理人员
4. 调查投诉情况
5. 记录商户回应
6. 提出解决方案
7. 实施解决方案
8. 记录解决满意度
9. 关闭投诉

---

## 7. API 设计

### 7.1 商户 API

- `GET /api/merchants` - 获取商户列表
- `GET /api/merchants/:id` - 获取商户详情
- `POST /api/merchants` - 创建商户
- `PUT /api/merchants/:id` - 更新商户
- `DELETE /api/merchants/:id` - 删除商户
- `GET /api/merchants/search` - 搜索商户
- `GET /api/merchants/:id/evaluations` - 获取商户评价历史
- `GET /api/merchants/:id/issues` - 获取商户问题记录
- `GET /api/merchants/:id/complaints` - 获取商户投诉记录

### 7.2 评价 API

- `GET /api/evaluations` - 获取评价列表
- `GET /api/evaluations/:id` - 获取评价详情
- `POST /api/evaluations` - 创建评价
- `PUT /api/evaluations/:id` - 更新评价
- `DELETE /api/evaluations/:id` - 删除评价
- `GET /api/evaluations/stats` - 获取评价统计数据

### 7.3 问题 API

- `GET /api/issues` - 获取问题列表
- `GET /api/issues/:id` - 获取问题详情
- `POST /api/issues` - 创建问题
- `PUT /api/issues/:id` - 更新问题
- `DELETE /api/issues/:id` - 删除问题
- `PUT /api/issues/:id/status` - 更新问题状态
- `GET /api/issues/stats` - 获取问题统计数据

### 7.4 投诉 API

- `GET /api/complaints` - 获取投诉列表
- `GET /api/complaints/:id` - 获取投诉详情
- `POST /api/complaints` - 创建投诉
- `PUT /api/complaints/:id` - 更新投诉
- `DELETE /api/complaints/:id` - 删除投诉
- `PUT /api/complaints/:id/status` - 更新投诉状态
- `GET /api/complaints/stats` - 获取投诉统计数据

### 7.5 公式 API

- `GET /api/formulas` - 获取公式列表
- `GET /api/formulas/:id` - 获取公式详情
- `POST /api/formulas` - 创建公式
- `PUT /api/formulas/:id` - 更新公式
- `DELETE /api/formulas/:id` - 删除公式
- `PUT /api/formulas/:id/activate` - 激活公式
- `POST /api/formulas/test` - 测试公式

### 7.6 用户 API

- `GET /api/users` - 获取用户列表
- `GET /api/users/:id` - 获取用户详情
- `POST /api/users` - 创建用户
- `PUT /api/users/:id` - 更新用户
- `DELETE /api/users/:id` - 删除用户
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/logout` - 用户登出
- `POST /api/auth/refresh` - 刷新令牌
- `PUT /api/users/:id/password` - 修改密码
- `POST /api/auth/reset-password` - 重置密码

---

## 8. 数据库设计

### 8.1 集合（Collections）

- `merchants` - 商户信息
- `evaluations` - 评价记录
- `issues` - 问题记录
- `complaints` - 投诉记录
- `formulas` - 评价规则公式
- `users` - 用户信息
- `logs` - 操作日志

### 8.2 索引（Indexes）

- `merchants`: `name`, `category`, `status`, `rating`
- `evaluations`: `merchantId`, `date`
- `issues`: `merchantId`, `status`, `severity`
- `complaints`: `merchantId`, `status`, `date`
- `formulas`: `isActive`, `type`
- `users`: `username`, `email`, `role`

---

## 9. 部署架构

### 9.1 开发环境

- **本地开发**：使用 Next.js 开发服务器
- **数据库**：本地 MongoDB 实例
- **版本控制**：Git

### 9.2 生产环境

- **应用部署**：腾讯云开发 CloudBase 云托管（Docker 容器）
- **数据库**：MongoDB Atlas
- **静态资源**：Next.js 静态产物随容器提供
- **API 部署**：Next.js API Routes（容器内 Node.js 服务）

---

## 10. 安全设计

### 10.1 认证与授权

- **JWT 认证**：使用 JSON Web Token 进行用户认证
- **角色授权**：基于用户角色的权限控制
- **API 保护**：使用中间件保护 API 路由

### 10.2 数据安全

- **密码加密**：使用 bcrypt 加密存储密码
- **HTTPS**：使用 HTTPS 加密传输
- **输入验证**：验证和清理所有用户输入
- **CSRF 保护**：防止跨站请求伪造
- **XSS 防护**：防止跨站脚本攻击

---

## 11. 测试策略

### 11.1 单元测试

- **工具**：Jest
- **范围**：API 路由、工具函数、组件

### 11.2 集成测试

- **工具**：Cypress
- **范围**：页面交互、数据流、API 集成

### 11.3 端到端测试

- **工具**：Playwright
- **范围**：完整用户流程、跨浏览器兼容性

---

## 12. 性能优化

### 12.1 前端优化

- **代码分割**：使用 Next.js 的动态导入
- **图片优化**：使用 Next.js Image 组件
- **缓存策略**：使用 SWR 进行数据缓存
- **懒加载**：延迟加载非关键资源

### 12.2 后端优化

- **数据库索引**：优化查询性能
- **连接池**：复用数据库连接
- **缓存**：缓存频繁访问的数据
- **分页**：分页返回大量数据

---

## 13. 监控与日志

### 13.1 监控

- **性能监控**：使用云托管日志与监控
- **错误监控**：使用 Sentry
- **用户行为分析**：使用 Google Analytics

### 13.2 日志

- **应用日志**：记录应用运行状态
- **用户操作日志**：记录用户操作
- **错误日志**：记录应用错误

---

## 14. 维护计划

### 14.1 定期维护

- **数据库备份**：每日自动备份
- **依赖更新**：每月检查和更新依赖
- **安全审计**：每季度进行安全审计

### 14.2 版本更新

- **功能迭代**：每月发布新功能
- **Bug 修复**：及时修复发现的 Bug
- **性能优化**：持续优化系统性能

---

## 15. 项目时间线

### 15.1 开发阶段

- **阶段一**：需求分析与设计（2周）
- **阶段二**：基础架构搭建（2周）
- **阶段三**：核心功能开发（4周）
- **阶段四**：UI 开发与集成（3周）
- **阶段五**：测试与优化（3周）

### 15.2 部署阶段

- **阶段一**：测试环境部署（1周）
- **阶段二**：生产环境部署（1周）
- **阶段三**：用户培训（1周）
- **阶段四**：正式上线（1周）

---

## 16. 团队分工

- **项目经理**：负责项目管理与协调
- **前端开发**：负责 UI 开发与交互实现
- **后端开发**：负责 API 开发与数据处理
- **数据库专家**：负责数据库设计与优化
- **UI/UX 设计师**：负责界面设计与用户体验
- **测试工程师**：负责测试与质量保证
- **运维工程师**：负责部署与维护

---

## 17. 风险管理

### 17.1 技术风险

- **数据库性能**：使用索引和缓存优化
- **API 响应时间**：使用异步处理和缓存
- **前端性能**：使用代码分割和懒加载

### 17.2 项目风险

- **需求变更**：采用敏捷开发方法
- **时间延误**：设置缓冲时间
- **资源不足**：提前规划资源需求

---

## 18. 结论

商户评估系统将为商贸项目提供全面的商户质量管理与评估平台，通过科学的评价规则和直观的数据可视化，帮助决策者了解商户质量状况，及时发现和解决问题，提升整体服务质量。

---

## 附录

### A. 术语表

- **商户**：指在商贸项目中经营的商业实体
- **评价**：指对商户服务质量的评估
- **问题**：指检查中发现的需要整改的问题
- **投诉**：指客户对商户服务的不满意见
- **公式**：指计算商户评分的规则公式

### B. 参考文献

- Next.js 官方文档：https://nextjs.org/docs
- MongoDB 官方文档：https://docs.mongodb.com
- JWT 认证指南：https://jwt.io/introduction
- React 最佳实践：https://reactjs.org/docs/thinking-in-react.html