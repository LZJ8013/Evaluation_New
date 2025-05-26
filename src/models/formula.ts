import { ObjectId } from 'mongodb';

// 公式类别
export interface FormulaCategory {
  _id?: ObjectId | string; // Allow string for frontend mock data
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// 公式项目
export interface FormulaItem {
  _id?: ObjectId | string; // Allow string for frontend mock data
  code: string;
  name: string;
  description?: string;
  weight: number;
  category: 'CORE' | 'DEDUCTION'; // Should reference FormulaCategory _id or code
  formula: string; // Mathematical formula string
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// 等级阈值设置
export interface GradeThreshold {
  _id?: ObjectId | string; // Allow string for frontend mock data
  grade: string;
  minScore: number;
  maxScore: number;
  description?: string;
  color?: string; // Hex color code
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// 公式版本
export interface FormulaVersion {
  _id?: ObjectId | string; // Allow string for frontend mock data
  version: string; // 版本号，如 '2024-1'
  name: string; // 版本名称
  description?: string; // 版本描述
  formulaItems: (ObjectId | string)[]; // Array of FormulaItem _id
  gradeThresholds: (ObjectId | string)[]; // Array of GradeThreshold _id
  isActive: boolean; // 是否为当前使用版本
  createdAt: Date;
  updatedAt: Date;
}

// Input types for API/Service layer
export interface CreateFormulaCategoryInput {
  name: string;
  code: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdateFormulaCategoryInput {
  name?: string;
  code?: string;
  description?: string;
  isActive?: boolean;
}

export interface CreateFormulaItemInput {
  code: string;
  name: string;
  description?: string;
  weight: number;
  category: 'CORE' | 'DEDUCTION'; // Corrected type
  formula: string;
  isActive?: boolean;
}

export interface UpdateFormulaItemInput {
  code?: string;
  name?: string;
  description?: string;
  weight?: number;
  category?: 'CORE' | 'DEDUCTION'; // Corrected type
  formula?: string;
  isActive?: boolean;
}

export interface CreateGradeThresholdInput {
  grade: string;
  minScore: number;
  maxScore: number;
  description?: string;
  color?: string;
  isActive?: boolean;
}

export interface UpdateGradeThresholdInput {
  grade?: string;
  minScore?: number;
  maxScore?: number;
  description?: string;
  color?: string;
  isActive?: boolean;
}

export interface CreateFormulaVersionInput {
  version: string;
  name: string;
  description?: string;
  formulaItems: (ObjectId | string)[];
  gradeThresholds: (ObjectId | string)[];
  isActive?: boolean;
}

export interface UpdateFormulaVersionInput {
  version?: string;
  name?: string;
  description?: string;
  formulaItems?: (ObjectId | string)[];
  gradeThresholds?: (ObjectId | string)[];
  isActive?: boolean;
}

export interface SetActiveFormulaVersionInput {
  versionId: ObjectId | string;
}

export interface CalculateGradeInput {
  score: number;
  versionId?: ObjectId | string; // Optional: specify formula version to use
}

export interface CalculatedGradeResult {
  grade: string;
  description?: string;
  color?: string;
}

export interface FormulaCalculationInput {
  formula: string;
  variables: { [key: string]: number };
}

export interface FormulaCalculationResult {
  score: number;
  details: { [key: string]: number };
}