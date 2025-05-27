'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AdminNav from '@/components/admin-nav';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings } from 'lucide-react';

interface SystemSettings {
  siteName: string;
  siteDescription: string;
  adminEmail: string;
  maxFileSize: number;
  enableNotifications: boolean;
  backupFrequency: string;
  sessionTimeout: number;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SystemSettings>({
    siteName: '商户评估系统',
    siteDescription: '专业的商户评估管理平台',
    adminEmail: 'admin@example.com',
    maxFileSize: 10,
    enableNotifications: true,
    backupFrequency: 'daily',
    sessionTimeout: 30
  });

  const [loading, setLoading] = useState(false);

  const handleInputChange = (field: keyof SystemSettings, value: any) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };



  const handleSaveSettings = async () => {
    setLoading(true);
    try {
      // 这里可以添加保存设置到后端的逻辑
      await new Promise(resolve => setTimeout(resolve, 1000)); // 模拟API调用
      alert('设置已保存成功！');
    } catch (error) {
      alert('保存设置失败，请重试。');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSettings = () => {
    if (confirm('确定要重置所有设置为默认值吗？')) {
      setSettings({
        siteName: '商户评估系统',
        siteDescription: '专业的商户评估管理平台',
        adminEmail: 'admin@example.com',
        maxFileSize: 10,
        enableNotifications: true,
        backupFrequency: 'daily',
        sessionTimeout: 30
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">系统设置</h1>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handleResetSettings}
            >
              重置默认
            </Button>
            <Button 
              onClick={handleSaveSettings} 
              disabled={loading}
              className="bg-blue-500 hover:bg-blue-600"
            >
              {loading ? '保存中...' : '保存设置'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* 基本设置 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-blue-600">基本设置</CardTitle>
              <CardDescription>系统的基本配置信息</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="siteName">网站名称</Label>
                <Input
                  id="siteName"
                  value={settings.siteName}
                  onChange={(e) => handleInputChange('siteName', e.target.value)}
                  placeholder="请输入网站名称"
                />
              </div>
              <div>
                <Label htmlFor="siteDescription">网站描述</Label>
                <Textarea
                  id="siteDescription"
                  value={settings.siteDescription}
                  onChange={(e) => handleInputChange('siteDescription', e.target.value)}
                  placeholder="请输入网站描述"
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="adminEmail">管理员邮箱</Label>
                <Input
                  id="adminEmail"
                  type="email"
                  value={settings.adminEmail}
                  onChange={(e) => handleInputChange('adminEmail', e.target.value)}
                  placeholder="请输入管理员邮箱"
                />
              </div>
            </CardContent>
          </Card>

          {/* 系统配置 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-blue-600">系统配置</CardTitle>
              <CardDescription>系统运行相关配置</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="maxFileSize">最大文件大小 (MB)</Label>
                <Input
                  id="maxFileSize"
                  type="number"
                  value={settings.maxFileSize}
                  onChange={(e) => handleInputChange('maxFileSize', parseInt(e.target.value))}
                  min="1"
                  max="100"
                />
              </div>
              <div>
                <Label htmlFor="sessionTimeout">会话超时时间 (分钟)</Label>
                <Input
                  id="sessionTimeout"
                  type="number"
                  value={settings.sessionTimeout}
                  onChange={(e) => handleInputChange('sessionTimeout', parseInt(e.target.value))}
                  min="5"
                  max="120"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="notifications"
                  checked={settings.enableNotifications}
                  onCheckedChange={(checked) => handleInputChange('enableNotifications', checked)}
                />
                <Label htmlFor="notifications">启用系统通知</Label>
              </div>
              <div>
                <Label htmlFor="backupFrequency">备份频率</Label>
                <Select 
                  value={settings.backupFrequency} 
                  onValueChange={(value) => handleInputChange('backupFrequency', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择备份频率" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hourly">每小时</SelectItem>
                    <SelectItem value="daily">每天</SelectItem>
                    <SelectItem value="weekly">每周</SelectItem>
                    <SelectItem value="monthly">每月</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>


        </div>
      </div>
    </div>
  );
}