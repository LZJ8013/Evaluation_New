'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AdminNav } from '@/components/admin-nav';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

interface Permission {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
}

export default function PermissionsPage() {
  const [permissions] = useState<Permission[]>([
    { id: 'user_manage', name: '用户管理', description: '创建、编辑、删除用户账户', enabled: true },
    { id: 'merchant_manage', name: '商户管理', description: '管理商户信息和档案', enabled: true },
    { id: 'evaluation_manage', name: '评价管理', description: '创建和管理评价记录', enabled: true },
    { id: 'report_view', name: '报告查看', description: '查看系统报告和统计数据', enabled: true },
    { id: 'system_config', name: '系统配置', description: '修改系统设置和参数', enabled: false },
    { id: 'data_export', name: '数据导出', description: '导出系统数据', enabled: true },
    { id: 'audit_log', name: '审计日志', description: '查看系统操作日志', enabled: false },
  ]);

  const [roles] = useState<Role[]>([
    {
      id: 'admin',
      name: '系统管理员',
      description: '拥有所有系统权限',
      permissions: ['user_manage', 'merchant_manage', 'evaluation_manage', 'report_view', 'system_config', 'data_export', 'audit_log']
    },
    {
      id: 'evaluator',
      name: '评价员',
      description: '负责商户评价工作',
      permissions: ['merchant_manage', 'evaluation_manage', 'report_view', 'data_export']
    },
    {
      id: 'viewer',
      name: '查看员',
      description: '只能查看数据，不能修改',
      permissions: ['report_view']
    }
  ]);

  const [selectedRole, setSelectedRole] = useState<string>('admin');

  const handlePermissionToggle = (permissionId: string) => {
    // 这里可以添加权限切换的逻辑
    console.log('切换权限:', permissionId);
  };

  const handleSaveChanges = () => {
    // 这里可以添加保存权限设置的逻辑
    alert('权限设置已保存');
  };

  const currentRole = roles.find(role => role.id === selectedRole);

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">权限设置</h1>
          <Button onClick={handleSaveChanges} className="bg-blue-500 hover:bg-blue-600">
            保存设置
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 角色管理 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-blue-600">角色管理</CardTitle>
              <CardDescription>管理系统中的用户角色</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {roles.map((role) => (
                  <div 
                    key={role.id} 
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedRole === role.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setSelectedRole(role.id)}
                  >
                    <h3 className="font-medium text-gray-900">{role.name}</h3>
                    <p className="text-sm text-gray-600 mt-1">{role.description}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      权限数量: {role.permissions.length}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 权限配置 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-blue-600">
                {currentRole?.name} - 权限配置
              </CardTitle>
              <CardDescription>
                为 {currentRole?.name} 角色配置具体权限
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {permissions.map((permission) => {
                  const hasPermission = currentRole?.permissions.includes(permission.id) || false;
                  return (
                    <div key={permission.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <Label htmlFor={permission.id} className="font-medium text-gray-900">
                          {permission.name}
                        </Label>
                        <p className="text-sm text-gray-600 mt-1">{permission.description}</p>
                      </div>
                      <Switch
                        id={permission.id}
                        checked={hasPermission}
                        onCheckedChange={() => handlePermissionToggle(permission.id)}
                      />
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 权限说明 */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-blue-600">权限说明</CardTitle>
            <CardDescription>各项权限的详细说明</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">基础权限</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• 用户管理：创建、编辑、删除用户账户</li>
                  <li>• 商户管理：管理商户信息和档案</li>
                  <li>• 评价管理：创建和管理评价记录</li>
                  <li>• 报告查看：查看系统报告和统计数据</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-2">高级权限</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• 系统配置：修改系统设置和参数</li>
                  <li>• 数据导出：导出系统数据</li>
                  <li>• 审计日志：查看系统操作日志</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}