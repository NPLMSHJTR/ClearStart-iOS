import type { ReactNode } from 'react';
import {
  LayoutGrid,
  ShieldCheck,
  FlaskConical,
  Download,
  BookOpen,
  Sun,
  Moon,
} from 'lucide-react';
import type { AppView } from '../types';

interface AppShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  enabledCount: number;
  totalCount: number;
  mitmHostCount: number;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: AppView; label: string; shortLabel: string; icon: typeof LayoutGrid }> = [
  { id: 'overview', label: '概览', shortLabel: '概览', icon: LayoutGrid },
  { id: 'rules', label: '规则库', shortLabel: '规则', icon: ShieldCheck },
  { id: 'test', label: '拦截测试', shortLabel: '测试', icon: FlaskConical },
  { id: 'export', label: '导出配置', shortLabel: '导出', icon: Download },
  { id: 'guide', label: '避坑指南', shortLabel: '指南', icon: BookOpen },
];

const VIEW_TITLES: Record<AppView, string> = {
  overview: '概览',
  rules: '规则库',
  test: '拦截测试',
  export: '导出配置',
  guide: '避坑指南',
};

function BrandMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[#0F62FE]"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" stroke="currentColor" strokeWidth="2" />
      <path d="M7.5 16.5L16.5 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M9.5 7.5H16.5V14.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AppShell({
  activeView,
  onNavigate,
  theme,
  onToggleTheme,
  enabledCount,
  totalCount,
  mitmHostCount,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F7F8FA] dark:bg-[#0B0F19] text-[#111827] dark:text-[#F3F4F6]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-[236px] md:shrink-0 md:sticky md:top-0 md:h-screen border-r border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827]">
        <div className="h-14 px-5 flex items-center gap-2.5 border-b border-[#E5E7EB] dark:border-[#1F2937]">
          <BrandMark />
          <span className="font-semibold tracking-tight text-[15px] text-[#111827] dark:text-[#F3F4F6] whitespace-nowrap shrink-0">
            净启 ClearStart
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="主导航">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#0F62FE]/10 text-[#0F62FE] dark:bg-[#0F62FE]/20 dark:text-[#60A5FA]'
                    : 'text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937]/70 hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-4 border-t border-[#E5E7EB] dark:border-[#1F2937] space-y-3">
          <div className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] space-y-1.5">
            <div className="flex items-center justify-between">
              <span>已启用规则</span>
              <span className="font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]">
                {enabledCount}/{totalCount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>MITM 域名</span>
              <span className="font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]">
                {mitmHostCount}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#1F2937] text-[13px] font-medium text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F7F8FA] dark:hover:bg-[#1F2937] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{theme === 'light' ? '切换深色外观' : '切换浅色外观'}</span>
            {theme === 'light' ? (
              <Moon className="w-4 h-4 shrink-0" />
            ) : (
              <Sun className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Desktop & Mobile) */}
        <header className="sticky top-0 z-30 h-14 px-4 md:px-8 flex items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F2937] bg-white/95 dark:bg-[#111827]/95 backdrop-blur-sm safe-top">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex md:hidden items-center gap-2 shrink-0">
              <BrandMark />
              <span className="font-semibold text-[15px] tracking-tight whitespace-nowrap">
                净启
              </span>
              <span className="text-[#9CA3AF]" aria-hidden="true">/</span>
            </div>
            <div className="hidden md:flex items-center gap-2 text-[13px] text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap shrink-0">
              <span>工作台</span>
              <span aria-hidden="true">/</span>
            </div>
            <h1 className="text-[14px] md:text-[15px] font-semibold text-[#111827] dark:text-[#F3F4F6] truncate">
              {VIEW_TITLES[activeView]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? '切换深色外观' : '切换浅色外观'}
              className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {activeView !== 'export' && (
              <button
                type="button"
                onClick={() => onNavigate('export')}
                className="inline-flex items-center gap-2 px-3.5 md:px-4 py-2 rounded-lg bg-[#0F62FE] hover:bg-[#004EEB] text-white text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>导出配置</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 md:px-8 py-6 md:py-8 pb-24 md:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Navigation (Compact, ≤ 56px + safe-area) */}
      <nav
        aria-label="底部导航"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#E5E7EB] dark:border-[#1F2937] bg-white/95 dark:bg-[#111827]/95 backdrop-blur-sm safe-bottom"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[50px] text-[11px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-[#0F62FE] dark:text-[#60A5FA]'
                    : 'text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
