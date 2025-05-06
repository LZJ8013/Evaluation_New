'use client';

import { useState, useEffect } from 'react';

interface StatusResponse {
  status: string;
  message: string;
  database?: string;
  collections?: string[];
  error?: string;
}

export default function MongoDBStatus() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkStatus() {
      try {
        const response = await fetch('/api/mongodb-status');
        const data = await response.json();
        setStatus(data);
      } catch (error) {
        setStatus({
          status: 'error',
          message: '获取MongoDB状态时出错',
          error: error instanceof Error ? error.message : '未知错误'
        });
      } finally {
        setLoading(false);
      }
    }

    checkStatus();
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">MongoDB Atlas 连接状态</h1>
      
      {loading ? (
        <div className="p-4 bg-gray-100 rounded-md">
          <p>正在检查MongoDB连接状态...</p>
        </div>
      ) : status ? (
        <div className={`p-6 rounded-md ${status.status === 'connected' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
          <div className="flex items-center mb-4">
            <div className={`w-4 h-4 rounded-full mr-2 ${status.status === 'connected' ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <h2 className="text-xl font-semibold">
              {status.status === 'connected' ? '连接成功' : '连接失败'}
            </h2>
          </div>
          
          <p className="mb-4">{status.message}</p>
          
          {status.status === 'connected' && (
            <div className="mt-4">
              <div className="mb-2">
                <span className="font-medium">数据库:</span> {status.database}
              </div>
              
              <div>
                <span className="font-medium">集合:</span>
                {status.collections && status.collections.length > 0 ? (
                  <ul className="list-disc list-inside mt-2 ml-4">
                    {status.collections.map((collection) => (
                      <li key={collection}>{collection}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 ml-4 text-gray-600">暂无集合</p>
                )}
              </div>
            </div>
          )}
          
          {status.error && (
            <div className="mt-4 p-3 bg-red-100 rounded">
              <span className="font-medium">错误详情:</span> {status.error}
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 bg-red-50 rounded-md">
          <p>无法获取MongoDB连接状态</p>
        </div>
      )}
      
      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">连接帮助</h2>
        <ul className="list-disc list-inside space-y-2">
          <li>确保您已创建 <code className="bg-gray-100 px-1 py-0.5 rounded">.env.local</code> 文件</li>
          <li>检查 <code className="bg-gray-100 px-1 py-0.5 rounded">MONGODB_URI</code> 环境变量是否正确设置</li>
          <li>参考 <code className="bg-gray-100 px-1 py-0.5 rounded">mongodb-atlas-guide.md</code> 文件获取详细设置指南</li>
          <li>确保您的IP地址已添加到MongoDB Atlas的网络访问白名单中</li>
        </ul>
      </div>
    </div>
  );
}