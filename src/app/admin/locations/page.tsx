'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin, History, Building2 } from 'lucide-react';
import AdminNav from '@/components/admin-nav';

interface OccupancyRecord {
  merchantNumber: string;
  locationId: string;
  locationKey: string;
  startYear: number;
  startSemester?: string;
  endYear?: number;
  endSemester?: string;
  status: 'active' | 'ended';
  periods?: string[];
  merchantName: string;
  displayName?: string;
  companyName?: string;
}

interface LocationRecord {
  locationId: string;
  locationKey: string;
  name: string;
  address: string;
  building?: string;
  area?: number;
  department?: string;
  status: 'active' | 'inactive';
  openedYear?: number;
  openedSemester?: string;
  closedYear?: number;
  closedSemester?: string;
  presencePeriods?: string[];
  notes?: string;
  anomalies?: string[];
  hasAnomaly?: boolean;
  currentMerchants?: OccupancyRecord[];
  occupancyHistory?: OccupancyRecord[];
  occupancyCount?: number;
}

function semesterLabel(semester?: string) {
  return String(semester || 'spring').toLowerCase() === 'autumn' ? '秋' : '春';
}

function periodText(year?: number, semester?: string) {
  if (!year) return '-';
  return `${year}${semesterLabel(semester)}`;
}

