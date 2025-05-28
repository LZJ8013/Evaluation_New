'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AdminNav from '@/components/admin-nav';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CheckCircle, XCircle, AlertTriangle, Database, Server, HardDrive } from 'lucide-react';

interface DatabaseStatus {
  connection: boolean;
  responseTime: number;
  version: string;
  uptime: string;
  size: string;
  tables: number;
  records: number;
}

interface TableInfo {
  name: string;
  records: number;
  size: string;
  lastUpdated: string;
  status: 'healthy' | 'warning' | 'error';
}

interface SystemHealth {
  cpu: number;
  memory: number;
  disk: number;
  connections: number;
  maxConnections: number;
}

export default function DatabasePage() {
  const [dbStatus, setDbStatus] = useState<DatabaseStatus | null>(null);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  useEffect(() => {
    checkDatabase();
  }, []);

  const checkDatabase = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/database/status');
      const result = await response.json();
      
      if (result.success) {
        setDbStatus(result.data.dbStatus);
        setTables(result.data.tables);
        setSystemHealth(result.data.systemHealth);
        setLastCheck(new Date(result.data.lastCheck));
      } else {
        // 如果API调用失败，显示错误状态
        setDbStatus({
          connection: false,
          responseTime: 0,
          version: 'Unknown',
          uptime: 'N/A',
          size: 'N/A',
          tables: 0,
          records: 0
        });
        setTables([]);
        setSystemHealth({
          cpu: 0,
          memory: 0,
          disk: 0,
          connections: 0,
          maxConnections: 0
        });
        setLastCheck(new Date());
        console.error('数据库状态检查失败:', result.error);
      }
    } catch (error) {
      console.error('API调用失败:', error);
      // 设置错误状态
      setDbStatus({
        connection: false,
        responseTime: 0,
        version: 'Unknown',
        uptime: 'N/A',
        size: 'N/A',
        tables: 0,
        records: 0
      });
      setTables([]);
      setSystemHealth({
        cpu: 0,
        memory: 0,
        disk: 0,
        connections: 0,
        maxConnections: 0
      });
      setLastCheck(new Date());
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'healthy':
        return <Badge className="bg-green-100 text-green-800">正常</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-100 text-yellow-800">警告</Badge>;
      case 'error':
        return <Badge className="bg-red-100 text-red-800">错误</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800">未知</Badge>;
    }
  };

  const getProgressColor = (value: number) => {
    if (value < 50) return 'bg-green-500';
    if (value < 80) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">数据库检测</h1>
          <div className="flex items-center gap-4">
            {lastCheck && (
              <span className="text-sm text-gray-500">
                最后检测: {lastCheck.toLocaleString()}
              </span>
            )}
            <Button 
              onClick={checkDatabase} 
              disabled={loading}
              className="bg-blue-500 hover:bg-blue-600"
            >
              {loading ? '检测中...' : '重新检测'}
            </Button>
          </div>
        </div>

        {loading && (
          <div className="text-center py-8">
            <div className="inline-flex items-center gap-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
              <p className="text-gray-500">正在检测数据库状态...</p>
            </div>
          </div>
        )}

        {!loading && dbStatus && (
          <>
            {/* 数据库连接状态 */}
            <Alert className={`mb-6 ${dbStatus.connection ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
              <Database className="h-4 w-4" />
              <AlertTitle className={dbStatus.connection ? 'text-green-800' : 'text-red-800'}>
                数据库连接状态: {dbStatus.connection ? '正常' : '异常'}
              </AlertTitle>
              <AlertDescription className={dbStatus.connection ? 'text-green-700' : 'text-red-700'}>
                {dbStatus.connection 
                  ? `连接正常，响应时间: ${dbStatus.responseTime}ms` 
                  : '无法连接到数据库，请检查数据库服务状态'}
              </AlertDescription>
            </Alert>

            {/* 数据库基本信息 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">数据库版本</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-bold text-blue-600">{dbStatus.version}</div>
                  <p className="text-xs text-gray-500 mt-1">运行时间: {dbStatus.uptime}</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">数据库大小</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-bold text-green-600">{dbStatus.size}</div>
                  <p className="text-xs text-gray-500 mt-1">{dbStatus.tables} 个表</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">总记录数</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-bold text-purple-600">{dbStatus.records.toLocaleString()}</div>
                  <p className="text-xs text-gray-500 mt-1">所有表记录</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">响应时间</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-bold text-orange-600">{dbStatus.responseTime}ms</div>
                  <p className="text-xs text-gray-500 mt-1">查询响应</p>
                </CardContent>
              </Card>
            </div>

            {/* 系统资源监控 */}
            {systemHealth && (
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="text-blue-600 flex items-center gap-2">
                    <Server className="h-5 w-5" />
                    系统资源监控
                  </CardTitle>
                  <CardDescription>服务器资源使用情况</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">CPU 使用率</span>
                        <span className="text-sm text-gray-500">{systemHealth.cpu}%</span>
                      </div>
                      <Progress value={systemHealth.cpu} className="h-2" />
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">内存使用率</span>
                        <span className="text-sm text-gray-500">{systemHealth.memory}%</span>
                      </div>
                      <Progress value={systemHealth.memory} className="h-2" />
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">磁盘使用率</span>
                        <span className="text-sm text-gray-500">{systemHealth.disk}%</span>
                      </div>
                      <Progress value={systemHealth.disk} className="h-2" />
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">数据库连接</span>
                        <span className="text-sm text-gray-500">{systemHealth.connections}/{systemHealth.maxConnections}</span>
                      </div>
                      <Progress value={(systemHealth.connections / systemHealth.maxConnections) * 100} className="h-2" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 数据表状态 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-blue-600 flex items-center gap-2">
                  <HardDrive className="h-5 w-5" />
                  数据表状态
                </CardTitle>
                <CardDescription>各数据表的详细信息和状态</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4 font-medium text-gray-900">表名</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">记录数</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">大小</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">最后更新</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">状态</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tables.map((table, index) => (
                        <tr key={index} className="border-b hover:bg-gray-50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              {getStatusIcon(table.status)}
                              <span className="font-medium">{table.name}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-gray-600">{table.records.toLocaleString()}</td>
                          <td className="py-3 px-4 text-gray-600">{table.size}</td>
                          <td className="py-3 px-4 text-gray-600">{table.lastUpdated}</td>
                          <td className="py-3 px-4">{getStatusBadge(table.status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}