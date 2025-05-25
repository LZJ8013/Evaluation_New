'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AdminNav } from '@/components/admin-nav';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SystemSettings {
  siteName: string;
  siteDescription: string;
  adminEmail: string;
  maxFileSize: number;
  enableNotifications: boolean;
  evaluationFormula: string;
  gradeThresholds: {
    excellent: number;
    good: number;
    average: number;
    poor: number;
  };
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
    evaluationFormula: '(企业实力 * 0.3) + (硬件设施 * 0.3) + (经营状况 * 0.4)',
    gradeThresholds: {
      excellent: 90,
      good: 80,
      average: 70,
      poor: 60
    },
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

  const handleThresholdChange = (grade: keyof typeof settings.gradeThresholds, value: number) => {
    setSettings(prev => ({
      ...prev,
      gradeThresholds: {
        ...prev.gradeThresholds,
        [grade]: value
      }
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
        evaluationFormula: '(企业实力 * 0.3) + (硬件设施 * 0.3) + (经营状况 * 0.4)',
        gradeThresholds: {
          excellent: 90,
          good: 80,
          average: 70,
          poor: 60
        },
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

          {/* 评价公式设置 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-blue-600">评价公式</CardTitle>
              <CardDescription>配置商户评价的计算公式</CardDescription>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="evaluationFormula">评价计算公式</Label>
                <Textarea
                  id="evaluationFormula"
                  value={settings.evaluationFormula}
                  onChange={(e) => handleInputChange('evaluationFormula', e.target.value)}
                  placeholder="请输入评价计算公式"
                  rows={3}
                />
              </div>
              <div className="mt-4">
                <p className="text-sm text-gray-600 mb-2">公式说明：</p>
                <ul className="text-xs text-gray-500 space-y-1">
                  <li>• 企业实力：评估企业的综合实力</li>
                  <li>• 硬件设施：评估硬件设备和设施</li>
                  <li>• 经营状况：评估经营管理状况</li>
                  <li>• 权重总和应为 1.0</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* 评级阈值设置 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-blue-600">评级阈值</CardTitle>
              <CardDescription>设置不同评级的分数阈值</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="excellent">优秀 (≥)</Label>
                <Input
                  id="excellent"
                  type="number"
                  value={settings.gradeThresholds.excellent}
                  onChange={(e) => handleThresholdChange('excellent', parseInt(e.target.value))}
                  min="0"
                  max="100"
                />
              </div>
              <div>
                <Label htmlFor="good">良好 (≥)</Label>
                <Input
                  id="good"
                  type="number"
                  value={settings.gradeThresholds.good}
                  onChange={(e) => handleThresholdChange('good', parseInt(e.target.value))}
                  min="0"
                  max="100"
                />
              </div>
              <div>
                <Label htmlFor="average">一般 (≥)</Label>
                <Input
                  id="average"
                  type="number"
                  value={settings.gradeThresholds.average}
                  onChange={(e) => handleThresholdChange('average', parseInt(e.target.value))}
                  min="0"
                  max="100"
                />
              </div>
              <div>
                <Label htmlFor="poor">较差 (≥)</Label>
                <Input
                  id="poor"
                  type="number"
                  value={settings.gradeThresholds.poor}
                  onChange={(e) => handleThresholdChange('poor', parseInt(e.target.value))}
                  min="0"
                  max="100"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}