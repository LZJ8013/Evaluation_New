'use client';

import { useState, useEffect, useCallback } from 'react';
import AdminNav from '@/components/admin-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Archive, RefreshCw } from 'lucide-react';

export default function EvaluationArchivesPage() {
  const [archives, setArchives] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [batchId, setBatchId] = useState('all');
  const [merchantNumber, setMerchantNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<any>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (batchId && batchId !== 'all') params.set('batchId', batchId);
      if (merchantNumber.trim()) params.set('merchantNumber', merchantNumber.trim());
      const [archivesRes, batchesRes] = await Promise.all([
        fetch(`/api/evaluations/archives?${params.toString()}`),
        fetch('/api/evaluations/batches'),
      ]);
      const archivesJson = await archivesRes.json();
      if (archivesJson.success) setArchives(archivesJson.data || []);
      const batchesJson = await batchesRes.json();
      setBatches(Array.isArray(batchesJson) ? batchesJson : batchesJson?.data || []);
    } finally {
      setLoading(false);
    }
  }, [batchId, merchantNumber]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center"><Archive className="mr-2 h-6 w-6" />评价归档备查</h1>
            <p className="text-sm text-gray-600 mt-1">评价批次结束并归档后，商户快照、评价数据、加减分、评分结果和当年评分标准统一留存于此。</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={batchId} onValueChange={setBatchId}>
              <SelectTrigger className="w-56"><SelectValue placeholder="选择批次" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部批次</SelectItem>
                {batches.map(b => (
                  <SelectItem key={b.batchId} value={b.batchId}>{b.name}（{b.batchId}）</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input className="w-44" placeholder="商户编号" value={merchantNumber} onChange={e => setMerchantNumber(e.target.value)} />
            <Button onClick={load} disabled={loading}><RefreshCw className="mr-1 h-4 w-4" />{loading ? '查询中...' : '查询'}</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className={selected ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <CardHeader>
              <CardTitle className="text-base">归档列表（{archives.length} 条）</CardTitle>
              <CardDescription>点击记录查看完整归档快照</CardDescription>
            </CardHeader>
            <CardContent>
              {archives.length === 0 && <div className="text-sm text-gray-500 py-6 text-center">暂无归档数据（批次结束时自动生成）</div>}
              <div className="space-y-2">
                {archives.map(item => (
                  <button
                    key={`${item.batchId}-${item.merchantNumber}`}
                    onClick={() => setSelected(item)}
                    className={`w-full text-left p-3 rounded border flex flex-wrap items-center justify-between gap-2 ${selected?.merchantNumber === item.merchantNumber && selected?.batchId === item.batchId ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'}`}
                  >
                    <div>
                      <div className="font-medium">{item.merchantName || item.merchantNumber} <span className="text-xs text-gray-500">({item.merchantNumber})</span></div>
                      <div className="text-xs text-gray-500">{item.batchName} ｜ {item.year} 年度 ｜ 批次 {item.batchId}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.scoreSnapshot && (
                        <Badge>{item.scoreSnapshot.totalScore ?? '-'} 分 / {item.scoreSnapshot.finalGrade ?? '-'} 级</Badge>
                      )}
                      <span className="text-xs text-gray-500">归档：{new Date(item.archivedAt).toLocaleString()}</span>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {selected && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">归档详情</CardTitle>
                <CardDescription>{selected.merchantName}（{selected.merchantNumber}）</CardDescription>
              </CardHeader>
              <CardContent>
                <TextareaPreview title="完整归档 JSON" value={selected} />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function TextareaPreview({ title, value }: { title: string; value: any }) {
  return (
    <div>
      <div className="text-xs font-medium text-gray-500 mb-1">{title}</div>
      <pre className="text-xs bg-gray-900 text-gray-100 p-3 rounded max-h-[560px] overflow-auto whitespace-pre-wrap break-all">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}
