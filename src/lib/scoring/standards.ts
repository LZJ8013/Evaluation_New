// 内置年度算法文件注册表
// 新增年度：在 standards 目录下新增 yyyy.json，并在此处注册；
// 同时由 scripts/migrate-year.mjs 同步到数据库 scoring_standards 集合。

import standard2025 from './standards/2025.json';
import type { ScoringStandard } from './types';

const BUILTIN_STANDARDS: Record<number, ScoringStandard> = {
  2025: standard2025 as unknown as ScoringStandard,
};

export function getBuiltinStandard(year: number): ScoringStandard | null {
  return BUILTIN_STANDARDS[year] ?? null;
}

export function listBuiltinStandardYears(): number[] {
  return Object.keys(BUILTIN_STANDARDS)
    .map(Number)
    .sort((a, b) => b - a);
}
