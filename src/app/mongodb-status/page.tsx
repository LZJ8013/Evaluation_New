'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle, XCircle, AlertCircle, RefreshCw } from 'lucide-react';

interface MongoDBStatus {
  status: 'success' | 'error';
  message: string;
  database?: string;
  collections?: string[];
  error?: {
    message: string;
    code?: string;
    name?: string;
  };
  help?: {
    checkEnv: string;
    checkAtlas: string;
    checkNetwork: string;
    connectionString?: string;
  };
  connectionInfo?: {
    uri?: string;
    nodeEnv?: string;
    vercelEnv?: string;
  };
}

export default function MongoDBStatusPage() {
  const [status, setStatus] = useState<MongoDBStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkStatus = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('正在检查MongoDB连接状态...');
      const response = await fetch('/api/mongodb-status', {
        method: 'GET',
        headers: {
          'Cache-Control': 'no-cache'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP错误: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('MongoDB状态:', data);
      setStatus(data);
    } catch (err) {
      console.error('获取MongoDB状态失败:', err);
      setError(err instanceof Error ? err.message : '未知错误');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  return (
    <div className="container mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold mb-6">MongoDB 连接状态</h1>
      
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>连接状态</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={checkStatus}
              disabled={loading}
              className="flex items-center gap-1"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              刷新
            </Button>
          </CardTitle>
          <CardDescription>
            检查应用与MongoDB数据库的连接状态
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : error ? (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>请求错误</AlertTitle>
              <AlertDescription>
                无法获取MongoDB状态: {error}
                <div className="mt-2">
                  <p>可能的原因:</p>
                  <ul className="list-disc pl-5 mt-1">
                    <li>API路由未正确配置</li>
                    <li>服务器端错误</li>
                    <li>网络连接问题</li>
                  </ul>
                </div>
              </AlertDescription>
            </Alert>
          ) : status ? (
            <div>
              {status.status === 'success' ? (
                <div className="space-y-4">
                  <Alert variant="default" className="bg-green-50 border-green-200">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertTitle className="text-green-600">连接成功</AlertTitle>
                    <AlertDescription>
                      {status.message}
                    </AlertDescription>
                  </Alert>
                  
                  <div className="mt-4">
                    <h3 className="text-sm font-medium mb-2">数据库信息</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="border rounded-md p-3">
                        <p className="text-sm font-medium text-gray-500">数据库名称</p>
                        <p className="font-mono">{status.database}</p>
                      </div>
                      
                      <div className="border rounded-md p-3">
                        <p className="text-sm font-medium text-gray-500">环境</p>
                        <p className="font-mono">{status.connectionInfo?.nodeEnv || '未知'}</p>
                        {status.connectionInfo?.vercelEnv && (
                          <Badge variant="outline" className="mt-1">
                            Vercel: {status.connectionInfo.vercelEnv}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {status.collections && status.collections.length > 0 && (
                    <div className="mt-4">
                      <h3 className="text-sm font-medium mb-2">数据库集合</h3>
                      <div className="flex flex-wrap gap-2">
                        {status.collections.map((collection) => (
                          <Badge key={collection} variant="secondary">
                            {collection}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {status.connectionInfo?.uri && (
                    <div className="mt-4">
                      <h3 className="text-sm font-medium mb-2">连接信息</h3>
                      <div className="border rounded-md p-3 font-mono text-sm break-all">
                        {status.connectionInfo.uri}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertTitle>连接失败</AlertTitle>
                    <AlertDescription>
                      {status.message}
                    </AlertDescription>
                  </Alert>
                  
                  {status.error && (
                    <div className="mt-4">
                      <h3 className="text-sm font-medium mb-2">错误详情</h3>
                      <div className="border border-red-200 rounded-md p-3 bg-red-50">
                        <p className="font-medium text-red-700">{status.error.name || '错误'}</p>
                        <p className="font-mono text-sm mt-1">{status.error.message}</p>
                        {status.error.code && (
                          <Badge variant="outline" className="mt-2 border-red-300 text-red-700">
                            错误代码: {status.error.code}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {status.help && (
                    <div className="mt-4">
                      <h3 className="text-sm font-medium mb-2">解决方案</h3>
                      <div className="border rounded-md p-3 space-y-2">
                        <p className="text-sm">{status.help.checkEnv}</p>
                        <p className="text-sm">{status.help.checkAtlas}</p>
                        <p className="text-sm">{status.help.checkNetwork}</p>
                        {status.help.connectionString && (
                          <div className="mt-2">
                            <p className="text-sm font-medium">当前连接字符串:</p>
                            <p className="font-mono text-xs mt-1 break-all">{status.help.connectionString}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>未知状态</AlertTitle>
              <AlertDescription>
                无法确定MongoDB连接状态
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
        
        <CardFooter className="text-sm text-gray-500">
          <p>
            如果连接失败，请检查以下内容:
            <ul className="list-disc pl-5 mt-1">
              <li>确保 <code>.env.local</code> 文件中包含正确的 <code>MONGODB_URI</code> 环境变量</li>
              <li>确保 MongoDB Atlas 中的 IP 白名单包含 <code>0.0.0.0/0</code> 以允许所有 IP 访问</li>
              <li>检查网络连接是否正常</li>
              <li>确保 MongoDB Atlas 集群处于活动状态</li>
            </ul>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}