export default function AdminLocationsPage() {
  const [locations, setLocations] = useState<LocationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [anomalyOnly, setAnomalyOnly] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/locations?withHistory=1');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || '获取点位失败');
        setLocations(json.data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : '获取点位失败');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return locations.filter(loc => {
      if (statusFilter !== 'all' && loc.status !== statusFilter) return false;
      if (anomalyOnly && !loc.hasAnomaly && !(loc.anomalies || []).length) return false;
      if (!kw) return true;
      return (
        loc.name.toLowerCase().includes(kw) ||
        loc.address.toLowerCase().includes(kw) ||
        loc.locationId.toLowerCase().includes(kw) ||
        (loc.occupancyHistory || []).some(m =>
          `${m.displayName || m.merchantName} ${m.merchantName} ${m.companyName || ''} ${m.merchantNumber}`
            .toLowerCase()
            .includes(kw)
        )
      );
    });
  }, [locations, keyword, statusFilter, anomalyOnly]);

  const stats = useMemo(() => {
    const active = locations.filter(l => l.status === 'active').length;
    const inactive = locations.filter(l => l.status === 'inactive').length;
    const changed = locations.filter(l => {
      const history = l.occupancyHistory || [];
      const distinctMerchants = new Set(history.map(h => h.merchantNumber));
      return distinctMerchants.size > 1;
    }).length;
    const anomaly = locations.filter(l => l.hasAnomaly || (l.anomalies || []).length > 0).length;
    return { total: locations.length, active, inactive, changed, anomaly };
  }, [locations]);

  return (
    <>
      <AdminNav />
      <div className="container mx-auto py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <MapPin className="h-7 w-7" />
            点位管理
          </h1>
          <p className="text-muted-foreground mt-1">
            点位（房屋/摊位）与商户主体分开维护；同一铺位换商户时，点位保持不变，通过入驻历史记录变更。
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-sm text-gray-500">点位总数</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
              <div className="text-sm text-gray-500">当前在用</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-gray-600">{stats.inactive}</div>
              <div className="text-sm text-gray-500">已停用/撤点</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-purple-600">{stats.changed}</div>
              <div className="text-sm text-gray-500">曾更换商户的点位</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-600">{stats.anomaly}</div>
              <div className="text-sm text-gray-500">异常待核查点位</div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6 flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[220px]">
              <label className="text-xs text-gray-500">搜索点位/地址/当前商户</label>
              <Input
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
                placeholder="如：C楼、西区市场、蓝旗营、洗衣"
              />
            </div>
            <div className="w-40">
              <label className="text-xs text-gray-500">状态</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border border-gray-200 shadow-lg">
                  <SelectItem value="all">全部状态</SelectItem>
                  <SelectItem value="active">在用</SelectItem>
                  <SelectItem value="inactive">停用</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <button
              type="button"
              onClick={() => setAnomalyOnly(v => !v)}
              className={`text-sm px-3 py-2 rounded-md border transition-colors ${
                anomalyOnly
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-white text-red-600 border-red-200 hover:bg-red-50'
              }`}
            >
              仅看异常（{stats.anomaly}）
            </button>
            <div className="text-sm text-gray-500">共 {filtered.length} 个点位</div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="text-center py-16 text-gray-500">加载中...</div>
        ) : error ? (
          <div className="text-center py-16 text-red-500">{error}</div>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center text-gray-500">暂无点位数据</CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filtered.map(loc => {
              const history = loc.occupancyHistory || [];
              const current = loc.currentMerchants || [];
              const distinctCount = new Set(history.map(h => h.merchantNumber)).size;
              return (
                <Card key={loc.locationId}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base flex items-center gap-2">
                          <span className="font-mono text-xs text-gray-400">{loc.locationId}</span>
                          {loc.name}
                          <Badge
                            variant="outline"
                            className={
                              loc.status === 'active'
                                ? 'border-green-200 text-green-700'
                                : 'border-gray-300 text-gray-500'
                            }
                          >
                            {loc.status === 'active' ? '在用' : '停用'}
                          </Badge>
                          {distinctCount > 1 && (
                            <Badge className="bg-purple-100 text-purple-800">曾换商户</Badge>
                          )}
                          {(loc.hasAnomaly || (loc.anomalies || []).length > 0) && (
                            <Badge className="bg-red-100 text-red-700">异常待核查</Badge>
                          )}
                        </CardTitle>
                        <div className="text-sm text-gray-500 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3 w-3" />
                            {loc.address}
                          </span>
                          {loc.area !== undefined && <span>面积 {loc.area} ㎡</span>}
                          {loc.department && <span>归口：{loc.department}</span>}
                          {loc.openedYear && <span>启用：{periodText(loc.openedYear, loc.openedSemester)}</span>}
                          {loc.closedYear && <span>停用：{periodText(loc.closedYear, loc.closedSemester)}</span>}
                          {(loc.presencePeriods || []).length > 0 && (
                            <span>在点学期：{loc.presencePeriods!.join('、')}</span>
                          )}
                        </div>
                      </div>
                      <div className="text-right text-sm">
                        {current.length > 0 ? (
                          current.map(c => (
                            <div key={c.merchantNumber} className="text-green-700">
                              当前：{c.displayName || c.merchantName}
                              <span className="ml-1 text-xs text-gray-400 font-mono">{c.merchantNumber}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-gray-400">当前无在点商户</span>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {(loc.anomalies || []).length > 0 && (
                      <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                        <div className="font-medium mb-1">异常标注</div>
                        {(loc.anomalies || []).map((a, i) => (
                          <div key={i}>· {a}</div>
                        ))}
                      </div>
                    )}
                    {loc.notes && (
                      <div className="mb-3 text-xs text-gray-500">备注：{loc.notes}</div>
                    )}
                    {history.length === 0 ? (
                      <div className="text-xs text-gray-400">暂无入驻记录</div>
                    ) : (
                      <div className="border-t pt-3">
                        <div className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                          <History className="h-3 w-3" />
                          入驻历史（{history.length}）
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {history.map((h, idx) => (
                            <div
                              key={`${h.merchantNumber}-${h.startYear}-${h.startSemester}-${idx}`}
                              className={`text-xs rounded-md px-2 py-1 border ${
                                h.status === 'active'
                                  ? 'bg-green-50 border-green-200 text-green-800'
                                  : 'bg-gray-50 border-gray-200 text-gray-600'
                              }`}
                            >
                              <span className="font-medium">{h.displayName || h.merchantName}</span>
                              <span className="ml-1 text-gray-400 font-mono">{h.merchantNumber}</span>
                              <span className="ml-1">
                                {periodText(h.startYear, h.startSemester)}
                                {h.endYear ? ` → ${periodText(h.endYear, h.endSemester)}` : ' 至今'}
                              </span>
                              {h.companyName && (
                                <span className="ml-1 text-gray-500">· {h.companyName}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
