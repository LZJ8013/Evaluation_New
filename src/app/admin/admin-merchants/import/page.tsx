'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function ImportMerchantsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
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
        setError('请上传CSV或Excel文件');
        setFile(null);
        return;
      }
      
      setFile(selectedFile);
      setError(null);
      setSuccess(null);
      previewFile(selectedFile);
    }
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
      setError('请选择要上传的文件');
      return;
    }
    
    try {
      setUploading(true);
      setError(null);
      
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/merchants/import', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '导入失败');
      }
      
      const result = await response.json();
      setSuccess(`成功导入 ${result.importedCount} 条商户记录`);
      setFile(null);
      setPreview([]);
      
      // 清除文件输入
      const fileInput = document.getElementById('file-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : '导入商户时发生未知错误');
      console.error('导入商户失败:', err);
    } finally {
      setUploading(false);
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

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertTitle>错误</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="mb-6 bg-green-50 text-green-800 border-green-200">
          <AlertTitle>成功</AlertTitle>
          <AlertDescription>{success}</AlertDescription>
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
            <Button type="submit" disabled={uploading || !file}>
              {uploading ? '导入中...' : '开始导入'}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">批量导入说明</h2>
        <div className="bg-blue-50 p-4 rounded-md text-blue-800">
          <ul className="list-disc list-inside space-y-2">
            <li>请确保您的数据文件格式正确，列名与系统要求一致</li>
            <li>导入过程中，系统会验证每条记录的必填字段</li>
            <li>如果商户编号已存在，系统将更新该商户信息</li>
            <li>导入完成后，您可以在商户列表中查看所有导入的商户</li>
            <li>建议在导入大量数据前先测试少量数据</li>
          </ul>
        </div>
      </div>
    </div>
  );
}