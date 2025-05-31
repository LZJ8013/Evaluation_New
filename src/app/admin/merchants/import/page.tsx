'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Upload, Download, FileText } from 'lucide-react';

interface ImportResult {
  success: boolean;
  message: string;
  summary: {
    total: number;
    processed: number;
    updated: number;
    skipped: number;
    errors: number;
  };
  errors?: string[];
}

export default function ImportMerchantsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [preview, setPreview] = useState<any[]>([]);
  const router = useRouter();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // 检查文件类型
      if (![
        'text/csv'
      ].includes(selectedFile.type)) {
        setMessage({ type: 'error', text: '请上传CSV文件' });
        setFile(null);
        return;
      }
      
      setFile(selectedFile);
      setMessage(null);
      previewFile(selectedFile);
    }
  };



  // 解析CSV行，处理引号内的逗号
  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    
    result.push(current); // 添加最后一个字段
    
    // 清理引号
    return result.map(value => {
      if (value.startsWith('"') && value.endsWith('"')) {
        return value.substring(1, value.length - 1);
      }
      return value;
    });
  };

  const previewFile = async (file: File) => {
    // 预览CSV文件
    if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
      try {
        // 读取文件内容进行预览
        const arrayBuffer = await file.arrayBuffer();
        let text: string;
        
        try {
          // 首先尝试UTF-8解码
          const decoder = new TextDecoder('utf-8', { fatal: true });
          text = decoder.decode(arrayBuffer);
        } catch (utf8Error) {
          try {
            // 如果UTF-8失败，尝试GBK编码
            const decoder = new TextDecoder('gbk');
            text = decoder.decode(arrayBuffer);
          } catch (gbkError) {
            // 如果都失败，使用默认编码
            const decoder = new TextDecoder();
            text = decoder.decode(arrayBuffer);
          }
        }
        
        // 移除BOM（如果存在）
        if (text.charCodeAt(0) === 0xFEFF) {
          text = text.substring(1);
        }
        
        const rows = text.split('\n').filter(row => row.trim());
        
        if (rows.length === 0) {
          throw new Error('文件为空或格式不正确');
        }
        
        const headers = parseCSVLine(rows[0]);
        
        const previewData = [];
        for (let i = 1; i < Math.min(rows.length, 6); i++) {
          if (rows[i].trim()) {
            const values = parseCSVLine(rows[i]);
            
            const row: Record<string, string> = {};
            
            headers.forEach((header, index) => {
              const value = values[index]?.trim() || '';
              row[header.trim()] = value;
            });
            
            previewData.push(row);
          }
        }
        setPreview(previewData);
      } catch (error) {
        console.error('预览文件失败:', error);
        setMessage({ type: 'error', text: '预览文件失败，请检查文件格式: ' + (error instanceof Error ? error.message : '未知错误') });
      }
    } else {
      setMessage({ type: 'error', text: '请选择CSV格式的文件' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      setMessage({ type: 'error', text: '请选择要导入的CSV文件' });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/merchants/import', {
        method: 'POST',
        body: formData,
      });

      const result: ImportResult = await response.json();

      if (!response.ok) {
        // 处理API错误响应
        const errorMessage = (result as any).error || result.errors?.[0] || '导入失败';
        throw new Error(errorMessage);
      }

      // 显示导入结果
      setMessage({
        type: 'success',
        text: `导入成功！共处理 ${result.summary.processed} 条记录，更新 ${result.summary.updated} 个商户，跳过 ${result.summary.skipped} 条${result.summary.errors > 0 ? `，${result.summary.errors} 个错误` : ''}`
      });
      
      // 清空文件选择
      setFile(null);
      setPreview([]);
      
      // 3秒后跳转到商户列表
      setTimeout(() => {
        router.push('/admin/merchants');
      }, 3000);
      
    } catch (error) {
      console.error('导入失败:', error);
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : '导入失败，请检查文件格式'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center space-x-4">
          <Link href="/admin/merchants">
            <Button variant="outline" size="sm">返回商户列表</Button>
          </Link>
          <h1 className="text-3xl font-bold">批量导入商户</h1>
        </div>
      </div>

      {message && (
        <Alert variant={message.type === 'error' ? 'destructive' : 'default'} className={`mb-6 ${message.type === 'success' ? 'bg-green-50 text-green-800 border-green-200' : ''}`}>
          <AlertTitle>{message.type === 'error' ? '错误' : '成功'}</AlertTitle>
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>上传商户数据文件</CardTitle>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium">
                选择CSV文件
              </label>
              <input
                id="file-upload"
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="w-full p-2 border rounded-md"
              />
              <p className="text-sm text-gray-500">
                支持的文件格式：CSV (.csv)
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-md font-medium">文件格式要求</h3>
              <p className="text-sm text-gray-600 mb-3">
                文件必须包含以下列（列名区分大小写）：
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-red-50 p-3 rounded-lg">
                  <h4 className="text-sm font-semibold text-red-800 mb-2">必填字段</h4>
                  <ul className="text-xs text-red-700 space-y-1">
                    <li>• name（商户名称）</li>
    
                    <li>• businessScope（经营项目）</li>
                    <li>• location（位置）</li>
                    <li>• businessHours（营业时间）</li>
                    <li>• companyName（商户单位名称）</li>
                    <li>• license（证照情况）</li>
                    <li>• phone（联系电话）</li>
                    <li>• status（active/inactive/pending）</li>
                  </ul>
                </div>
                <div className="bg-blue-50 p-3 rounded-lg">
                  <h4 className="text-sm font-semibold text-blue-800 mb-2">可选字段</h4>
                  <ul className="text-xs text-blue-700 space-y-1">
                    <li>• merchantId（自动生成）</li>
                    <li>• shortName（简称）</li>
                    <li>• area（经营面积）</li>
                    <li>• department（所属二级单位）</li>
                    <li>• notes（备注）</li>
                  </ul>
                </div>
              </div>
            </div>

            {preview.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-md font-medium">数据预览</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        {Object.keys(preview[0]).map((key) => (
                          <th
                            key={key}
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                          >
                            {key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {preview.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {Object.values(row).map((value, valueIndex) => (
                            <td
                              key={valueIndex}
                              className="px-6 py-4 whitespace-nowrap text-sm text-gray-500"
                            >
                              {value as string}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-sm text-gray-500">
                  显示前5行数据预览，实际导入将处理所有数据。
                </p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex justify-end">
            <Button type="submit" disabled={isLoading || !file}>
              {isLoading ? '导入中...' : '开始导入'}
            </Button>
          </CardFooter>
        </form>
      </Card>



      <div className="mt-6">
        <h2 className="text-lg font-semibold mb-3">导入说明</h2>
        <div className="bg-blue-50 p-3 rounded-md text-blue-800">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1 text-sm">
            <div>• 确保文件格式正确</div>
            <div>• 验证必填字段完整</div>
            <div>• 自动处理重复数据</div>
            <div>• 支持字段名称变体</div>
            <div>• 建议先测试少量数据</div>
            <div>• 完成后可在列表查看</div>
          </div>
        </div>
      </div>
    </div>
  );
}