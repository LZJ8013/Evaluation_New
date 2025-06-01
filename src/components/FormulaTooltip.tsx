"use client"

import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getFieldDescription, isKnownField } from '@/utils/formulaFieldDescriptions';

interface FormulaTooltipProps {
  formula: string;
  className?: string;
}

// 解析公式中的字段名（大写字母开头的标识符或包含下划线的标识符）
function parseFormulaFields(formula: string): { text: string; isField: boolean; fieldName?: string }[] {
  // 匹配字段名的正则表达式：大写字母开头的单词或包含下划线的标识符
  const fieldRegex = /\b([A-Z][A-Z_]*[A-Z]|[a-z]+_[a-z_]+|[A-Z][A-Z_]*|Now)\b/g;
  const parts: { text: string; isField: boolean; fieldName?: string }[] = [];
  let lastIndex = 0;
  let match;

  while ((match = fieldRegex.exec(formula)) !== null) {
    // 添加字段前的文本
    if (match.index > lastIndex) {
      parts.push({
        text: formula.slice(lastIndex, match.index),
        isField: false
      });
    }

    // 添加字段名
    const fieldName = match[1];
    parts.push({
      text: fieldName,
      isField: true,
      fieldName: fieldName
    });

    lastIndex = match.index + match[0].length;
  }

  // 添加剩余的文本
  if (lastIndex < formula.length) {
    parts.push({
      text: formula.slice(lastIndex),
      isField: false
    });
  }

  return parts;
}

export function FormulaTooltip({ formula, className }: FormulaTooltipProps) {
  const parts = parseFormulaFields(formula);

  return (
    <TooltipProvider>
      <div className={className}>
        {parts.map((part, index) => {
          if (part.isField && part.fieldName && isKnownField(part.fieldName)) {
            return (
              <Tooltip key={index}>
                <TooltipTrigger asChild>
                  <span className="text-blue-600 hover:text-blue-800 cursor-help underline decoration-dotted">
                    {part.text}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="text-sm">{getFieldDescription(part.fieldName)}</p>
                </TooltipContent>
              </Tooltip>
            );
          }
          return (
            <span key={index} className={part.isField ? "text-gray-700" : ""}>
              {part.text}
            </span>
          );
        })}
      </div>
    </TooltipProvider>
  );
}