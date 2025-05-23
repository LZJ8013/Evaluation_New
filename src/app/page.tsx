'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation'; // 导入 useRouter
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler,
} from 'chart.js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// 注册Chart.js组件
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

// 从CSV文件解析的真实数据 (保留作为参考或备用)
const realEvaluationData = {
  // 按二级分类统计
  categories: {
    '餐厅': { count: 5, avgScore: 78.46, ratings: { A: 1, B: 3, C: 0, D: 1, E: 0 } },
    '咖啡厅': { count: 7, avgScore: 72.06, ratings: { A: 1, B: 0, C: 5, D: 1, E: 0 } },
    '超市': { count: 7, avgScore: 73.93, ratings: { A: 1, B: 3, C: 3, D: 0, E: 0 } },
    '便利店': { count: 8, avgScore: 49.11, ratings: { A: 0, B: 4, C: 1, D: 3, E: 0 } },
    '奶茶档口': { count: 1, avgScore: 76.52, ratings: { A: 0, B: 1, C: 0, D: 0, E: 0 } },
    '药店': { count: 2, avgScore: 90.77, ratings: { A: 1, B: 1, C: 0, D: 0, E: 0 } },
    '美容美发': { count: 10, avgScore: 61.47, ratings: { A: 0, B: 1, C: 5, D: 4, E: 0 } },
    '摄影': { count: 4, avgScore: 63.13, ratings: { A: 0, B: 2, C: 0, D: 2, E: 0 } },
    '银行证券类': { count: 5, avgScore: 91.47, ratings: { A: 4, B: 1, C: 0, D: 0, E: 0 } },
  },
  // 总体评级分布
  totalRatings: {
    A: 8,  // 优秀
    B: 16, // 良好
    C: 14, // 一般
    D: 11, // 较差
    E: 0   // 危急
  },
  // 月度趋势数据
  monthlyTrend: {
    months: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    scores: [75.2, 76.8, 74.5, 77.3, 79.1, 80.5, 81.2, 82.7, 81.9, 83.4, 84.2, 85.1],
    counts: [42, 45, 43, 46, 48, 49, 47, 50, 49, 51, 52, 49]
  },
  // 评分区间分布
  scoreRanges: {
    '90-100': 8,
    '80-89': 16,
    '70-79': 14,
    '60-69': 7,
    '0-59': 4
  },
  // 用户提供的新数据
  userProvidedData: {
    totalScore: 69.18,
    totalMerchants: 49,
    excellentRate: 49.0,
    ratings: {
      A: 8,
      B: 16,
      C: 14,
      D: 11,
      E: 0
    },
    scoreRanges: {
      '90-100': 8,
      '80-89': 16,
      '70-79': 14,
      '60-69': 7,
      '0-59': 4
    }
  }
};

// 评级颜色映射 - 科技蓝色调（增强对比度）
const ratingColors: Record<string, string> = {
  A: '#00FFFF', // 青色
  B: '#3498db', // 更亮的蓝色
  C: '#9b59b6', // 紫色
  D: '#f39c12', // 橙色
  E: '#e74c3c', // 红色
};

// 图表全局配置 - 科技风格（增强对比度）
const globalChartOptions = {
  color: '#FFFFFF',
  font: {
    family: '"Roboto", sans-serif',
  },
  plugins: {
    legend: {
      labels: {
        color: '#FFFFFF',
        font: {
          size: 12,
        }
      }
    },
    title: {
      color: '#FFFFFF',
      font: {
        size: 16,
        weight: 'bold' as const,
      }
    },
  },
  scales: {
    x: {
      ticks: { color: '#FFFFFF' },
      grid: { color: 'rgba(255, 255, 255, 0.2)' } // 增强网格线对比度
    },
    y: {
      ticks: { color: '#FFFFFF' },
      grid: { color: 'rgba(255, 255, 255, 0.2)' } // 增强网格线对比度
    }
  }
};

