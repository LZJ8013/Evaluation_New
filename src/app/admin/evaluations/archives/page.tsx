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
                      {item.scoreSnapshot?.isZeroScore ? (
                        <Badge variant="secondary">未评分</Badge>
                      ) : item.scoreSnapshot && (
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
              <CardContent className="space-y-4 text-sm max-h-[70vh] overflow-auto">
                <section className="rounded-md bg-blue-50 border border-blue-100 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">最终得分 / 等级</span>
                    <span className="text-lg font-bold text-blue-700">
                      {selected.scoreSnapshot?.isZeroScore
                        ? '未评分'
                        : `${selected.scoreSnapshot?.totalScore ?? '-'} 分 · ${selected.scoreSnapshot?.finalGrade ?? '-'} 级`}
                    </span>
                  </div>
                  {selected.scoreSnapshot?.isZeroScore ? (
                    <div className="text-xs text-amber-700 mt-1">
                      历史空评价（0 分占位）：{selected.scoreSnapshot?.zeroScoreReason || '未评分'}
                    </div>
                  ) : (
                    <div className="text-xs text-gray-600 mt-1">
                      基础分 {selected.scoreSnapshot?.baseScore ?? '-'}（{selected.scoreSnapshot?.baseGrade ?? '-'} 级）
                      ｜ 加减分 {selected.scoreSnapshot?.specialPoints ?? 0}
                      {selected.scoreSnapshot?.gradeLabel ? `｜ ${selected.scoreSnapshot.gradeLabel}` : ''}
                    </div>
                  )}
                  {selected.scoreSnapshot?.breakdown?.scoreAdjustNote && (
                    <div className="text-xs text-amber-700 mt-1">
                      调整说明：{selected.scoreSnapshot.breakdown.scoreAdjustNote}
                    </div>
                  )}
                </section>

                <section>
                  <h3 className="font-semibold text-gray-800 mb-1">批次与规则</h3>
                  <div className="grid grid-cols-2 gap-1 text-gray-700">
                    <div>批次：{selected.batchName}（{selected.batchId}）</div>
                    <div>学期：{selected.year} 年{selected.semester === 'autumn' ? '秋季' : '春季'}</div>
                    <div className="col-span-2">评分规则：{selected.standardSnapshot?.name || selected.standardVersion}（版本 {selected.standardVersion}）</div>
                    <div className="col-span-2 text-gray-500 text-xs">归档时间：{new Date(selected.archivedAt).toLocaleString()}</div>
                  </div>
                </section>

                <section>
                  <h3 className="font-semibold text-gray-800 mb-1">维度得分</h3>
                  <div className="space-y-2">
                    {Object.values(selected.scoreSnapshot?.breakdown?.dimensions || {}).map((dim: any) => (
                      <div key={dim.key} className="border rounded p-2">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{dim.name}</span>
                          <span>{dim.subtotal} / {dim.maxScore}</span>
                        </div>
                        <div className="mt-1 space-y-1">
                          {(dim.items || []).map((item: any) => (
                            <div key={item.key} className="text-xs text-gray-600">
                              <span>{item.name}：{item.score} / {item.maxScore}</span>
                              {item.detail && <div className="text-gray-400">{item.detail}</div>}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="font-semibold text-gray-800 mb-1">加减分</h3>
                  {(selected.scoreSnapshot?.breakdown?.special?.items || []).length === 0 ? (
                    <div className="text-gray-500 text-xs">无加减分</div>
                  ) : (
                    <div className="space-y-1">
                      {(selected.scoreSnapshot.breakdown.special.items as any[]).map((item, i) => (
                        <div key={i} className="flex items-center justify-between text-xs">
                          <span>
                            {item.ruleName}
                            {item.officialRule ? `（${item.officialRule}）` : ''}
                          </span>
                          <span className={Number(item.points) >= 0 ? 'text-green-600' : 'text-red-600'}>
                            {Number(item.points) >= 0 ? '+' : ''}{item.points}
                          </span>
                        </div>
                      ))}
                      <div className="text-xs text-gray-500">
                        加分 {selected.scoreSnapshot.breakdown.special.totalBonus} ｜ 扣分 {selected.scoreSnapshot.breakdown.special.totalDeduction}
                      </div>
                    </div>
                  )}
                  {(selected.specialScoreSnapshots || []).length > 0 && (
                    <div className="mt-2 text-xs text-gray-600">
                      专项分：{(selected.specialScoreSnapshots as any[]).map((s) => `${s.name || s.type || '专项'} ${s.score ?? ''}`).join('；')}
                    </div>
                  )}
                </section>

                <section>
                  <h3 className="font-semibold text-gray-800 mb-1">录入摘要</h3>
                  <div className="grid grid-cols-2 gap-1 text-xs text-gray-700">
                    <div>营业面积：{selected.entrySnapshot?.totalArea ?? '-'} ㎡</div>
                    <div>社保人数：{selected.entrySnapshot?.socialInsuranceCount ?? '-'}</div>
                    <div>投诉件数：{selected.entrySnapshot?.complaintsCount ?? '-'}</div>
                    <div>检查得分：{selected.entrySnapshot?.checkScore ?? '-'}</div>
                    <div>部门评价：{selected.entrySnapshot?.departmentEvaluationScore ?? '-'}</div>
                    <div>官方汇总：{selected.entrySnapshot?.officialSummaryScore ?? '-'} 分 / {selected.entrySnapshot?.officialSummaryGrade ?? '-'} 级</div>
                    {selected.entrySnapshot?.remarks && <div className="col-span-2">备注：{selected.entrySnapshot.remarks}</div>}
                  </div>
                </section>

                <section>
                  <h3 className="font-semibold text-gray-800 mb-1">商户快照</h3>
                  <div className="text-xs text-gray-700">
                    {selected.merchantSnapshot?.location || '-'} ｜ {selected.merchantSnapshot?.department || '-'} ｜
                    {selected.merchantSnapshot?.primaryCategory || '-'}
                  </div>
                </section>

                <details>
                  <summary className="cursor-pointer text-xs text-blue-600 select-none">查看完整归档 JSON（技术人员核对）</summary>
                  <div className="mt-2">
                    <TextareaPreview title="完整归档 JSON" value={selected} />
                  </div>
                </details>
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
