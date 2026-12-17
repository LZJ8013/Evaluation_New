'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AdminNav from '@/components/admin-nav';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CheckCircle, XCircle, AlertTriangle, Settings, Eye, EyeOff } from 'lucide-react';

interface EnvVar {
  name: string;
  value: string | undefined;
  required: boolean;
  description: string;
  sensitive: boolean;
}

export default function EnvCheckPage() {
  const [envVars, setEnvVars] = useState<EnvVar[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSensitive, setShowSensitive] = useState<{[key: string]: boolean}>({});
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  useEffect(() => {
    checkEnvironmentVariables();
  }, []);

  const checkEnvironmentVariables = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/env-check');
      const result = await response.json();
      
      if (result.success) {
        setEnvVars(result.data.envVars);
        setLastCheck(new Date(result.data.lastCheck));
      } else {
        console.error('环境变量检查失败:', result.error);
      }
    } catch (error) {
      console.error('API调用失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (value: string | undefined, required: boolean) => {
    if (required && !value) {
      return <XCircle className="h-5 w-5 text-red-500" />;
    } else if (value) {
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    } else {
      return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusBadge = (value: string | undefined, required: boolean) => {
    if (required && !value) {
      return <Badge className="bg-red-100 text-red-800">缺失</Badge>;
    } else if (value) {
      return <Badge className="bg-green-100 text-green-800">已设置</Badge>;
    } else {
      return <Badge className="bg-yellow-100 text-yellow-800">可选</Badge>;
    }
  };

  const toggleSensitiveVisibility = (varName: string) => {
    setShowSensitive(prev => ({
      ...prev,
      [varName]: !prev[varName]
    }));
  };

  const maskSensitiveValue = (value: string) => {
    if (value.length <= 8) {
      return '*'.repeat(value.length);
    }
    return value.substring(0, 4) + '*'.repeat(value.length - 8) + value.substring(value.length - 4);
  };

  const missingRequired = envVars.filter(env => env.required && !env.value).length;
  const totalRequired = envVars.filter(env => env.required).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">环境变量检查</h1>
          <div className="flex items-center gap-4">
            {lastCheck && (
              <span className="text-sm text-gray-500">
                最后检查: {lastCheck.toLocaleString()}
              </span>
            )}
            <Button 
              onClick={checkEnvironmentVariables} 
              disabled={loading}
              className="bg-blue-500 hover:bg-blue-600"
            >
              {loading ? '检查中...' : '重新检查'}
            </Button>
          </div>
        </div>

        {loading && (
          <div className="text-center py-8">
            <div className="inline-flex items-center gap-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
              <p className="text-gray-500">正在检查环境变量...</p>
            </div>
          </div>
        )}

        {!loading && (
          <>
            {/* 总体状态 */}
            <Alert className={`mb-6 ${
              missingRequired === 0 
                ? 'border-green-200 bg-green-50' 
                : 'border-red-200 bg-red-50'
            }`}>
              <Settings className="h-4 w-4" />
              <AlertTitle className={missingRequired === 0 ? 'text-green-800' : 'text-red-800'}>
                环境变量状态: {missingRequired === 0 ? '正常' : '异常'}
              </AlertTitle>
              <AlertDescription className={missingRequired === 0 ? 'text-green-700' : 'text-red-700'}>
                {missingRequired === 0 
                  ? `所有必需的环境变量都已正确设置 (${totalRequired}/${totalRequired})` 
                  : `缺失 ${missingRequired} 个必需的环境变量 (${totalRequired - missingRequired}/${totalRequired})`
                }
              </AlertDescription>
            </Alert>

            {/* 环境变量详情 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-blue-600 flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  环境变量详情
                </CardTitle>
                <CardDescription>应用程序所需的环境变量配置状态</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4 font-medium text-gray-900">变量名</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">值</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">状态</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">描述</th>
                      </tr>
                    </thead>
                    <tbody>
                      {envVars.map((envVar, index) => (
                        <tr key={index} className="border-b hover:bg-gray-50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              {getStatusIcon(envVar.value, envVar.required)}
                              <span className={`font-medium ${
                                envVar.required ? 'text-gray-900' : 'text-gray-600'
                              }`}>
                                {envVar.name}
                                {envVar.required && <span className="text-red-500 ml-1">*</span>}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            {envVar.value ? (
                              <div className="flex items-center gap-2">
                                {envVar.sensitive ? (
                                  <>
                                    <span className="font-mono text-sm">
                                      {showSensitive[envVar.name] 
                                        ? envVar.value 
                                        : maskSensitiveValue(envVar.value)
                                      }
                                    </span>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => toggleSensitiveVisibility(envVar.name)}
                                      className="h-6 w-6 p-0"
                                    >
                                      {showSensitive[envVar.name] ? (
                                        <EyeOff className="h-3 w-3" />
                                      ) : (
                                        <Eye className="h-3 w-3" />
                                      )}
                                    </Button>
                                  </>
                                ) : (
                                  <span className="font-mono text-sm">{envVar.value}</span>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-400 italic">未设置</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {getStatusBadge(envVar.value, envVar.required)}
                          </td>
                          <td className="py-3 px-4 text-gray-600 text-sm">
                            {envVar.description}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* 配置指南 */}
            {missingRequired > 0 && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle className="text-orange-600">配置指南</CardTitle>
                  <CardDescription>如何在腾讯云开发 CloudBase 中设置环境变量</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">在 CloudBase 云托管控制台中:</h4>
                      <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
                        <li>进入云托管服务详情页面</li>
                        <li>点击 "环境变量" 配置项</li>
                        <li>添加缺失的环境变量</li>
                        <li>发布新版本使配置生效</li>
                      </ol>
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">必需的环境变量:</h4>
                      <pre className="bg-gray-100 p-3 rounded text-sm overflow-x-auto">
{`MONGODB_URI=mongodb+srv://...
MONGODB_DB=campus_evaluation
NEXTAUTH_URL=https://你的云托管域名
NEXTAUTH_SECRET=你的密钥
JWT_SECRET=你的JWT密钥`}
                      </pre>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}