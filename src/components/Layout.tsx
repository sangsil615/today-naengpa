import type { ReactNode } from 'react';
import {
  Bookmark,
  Refrigerator,
  Settings,
  Sparkles,
} from 'lucide-react';
import type { AppTab } from '../types';

interface LayoutProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  urgentCount: number;
  savedCount: number;
  hasApiKey: boolean;
  onOpenSettings: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Refrigerator }[] = [
  { id: 'fridge', label: '내 냉장고', icon: Refrigerator },
  { id: 'recommend', label: 'AI 추천', icon: Sparkles },
  { id: 'saved', label: '보관함', icon: Bookmark },
];

export function Layout({
  activeTab,
  onChangeTab,
  urgentCount,
  savedCount,
  hasApiKey,
  onOpenSettings,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F7] text-[#17201C]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E6ECE9]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onChangeTab('fridge')}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-xs group-hover:bg-emerald-600 transition-colors">
              <Refrigerator className="w-4.5 h-4.5" strokeWidth={2.2} />
            </div>
            <div>
              <span className="font-bold text-[17px] tracking-tight text-[#17201C]">
                오늘의 냉파
              </span>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="주 메뉴"
            className="hidden sm:flex items-center gap-1 bg-[#F2F5F3] p-1 rounded-xl"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              const badge =
                id === 'fridge' && urgentCount > 0
                  ? { count: urgentCount, urgent: true }
                  : id === 'saved' && savedCount > 0
                    ? { count: savedCount, urgent: false }
                    : null;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeTab(id)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-[#5C6B64] hover:text-[#17201C]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={active ? 2.2 : 1.8} />
                  <span>{label}</span>
                  {badge && (
                    <span
                      className={`ml-0.5 text-[11px] font-semibold px-1.5 py-0.2 rounded-full ${
                        badge.urgent
                          ? 'bg-rose-500 text-white'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {badge.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Settings / API Key Trigger */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#E6ECE9] bg-white hover:bg-[#F6F8F7] transition-colors cursor-pointer"
            aria-label="설정 및 API 키 관리"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                hasApiKey ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
            <span className="text-xs font-medium text-[#4A5952] hidden xs:inline sm:inline">
              {hasApiKey ? 'AI 연결됨' : 'API 키 설정'}
            </span>
            <Settings className="w-4 h-4 text-[#5C6B64]" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 sm:pb-12">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="모바일 하단 메뉴"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E6ECE9] pb-safe"
      >
        <div className="grid grid-cols-3 h-15 max-w-md mx-auto">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            const badge =
              id === 'fridge' && urgentCount > 0
                ? { count: urgentCount, urgent: true }
                : id === 'saved' && savedCount > 0
                  ? { count: savedCount, urgent: false }
                  : null;

            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                className={`relative flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-emerald-600' : 'text-[#73827B]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.8} />
                  {badge && (
                    <span
                      className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full text-[10px] font-bold ${
                        badge.urgent
                          ? 'bg-rose-500 text-white'
                          : 'bg-emerald-500 text-white'
                      }`}
                    >
                      {badge.count}
                    </span>
                  )}
                </div>
                <span className={`text-[11px] ${active ? 'font-semibold' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