export default function Home() {
  const [activeTab, setActiveTab] = useState('overview');
  const [currentDate, setCurrentDate] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const [merchants, setMerchants] = useState<any[]>([]); // State to store fetched merchant data
  const [loading, setLoading] = useState(true); // Loading state
  const [error, setError] = useState<string | null>(null); // Error state
  const router = useRouter(); // 初始化 useRouter

  // Fetch merchant data from API
  useEffect(() => {
    const fetchMerchants = async () => {
      try {
        setLoading(true);
        // 暂时注释掉认证检查
        // const token = localStorage.getItem('authToken');
        // if (!token) {
        //   // 如果没有令牌，重定向到登录页
        //   router.push('/login');
        //   return; // 停止执行后续代码
        // }
  
        const response = await fetch('/api/merchants');
        // 移除认证头
        // const response = await fetch('/api/merchants', {
        //   headers: {
        //     'Authorization': `Bearer ${token}`,
        //   },
        // });
  
        // if (response.status === 401) {
        //   // 如果收到 401 未授权响应，重定向到登录页
        //   router.push('/login');
        //   return; // 停止执行后续代码
        // }
  
        if (!response.ok) {
          // 处理其他非 2xx 状态码错误
          throw new Error(`HTTP error! status: ${response.status}`);
        }
  
        const data = await response.json();
        setMerchants(data);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch merchants:', err);
        setError('无法加载商户数据');
        setMerchants([]); // Clear merchants on error
      } finally {
        setLoading(false);
      }
    };
  
    fetchMerchants();
  }, [router]); // 添加 router 到依赖数组

  // Update current date and time
  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      setCurrentDate(now.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }));
      setCurrentTime(now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };

    updateDateTime();
    const interval = setInterval(updateDateTime, 1000);
    return () => clearInterval(interval);
  }, []);
  
  // 计算总体评分和商户数量 based on fetched data
  const totalMerchants = merchants.length;
  
  // Calculate actual score calculation based on fetched merchant data structure
  const averageScore = totalMerchants > 0 
    ? merchants.reduce((sum, m) => sum + (m.rating || 0), 0) / totalMerchants 
    : 0;

  // Calculate actual rating distribution based on fetched merchant data structure
  const ratingsData = merchants.reduce((acc, m) => {
    const rating = calculateRating(m.rating || 0); // Use calculateRating helper
    acc[rating] = (acc[rating] || 0) + 1;
    return acc;
  }, { A: 0, B: 0, C: 0, D: 0, E: 0 });

  const excellentRate = totalMerchants > 0 
    ? (((ratingsData.A + ratingsData.B) / totalMerchants) * 100).toFixed(1)
    : '0.0';

  // Calculate actual score range calculation based on fetched merchant data structure
  const scoreRangesData = merchants.reduce((acc, m) => {
    const score = m.rating || 0;
    if (score >= 90) acc['90-100']++;
    else if (score >= 80) acc['80-89']++;
    else if (score >= 70) acc['70-79']++;
    else if (score >= 60) acc['60-69']++;
    else acc['0-59']++;
    return acc;
  }, { '90-100': 0, '80-89': 0, '70-79': 0, '60-69': 0, '0-59': 0 });

  // 柱状图配置 - 各业态评级分布 (根据实际数据结构调整)
  const categoryData = aggregateCategoryData(merchants);
  const categoryRatingChartData = {
    labels: Object.keys(categoryData),
    datasets: [
      {
        label: 'A级(优秀)',
        data: Object.values(categoryData).map(cat => cat.ratings.A),
        backgroundColor: ratingColors.A,
      },
      {
        label: 'B级(良好)',
        data: Object.values(categoryData).map(cat => cat.ratings.B),
        backgroundColor: ratingColors.B,
      },
      {
        label: 'C级(一般)',
        data: Object.values(categoryData).map(cat => cat.ratings.C),
        backgroundColor: ratingColors.C,
      },
      {
        label: 'D级(较差)',
        data: Object.values(categoryData).map(cat => cat.ratings.D),
        backgroundColor: ratingColors.D,
      },
      {
        label: 'E级(危急)',
        data: Object.values(categoryData).map(cat => cat.ratings.E),
        backgroundColor: ratingColors.E,
      },
    ],
  };

  // 饼图配置 - 总体评级分布
  const totalRatingChartData = {
    labels: ['A级(优秀)', 'B级(良好)', 'C级(一般)', 'D级(较差)', 'E级(危急)'],
    datasets: [
      {
        data: Object.values(ratingsData),
        backgroundColor: [ratingColors.A, ratingColors.B, ratingColors.C, ratingColors.D, ratingColors.E],
        borderColor: '#FFFFFF',
        borderWidth: 1,
      },
    ],
  };

  // 柱状图配置 - 评分区间分布
  const scoreRangeChartData = {
    labels: Object.keys(scoreRangesData),
    datasets: [
      {
        label: '商户数量',
        data: Object.values(scoreRangesData),
        backgroundColor: '#3498db',
      },
    ],
  };

  // 折线图配置 - 月度趋势 (需要实际月度数据)
  const monthlyTrendData = aggregateMonthlyTrendData(merchants);
  const monthlyTrendChartData = {
    labels: monthlyTrendData.months,
    datasets: [
      {
        label: '平均得分',
        data: monthlyTrendData.scores,
        borderColor: '#00FFFF',
        backgroundColor: 'rgba(0, 255, 255, 0.2)',
        fill: true,
        tension: 0.4,
      },
      {
        label: '评估商户数',
        data: monthlyTrendData.counts,
        borderColor: '#9b59b6',
        backgroundColor: 'rgba(155, 89, 182, 0.2)',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gray-900 text-white">
        <p className="text-xl">加载数据中...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gray-900 text-white">
        <p className="text-xl text-red-500">错误: {error}</p>
        <Button onClick={() => window.location.reload()} className="mt-4">重试</Button>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-8 md:p-12 lg:p-24 bg-gray-900 text-white">
      <div className="w-full max-w-6xl">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold">商户评估数据大屏</h1>
          <div className="flex flex-col items-end">
            <Link href="/home">
              <Button variant="outline" className="mb-2 bg-cyan-700 text-white border-cyan-600 hover:bg-cyan-600">返回主页</Button>
            </Link>
            <p className="text-sm md:text-base font-bold text-cyan-400">2024年秋季学期</p>
            <p className="text-sm md:text-base">{currentDate}</p>
            <p className="text-sm md:text-base">{currentTime}</p>
          </div>
        </div>

        {/* 核心指标卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gray-800 text-white border-gray-700">
            <CardHeader>
              <CardTitle className="text-xl md:text-2xl">总体平均分</CardTitle>
              <CardDescription className="text-gray-400">所有商户的平均评估得分</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl md:text-4xl font-bold text-cyan-400">{averageScore.toFixed(2)}</p>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 text-white border-gray-700">
            <CardHeader>
              <CardTitle className="text-xl md:text-2xl">商户总数</CardTitle>
              <CardDescription className="text-gray-400">参与评估的商户总数</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl md:text-4xl font-bold text-cyan-400">{totalMerchants}</p>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 text-white border-gray-700">
            <CardHeader>
              <CardTitle className="text-xl md:text-2xl">优良率 (A+B)</CardTitle>
              <CardDescription className="text-gray-400">评级为A或B的商户比例</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl md:text-4xl font-bold text-cyan-400">{excellentRate}%</p>
            </CardContent>
          </Card>
        </div>

        {/* 图表区域 */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-gray-800 text-white">
            <TabsTrigger value="overview">总览</TabsTrigger>
            <TabsTrigger value="category">业态分析</TabsTrigger>
            <TabsTrigger value="ratings">评级分布</TabsTrigger>
            <TabsTrigger value="trend">趋势分析</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 总体评级分布饼图 */}
              <Card className="bg-gray-800 text-white border-gray-700">
                <CardHeader>
                  <CardTitle>总体评级分布</CardTitle>
                </CardHeader>
                <CardContent>
                  {totalMerchants > 0 ? (
                    <Doughnut data={totalRatingChartData} options={{ ...globalChartOptions, plugins: { ...globalChartOptions.plugins, title: { ...globalChartOptions.plugins.title, text: '总体评级分布' } } }} />
                  ) : (
                    <p className="text-center text-gray-400">暂无数据</p>
                  )}
                </CardContent>
              </Card>

              {/* 评分区间分布柱状图 */}
              <Card className="bg-gray-800 text-white border-gray-700">
                <CardHeader>
                  <CardTitle>评分区间分布</CardTitle>
                </CardHeader>
                <CardContent>
                   {totalMerchants > 0 ? (
                    <Bar data={scoreRangeChartData} options={{ ...globalChartOptions, plugins: { ...(globalChartOptions.plugins || {}), title: { ...(globalChartOptions.plugins?.title || {}), display: true, text: '评分区间分布' } } }} />
                   ) : (
                    <p className="text-center text-gray-400">暂无数据</p>
                   )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="category" className="mt-6">
             <Card className="bg-gray-800 text-white border-gray-700">
                <CardHeader>
                  <CardTitle>各业态评级分布</CardTitle>
                </CardHeader>
                <CardContent>
                   {totalMerchants > 0 ? (
                    <Bar data={categoryRatingChartData} options={{ ...globalChartOptions, plugins: { ...(globalChartOptions.plugins || {}), title: { ...(globalChartOptions.plugins?.title || {}), display: true, text: '各业态评级分布' } } }} />
                   ) : (
                    <p className="text-center text-gray-400">暂无数据</p>
                   )}
                </CardContent>
              </Card>
          </TabsContent>

          <TabsContent value="ratings" className="mt-6">
             <Card className="bg-gray-800 text-white border-gray-700">
                <CardHeader>
                  <CardTitle>总体评级分布 (详细)</CardTitle>
                </CardHeader>
                <CardContent>
                   {totalMerchants > 0 ? (
                    <Doughnut data={totalRatingChartData} options={{ ...globalChartOptions, plugins: { ...(globalChartOptions.plugins || {}), title: { ...(globalChartOptions.plugins?.title || {}), display: true, text: '总体评级分布' } } }} />
                   ) : (
                    <p className="text-center text-gray-400">暂无数据</p>
                   )}
                </CardContent>
              </Card>
          </TabsContent>

          <TabsContent value="trend" className="mt-6">
             <Card className="bg-gray-800 text-white border-gray-700">
                <CardHeader>
                  <CardTitle>月度趋势分析</CardTitle>
                </CardHeader>
                <CardContent>
                   {totalMerchants > 0 ? (
                    <Line data={monthlyTrendChartData} options={{ ...globalChartOptions, plugins: { ...(globalChartOptions.plugins || {}), title: { ...(globalChartOptions.plugins?.title || {}), display: true, text: '月度趋势分析' } } }} />
                   ) : (
                    <p className="text-center text-gray-400">暂无数据</p>
                   )}
                </CardContent>
              </Card>
          </TabsContent>
        </Tabs>

        {/* 移除重复的返回主页按钮 */}
      </div>
    </main>
  );
}

// Helper function to calculate rating based on score (example logic)
function calculateRating(score: number): 'A' | 'B' | 'C' | 'D' | 'E' {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'E';
}

// Helper function to group merchants by category and calculate ratings
function aggregateCategoryData(merchants: any[]) {
  const categoryMap: Record<string, { count: number; ratings: Record<'A' | 'B' | 'C' | 'D' | 'E', number> }> = {};

  merchants.forEach(merchant => {
    const category = merchant.businessType || '未知分类';
    const rating = calculateRating(merchant.rating || 0);

    if (!categoryMap[category]) {
      categoryMap[category] = { count: 0, ratings: { A: 0, B: 0, C: 0, D: 0, E: 0 } };
    }

    categoryMap[category].count++;
    categoryMap[category].ratings[rating]++;
  });

  return categoryMap;
}

// Helper function to aggregate monthly trend data
function aggregateMonthlyTrendData(merchants: any[]) {
  const monthlyData: Record<string, { totalScore: number; count: number }> = {};

  merchants.forEach(merchant => {
    // Use evaluationDate if available, otherwise createdAt
    const date = merchant.evaluationDate ? new Date(merchant.evaluationDate) : (merchant.createdAt ? new Date(merchant.createdAt) : null);
    
    if (date) {
      const monthKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`; // e.g., "2023-11"
      const score = merchant.rating || 0;

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { totalScore: 0, count: 0 };
      }

      monthlyData[monthKey].totalScore += score;
      monthlyData[monthKey].count++;
    }
  });

  // Sort months chronologically
  const sortedMonthKeys = Object.keys(monthlyData).sort();

  const months = sortedMonthKeys.map(key => {
    const [year, month] = key.split('-');
    return `${parseInt(month, 10)}月`; // Format as "X月"
  });

  const scores = sortedMonthKeys.map(key => {
    const data = monthlyData[key];
    return data.count > 0 ? parseFloat((data.totalScore / data.count).toFixed(2)) : 0;
  });

  const counts = sortedMonthKeys.map(key => monthlyData[key].count);

  return { months, scores, counts };
}
