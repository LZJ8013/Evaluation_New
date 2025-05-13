/**
 * API路由配置
 * 确保所有API路由在Node.js环境中运行，而不是Edge Runtime
 */

// 导出配置，明确指定运行时为Node.js
export const runtime = 'nodejs';

// 导出配置，禁用Edge Runtime
export const preferredRegion = 'auto';

// 导出动态函数，确保路由在请求时执行
export const dynamic = 'force-dynamic';