'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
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

// 从CSV文件解析的真实数据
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
  const [useNewData, setUseNewData] = useState(true); // 默认使用新数据

  // 更新当前日期和时间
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
  
  // 计算总体评分和商户数量
  const totalMerchants = useNewData 
    ? realEvaluationData.userProvidedData.totalMerchants 
    : Object.values(realEvaluationData.categories).reduce((sum, category) => sum + category.count, 0);
    
  const averageScore = useNewData 
    ? realEvaluationData.userProvidedData.totalScore 
    : Object.values(realEvaluationData.categories)
        .reduce((sum, category) => sum + (category.avgScore * category.count), 0) / totalMerchants;

  const excellentRate = useNewData 
    ? realEvaluationData.userProvidedData.excellentRate 
    : (((realEvaluationData.totalRatings.A + realEvaluationData.totalRatings.B) / totalMerchants) * 100).toFixed(1);

  // 获取评级分布数据
  const getRatingsData = () => {
    return useNewData 
      ? realEvaluationData.userProvidedData.ratings 
      : realEvaluationData.totalRatings;
  };

  // 获取评分区间数据
  const getScoreRangesData = () => {
    return useNewData 
      ? realEvaluationData.userProvidedData.scoreRanges 
      : realEvaluationData.scoreRanges;
  };

  // 柱状图配置 - 各业态评级分布
  const categoryRatingChartData = {
    labels: Object.keys(realEvaluationData.categories),
    datasets: [
      {
        label: 'A级(优秀)',
        data: Object.values(realEvaluationData.categories).map(cat => cat.ratings.A),
        backgroundColor: ratingColors.A,
      },
      {
        label: 'B级(良好)',
        data: Object.values(realEvaluationData.categories).map(cat => cat.ratings.B),
        backgroundColor: ratingColors.B,
      },
      {
        label: 'C级(一般)',
        data: Object.values(realEvaluationData.categories).map(cat => cat.ratings.C),
        backgroundColor: ratingColors.C,
      },
      {
        label: 'D级(较差)',
        data: Object.values(realEvaluationData.categories).map(cat => cat.ratings.D),
        backgroundColor: ratingColors.D,
      },
      {
        label: 'E级(危急)',
        data: Object.values(realEvaluationData.categories).map(cat => cat.ratings.E),
        backgroundColor: ratingColors.E,
      },
    ],
  };

  // 饼图配置 - 总体评级分布
  const ratingDistributionData = {
    labels: ['A级(优秀)', 'B级(良好)', 'C级(一般)', 'D级(较差)', 'E级(危急)'],
    datasets: [
      {
        data: [
          getRatingsData().A,
          getRatingsData().B,
          getRatingsData().C,
          getRatingsData().D,
          getRatingsData().E,
        ],
        backgroundColor: [
          ratingColors.A,
          ratingColors.B,
          ratingColors.C,
          ratingColors.D,
          ratingColors.E,
        ],
        borderWidth: 0,
        hoverOffset: 4,
      },
    ],
  };

  // 折线图配置 - 月度评分趋势
  const monthlyTrendData = {
    labels: realEvaluationData.monthlyTrend.months,
    datasets: [
      {
        label: '平均评分',
        data: realEvaluationData.monthlyTrend.scores,
        borderColor: '#00FFFF',
        backgroundColor: 'rgba(0, 255, 255, 0.2)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#FFFFFF',
        pointBorderColor: '#00FFFF',
        pointRadius: 4,
      },
    ],
  };

  // 图表选项
  const barChartOptions = {
    ...globalChartOptions,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      ...globalChartOptions.plugins,
      title: {
        ...globalChartOptions.plugins.title,
        display: true,
        text: '各业态评级分布',
      },
      legend: {
        ...globalChartOptions.plugins.legend,
        position: 'top' as const,
      },
    },
    scales: {
      ...globalChartOptions.scales,
      x: {
        ...globalChartOptions.scales.x,
        stacked: true,
      },
      y: {
        ...globalChartOptions.scales.y,
        stacked: true,
        beginAtZero: true,
      },
    },
  };

  const pieChartOptions = {
    ...globalChartOptions,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      ...globalChartOptions.plugins,
      title: {
        ...globalChartOptions.plugins.title,
        display: true,
        text: '总体评级分布',
      },
      legend: {
        ...globalChartOptions.plugins.legend,
        position: 'right' as const,
      },
    },
  };

  const lineChartOptions = {
    ...globalChartOptions,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      ...globalChartOptions.plugins,
      title: {
        ...globalChartOptions.plugins.title,
        display: true,
        text: '月度评分趋势',
      },
    },
    scales: {
      ...globalChartOptions.scales,
      y: {
        ...globalChartOptions.scales.y,
        min: 60,
        max: 100,
      },
    },
  };

  return (
    <main className="min-h-screen bg-[#001529] text-white overflow-hidden">
      {/* 顶部标题栏 */}
      <div className="relative w-full h-16 bg-[#002140] flex items-center justify-between px-6 border-b border-[#003366]">
        <div className="flex items-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-[#00FFFF] to-[#1E90FF] bg-clip-text text-transparent">
            商户评估系统 - 数据大屏 <span className="text-white text-lg ml-2">2024年12月秋季学期</span>
          </h1>
        </div>
        <div className="flex items-center space-x-8">
          <div className="flex items-center space-x-2">
            <span className="text-[#00FFFF]">日期:</span>
            <span className="text-white">{currentDate}</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-[#00FFFF]">时间:</span>
            <span className="text-white">{currentTime}</span>
          </div>
          <div className="space-x-2">
            <Button 
              variant="outline" 
              className="border-[#00FFFF] text-[#00FFFF] hover:bg-[#003366] hover:text-white font-medium"
              onClick={() => setUseNewData(!useNewData)}
            >
              {useNewData ? '查看历史数据' : '查看最新数据'}
            </Button>
            <Link href="/admin">
              <Button variant="outline" className="border-[#00FFFF] text-[#00FFFF] hover:bg-[#003366] hover:text-white font-medium">
                <span className="flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                  管理后台
                </span>
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" className="border-[#00FFFF] text-[#00FFFF] hover:bg-[#003366] hover:text-white font-medium">
                登录
              </Button>
            </Link>
            <Link href="/register">
              <Button className="bg-[#00FFFF] text-[#001529] hover:bg-[#00CCCC] font-medium">
                注册
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* 主体内容 */}
      <div className="p-6 grid grid-cols-12 gap-6">
        {/* 左侧数据卡片 */}
        <div className="col-span-3 space-y-6">
          <Card className="bg-[#002140] border-[#003366] overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#00FFFF] to-[#1E90FF]"></div>
            <CardHeader className="pb-2">
              <CardTitle className="text-[#00FFFF]">总体评分</CardTitle>
              <CardDescription className="text-[#00FFFF]">所有商户平均得分</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-end">
                <div className="text-5xl font-bold text-white">
                  {averageScore.toFixed(2)}
                </div>
                <div className="ml-2 text-xl text-[#00FFFF]">分</div>
              </div>
              <div className="mt-4 flex justify-between text-sm">
                <div>
                  <div className="text-[#00FFFF] text-opacity-80">总商户数</div>
                  <div className="text-white text-xl">{totalMerchants}</div>
                </div>
                <div>
                  <div className="text-[#00FFFF] text-opacity-80">优良率</div>
                  <div className="text-white text-xl">
                    {excellentRate}%
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#002140] border-[#003366] overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#1E90FF] to-[#4169E1]"></div>
            <CardHeader className="pb-2">
              <CardTitle className="text-[#1E90FF]">评级分布</CardTitle>
              <CardDescription className="text-[#1E90FF]">按评级等级统计</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(getRatingsData()).map(([rating, count]) => (
                  <div key={rating} className="flex items-center">
                    <div className="w-24 flex items-center">
                      <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: ratingColors[rating as keyof typeof ratingColors] }}></div>
                      <span className="text-white">{rating}级</span>
                    </div>
                    <div className="flex-1 h-2 bg-[#001529] rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full" 
                        style={{ 
                          width: `${(count / totalMerchants) * 100}%`, 
                          backgroundColor: ratingColors[rating as keyof typeof ratingColors] 
                        }}
                      ></div>
                    </div>
                    <div className="w-12 text-right text-white">{count}家</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#002140] border-[#003366] overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#4169E1] to-[#0000CD]"></div>
            <CardHeader className="pb-2">
              <CardTitle className="text-[#4169E1]">评分区间</CardTitle>
              <CardDescription className="text-[#4169E1]">按分数段统计</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(getScoreRangesData()).map(([range, count]) => (
                  <div key={range} className="flex items-center">
                    <div className="w-24 text-white">{range}分</div>
                    <div className="flex-1 h-2 bg-[#001529] rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full bg-[#4169E1]" 
                        style={{ width: `${(count / totalMerchants) * 100}%` }}
                      ></div>
                    </div>
                    <div className="w-12 text-right text-white">{count}家</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 中间图表区域 */}
        <div className="col-span-6 space-y-6">
          <Card className="bg-[#002140] border-[#003366] h-[calc(50vh-80px)] overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#00FFFF] to-[#0000CD]"></div>
            <CardContent className="p-6 h-full">
              <Bar data={categoryRatingChartData} options={barChartOptions} height="100%" />
            </CardContent>
          </Card>

          <Card className="bg-[#002140] border-[#003366] h-[calc(50vh-80px)] overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#00FFFF] to-[#0000CD]"></div>
            <CardContent className="p-6 h-full">
              <Line data={monthlyTrendData} options={lineChartOptions} height="100%" />
            </CardContent>
          </Card>
        </div>

        {/* 右侧图表区域 */}
        <div className="col-span-3 space-y-6">
          <Card className="bg-[#002140] border-[#003366] h-[calc(50vh-80px)] overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#00FFFF] to-[#0000CD]"></div>
            <CardContent className="p-6 h-full flex items-center justify-center">
              <Doughnut data={ratingDistributionData} options={pieChartOptions} />
            </CardContent>
          </Card>

          <Card className="bg-[#002140] border-[#003366] overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#00FFFF] to-[#0000CD]"></div>
            <CardHeader className="pb-2">
              <CardTitle className="text-[#00FFFF]">业态排名</CardTitle>
              <CardDescription className="text-[#00FFFF]">按平均评分排序</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(realEvaluationData.categories)
                  .sort((a, b) => b[1].avgScore - a[1].avgScore)
                  .slice(0, 5)
                  .map(([category, data], index) => (
                    <div key={category} className="flex items-center">
                      <div className="w-6 h-6 rounded-full bg-[#001529] flex items-center justify-center mr-2 text-white">
                        {index + 1}
                      </div>
                      <div className="flex-1 text-white">{category}</div>
                      <div className="w-16 text-right text-[#00FFFF]">{data.avgScore.toFixed(1)}分</div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#002140] border-[#003366] overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#00FFFF] to-[#0000CD]"></div>
            <CardHeader className="pb-2">
              <CardTitle className="text-[#00FFFF]">评级标准</CardTitle>
              <CardDescription className="text-[#00FFFF]">评分等级对照表</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-2 text-white">
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: ratingColors.A }}></div>
                  <span><strong>A级(优秀)</strong>: 90-100分</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: ratingColors.B }}></div>
                  <span><strong>B级(良好)</strong>: 80-89分</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: ratingColors.C }}></div>
                  <span><strong>C级(一般)</strong>: 70-79分</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: ratingColors.D }}></div>
                  <span><strong>D级(较差)</strong>: 60-69分</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: ratingColors.E }}></div>
                  <span><strong>E级(危急)</strong>: 0-59分</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 页脚 */}
      <footer className="mt-6 p-4 text-center text-sm text-[#00FFFF] text-opacity-70">
        <p>© 2024 商户评估系统 - 数据大屏</p>
      </footer>
    </main>
  );
}
