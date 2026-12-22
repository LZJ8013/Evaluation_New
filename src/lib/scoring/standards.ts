// 内置年度算法文件注册表
// 新增年度：在 standards 目录下新增 yyyy.json，并在此处注册；
// 同时由 scripts/migrate-year.mjs 同步到数据库 scoring_standards 集合。

import standard2025 from './standards/2025.json';
import standard2026Autumn from './standards/2026-autumn.json';
import type { ScoringStandard, Semester } from './types';

const base2025 = standard2025 as unknown as ScoringStandard;

const BUILTIN_STANDARDS: Record<string, ScoringStandard> = {
  '2025-spring': { ...base2025, semester: 'spring', calculatorVersion: 'v2025' },
  '2025-autumn': { ...base2025, semester: 'autumn', calculatorVersion: 'v2025' },
  '2026-spring': {
    ...base2025,
    year: 2026,
    semester: 'spring',
    calculatorVersion: 'v2025',
    version: '2026-spring.1',
    name: '2026年春季学期校园商贸服务项目考核评定标准',
    effectiveFrom: '2026-02-01',
  },
  '2026-autumn': standard2026Autumn as unknown as ScoringStandard,
};

export function getBuiltinStandard(year: number, semester: Semester = 'spring'): ScoringStandard | null {
  const key = `${year}-${semester}`;
  if (BUILTIN_STANDARDS[key]) return BUILTIN_STANDARDS[key];
  // 兼容仅按年查找：2025 默认返回春季规则
  if (year === 2025) return BUILTIN_STANDARDS[`2025-${semester}`] ?? BUILTIN_STANDARDS['2025-spring'];
  return null;
}

export function listBuiltinStandardYears(): number[] {
  return Array.from(new Set(Object.values(BUILTIN_STANDARDS).map(s => s.year))).sort((a, b) => b - a);
}

export function listBuiltinStandardKeys(): Array<{ year: number; semester: Semester }> {
  return Object.keys(BUILTIN_STANDARDS).map(key => {
    const [y, sem] = key.split('-');
    return { year: Number(y), semester: sem as Semester };
  });
}
