'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Upload, Download, FileText, AlertTriangle } from 'lucide-react';

// 重复数据类型定义
interface DuplicateData {
  rowIndex: number;
  newData: any;
  existingMerchant: any;
  conflictFields: string[];
}

interface ImportResult {
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  duplicates?: DuplicateData[];
  errors: string[];
}

export default function ImportMerchantsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateData[]>([]);
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);
  const [duplicateActions, setDuplicateActions] = useState<string[]>([]);
  const [preview, setPreview] = useState<any[]>([]);
  const router = useRouter();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // 检查文件类型
      if (![
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ].includes(selectedFile.type)) {
        setMessage({ type: 'error', text: '请上传CSV或Excel文件' });
        setFile(null);
        return;
      }
      
      setFile(selectedFile);
      setMessage(null);
      previewFile(selectedFile);
    }
  };

  // 处理重复数据确认
  const handleDuplicateConfirm = async () => {
    setIsLoading(true);
    
    try {
      const response = await fetch('/api/merchants/import/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          duplicates,
          actions: duplicateActions,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || '处理重复数据失败');
      }

      setMessage({
        type: 'success',
        text: `处理完成！导入 ${result.results.importedCount} 个商户，更新 ${result.results.updatedCount} 个商户，跳过 ${result.results.skippedCount} 个商户${result.results.errors?.length ? `，${result.results.errors.length} 个错误` : ''}`
      });
      
      // 关闭对话框并清空数据
      setShowDuplicateDialog(false);
      setDuplicates([]);
      setFile(null);
      setPreview([]);
      
      // 3秒后跳转到商户列表
      setTimeout(() => {
        router.push('/admin/merchants');
      }, 3000);
      
    } catch (error) {
      console.error('处理重复数据失败:', error);
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : '处理重复数据失败'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 更新重复数据处理动作
  const updateDuplicateAction = (index: number, action: string) => {
    const newActions = [...duplicateActions];
    newActions[index] = action;
    setDuplicateActions(newActions);
  };

  const previewFile = async (file: File) => {
    // 这里只是简单预览CSV文件，实际项目中可能需要使用专门的库来解析Excel
    if (file.type === 'text/csv') {
      const text = await file.text();
      const rows = text.split('\n');
      const headers = rows[0].split(',');
      
      const previewData = [];
      for (let i = 1; i < Math.min(rows.length, 6); i++) {
        if (rows[i].trim()) {
          const values = rows[i].split(',');
          const row: Record<string, string> = {};
          
          headers.forEach((header, index) => {
            row[header.trim()] = values[index]?.trim() || '';
          });
          
          previewData.push(row);
        }
      }
      
      setPreview(previewData);
    } else {
      // 对于Excel文件，这里只是占位，实际项目中需要使用专门的库
      setPreview([{ message: 'Excel文件预览功能正在开发中...' }]);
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
        throw new Error(result.errors?.[0] || '导入失败');
      }

      // 检查是否有重复数据需要处理
      if (result.duplicates && result.duplicates.length > 0) {
        setDuplicates(result.duplicates);
        setDuplicateActions(new Array(result.duplicates.length).fill('skip'));
        setShowDuplicateDialog(true);
        setMessage({
          type: 'error',
          text: `发现 ${result.duplicates.length} 条重复数据，请选择处理方式`
        });
      } else {
        setMessage({
          type: 'success',
          text: `导入成功！共导入 ${result.importedCount} 个商户，更新 ${result.updatedCount} 个商户${result.errors?.length ? `，${result.errors.length} 个错误` : ''}`
        });
        
        // 清空文件选择
        setFile(null);
        setPreview([]);
        
        // 3秒后跳转到商户列表
        setTimeout(() => {
          router.push('/admin/merchants');
        }, 3000);
      }
      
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
                选择CSV或Excel文件
              </label>
              <input
                id="file-upload"
                type="file"
                accept=".csv,.xls,.xlsx"
                onChange={handleFileChange}
                className="w-full p-2 border rounded-md"
              />
              <p className="text-sm text-gray-500">
                支持的文件格式：CSV (.csv), Excel (.xls, .xlsx)
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-md font-medium">文件格式要求</h3>
              <p className="text-sm text-gray-600">
                文件必须包含以下列（列名区分大小写）：
              </p>
              <ul className="list-disc list-inside text-sm text-gray-600 ml-2">
                <li>merchantId（可选，如不提供将自动生成）</li>
                <li>name（商户名称，必填）</li>
                <li>serviceType（服务类别，必填）</li>
                <li>businessType（经营项目，必填）</li>
                <li>location（位置，必填）</li>
                <li>businessHours（营业时间，必填）</li>
                <li>companyName（商户单位名称，必填）</li>
                <li>license（证照情况，必填）</li>
                <li>phone（联系电话，必填）</li>
                <li>status（状态，必填：active/inactive/pending）</li>
                <li>shortName（简称，可选）</li>
                <li>area（经营面积，可选）</li>
                <li>department（所属二级单位，可选）</li>
                <li>notes（备注，可选）</li>
              </ul>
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

      {/* 重复数据确认对话框 */}
      <Dialog open={showDuplicateDialog} onOpenChange={setShowDuplicateDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              发现重复数据
            </DialogTitle>
            <DialogDescription>
              系统检测到以下数据可能与现有商户重复，请选择处理方式：
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>行号</TableHead>
                  <TableHead>商户名称</TableHead>
                  <TableHead>位置</TableHead>
                  <TableHead>冲突字段</TableHead>
                  <TableHead>处理方式</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {duplicates.map((duplicate, index) => (
                  <TableRow key={index}>
                    <TableCell>{duplicate.rowIndex}</TableCell>
                    <TableCell>{duplicate.newData.name}</TableCell>
                    <TableCell>{duplicate.newData.location}</TableCell>
                    <TableCell>
                      <div className="text-sm text-gray-600">
                        {duplicate.conflictFields?.join(', ') || '名称或位置重复'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={duplicateActions[index]}
                        onValueChange={(value) => updateDuplicateAction(index, value)}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white border border-gray-200 shadow-lg">
                          <SelectItem value="skip">跳过</SelectItem>
                          <SelectItem value="replace">替换</SelectItem>
                          <SelectItem value="create_new">创建新记录</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDuplicateDialog(false)}
              disabled={isLoading}
            >
              取消
            </Button>
            <Button
              onClick={handleDuplicateConfirm}
              disabled={isLoading}
            >
              {isLoading ? '处理中...' : '确认处理'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">批量导入说明</h2>
        <div className="bg-blue-50 p-4 rounded-md text-blue-800">
          <ul className="list-disc list-inside space-y-2">
            <li>请确保您的数据文件格式正确，列名与系统要求一致</li>
            <li>导入过程中，系统会验证每条记录的必填字段</li>
            <li>如果发现重复数据，系统会提示您选择处理方式</li>
            <li>支持自动识别常见的字段名称变体</li>
            <li>导入完成后，您可以在商户列表中查看所有导入的商户</li>
            <li>建议在导入大量数据前先测试少量数据</li>
          </ul>
        </div>
      </div>
    </div>
  );
}