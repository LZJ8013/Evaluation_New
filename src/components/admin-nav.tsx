'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Menu, MenuButton, MenuItems, MenuItem } from '@headlessui/react';
import {
  LayoutDashboard,
  Users,
  Settings,
  BarChart2,
  Database,
  Shield,
  Star,
  Building,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';
import UserInfo from '@/components/user-info';

export default function AdminNav() {
  const pathname = usePathname();
  const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);

  const handleMouseEnter = (menu: string) => {
    setHoveredMenu(menu);
  };

  const handleMouseLeave = () => {
    setHoveredMenu(null);
  };

  // 创建一个自定义的悬浮菜单组件
  const HoverMenu = ({ menuKey, trigger, children }: {
    menuKey: string;
    trigger: React.ReactNode;
    children: React.ReactNode;
  }) => {
    const [isOpen, setIsOpen] = useState(false);
    let timeoutId: NodeJS.Timeout;

    const handleMouseEnter = () => {
      clearTimeout(timeoutId);
      setIsOpen(true);
      setHoveredMenu(menuKey);
    };

    const handleMouseLeave = () => {
      timeoutId = setTimeout(() => {
        setIsOpen(false);
        setHoveredMenu(null);
      }, 150);
    };

    return (
      <div
        className="relative"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(v => !v)}
          className={cn(
            "flex items-center space-x-1 cursor-pointer px-3 py-2 rounded-md transition-colors duration-200",
            hoveredMenu === menuKey ? "bg-white/20" : "hover:bg-white/10"
          )}
        >
          {trigger}
        </button>
        {isOpen && (
          <div className="absolute top-full left-0 pt-1 z-50">
            <div
              className="w-48 bg-white border border-gray-200 rounded-md shadow-lg py-1"
              onClick={() => setIsOpen(false)}
            >
              {children}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <nav className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg">
      <div className="flex items-center space-x-4">
        <Link href="/admin" className="flex items-center group">
          <span className="text-xl font-bold transition-transform duration-300 group-hover:scale-105">
            管理后台
          </span>
        </Link>
        <div className="flex space-x-4">
          {/* 系统管理 Dropdown */}
          <HoverMenu
            menuKey="system"
            trigger={
              <>
                <Settings size={18} />
                <span>系统管理</span>
                <ChevronDown size={16} className={cn(
                  "transition-transform duration-200",
                  hoveredMenu === 'system' ? "rotate-180" : ""
                )} />
              </>
            }
          >
            <Link href="/admin/users" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Users size={16} />
              <span>用户管理</span>
            </Link>
            <Link href="/admin/permissions" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Shield size={16} />
              <span>权限管理</span>
            </Link>
            <Link href="/admin/settings" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Settings size={16} />
              <span>系统设置</span>
            </Link>
            <Link href="/admin/database" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Database size={16} />
              <span>数据库管理</span>
            </Link>
            <Link href="/admin/env-check" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Settings size={16} />
              <span>环境变量检查</span>
            </Link>
          </HoverMenu>

          {/* 商户管理 Dropdown */}
          <HoverMenu
            menuKey="merchants"
            trigger={
              <>
                <Building size={18} />
                <span>商户管理</span>
                <ChevronDown size={16} className={cn(
                  "transition-transform duration-200",
                  hoveredMenu === 'merchants' ? "rotate-180" : ""
                )} />
              </>
            }
          >
            <Link href="/admin/merchants" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Building size={16} />
              <span>商户列表</span>
            </Link>
            <Link href="/admin/locations" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Building size={16} />
              <span>点位管理</span>
            </Link>
            <Link href="/admin/merchants/new" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Building size={16} />
              <span>新增商户</span>
            </Link>
          </HoverMenu>

          {/* 评价管理 Dropdown */}
          <HoverMenu
            menuKey="evaluations"
            trigger={
              <>
                <Star size={18} />
                <span>评价管理</span>
                <ChevronDown size={16} className={cn(
                  "transition-transform duration-200",
                  hoveredMenu === 'evaluations' ? "rotate-180" : ""
                )} />
              </>
            }
          >
            <Link href="/admin/evaluations/parameters" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Star size={16} />
              <span>年度评价规则</span>
            </Link>
            <Link href="/admin/evaluations" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Star size={16} />
              <span>评价批次</span>
            </Link>
            <Link href="/admin/evaluations/entry" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Star size={16} />
              <span>基本情况录入</span>
            </Link>
            <Link href="/admin/evaluations/special-scores" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Star size={16} />
              <span>专项分数录入</span>
            </Link>
            <Link href="/admin/evaluations/scoring-records" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Star size={16} />
              <span>评分记录管理</span>
            </Link>
            <Link href="/admin/evaluations/archives" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Star size={16} />
              <span>评价归档备查</span>
            </Link>
            <Link href="/admin/analytics" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <BarChart2 size={16} />
              <span>数据分析</span>
            </Link>
            <Link href="/admin/reports" className="flex items-center space-x-2 w-full px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <BarChart2 size={16} />
              <span>评价报告</span>
            </Link>
          </HoverMenu>
        </div>
      </div>
      <div className="flex items-center space-x-4">
        <UserInfo />
        <Link
          href="/"
          className="flex items-center space-x-2 bg-white text-purple-600 px-4 py-2 rounded-full shadow-md transition-all duration-300 hover:shadow-lg hover:scale-105"
        >
          <ArrowRight size={18} />
          <span>返回数据大屏</span>
        </Link>
      </div>
    </nav>
  );
}