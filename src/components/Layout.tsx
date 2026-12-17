import type { ReactNode } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Refrigerator,
  Settings,
  Sparkles,
} from 'lucide-react';
import type { AppTab } from '../types';
import { FryMascot } from './FryMascot';

interface LayoutProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  canGoBack: boolean;
  onGoBack: () => void;
  urgentCount: number;
  savedCount: number;
  hasApiKey: boolean;
  onOpenSettings: () => void;
  toastMessage?: string | null;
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
  canGoBack,
  onGoBack,
  urgentCount,
  savedCount,
  hasApiKey,
  onOpenSettings,
  toastMessage,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF4] text-[#4A3B31]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-[#FFFDF4]/95 backdrop-blur-md border-b-[1.5px] border-[#EFE5D4]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          {/* Left: Back Button (when navigable) + Brand */}
          <div className="flex items-center gap-2 min-w-0">
            {canGoBack && (
              <button
                type="button"
                onClick={onGoBack}
                aria-label="뒤로가기"
                className="w-9 h-9 rounded-xl border-[1.5px] border-[#EFE5D4] bg-white hover:bg-[#FFF6D6] text-[#4A3B31] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4.5 h-4.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onChangeTab('fridge')}
              className="flex items-center gap-2 text-left group cursor-pointer min-w-0"
            >
              <div className="w-9 h-9 rounded-2xl bg-[#FFF6D6] border-[1.5px] border-[#F2DC9B] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <FryMascot mood={urgentCount > 0 ? 'urgent' : 'sunny'} size={28} />
              </div>
              <div className="truncate">
                <span className="font-black text-[17px] tracking-tight text-[#4A3B31]">
                  오늘의 냉파
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav
            aria-label="주 메뉴"
            className="hidden sm:flex items-center gap-1 bg-[#F7F1E5] p-1 rounded-2xl border border-[#EFE5D4]"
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
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#FFE484] text-[#4A3B31] shadow-2xs'
                      : 'text-[#8D7A6B] hover:text-[#4A3B31]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={active ? 2.3 : 1.9} />
                  <span>{label}</span>
                  {badge && (
                    <span
                      className={`ml-0.5 text-[11px] font-bold px-1.5 py-0.2 rounded-full ${
                        badge.urgent
                          ? 'bg-[#E05238] text-white'
                          : 'bg-[#4A3B31] text-[#FFFDF4]'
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
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border-[1.5px] border-[#EFE5D4] bg-white hover:bg-[#FFF6D6]/50 transition-colors cursor-pointer"
            aria-label="설정 및 API 키 관리"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                hasApiKey ? 'bg-[#3AA86E]' : 'bg-[#E5A100]'
              }`}
            />
            <span className="text-xs font-bold text-[#6E5B4E] hidden sm:inline">
              {hasApiKey ? 'AI 연결됨' : 'API 키 설정'}
            </span>
            <Settings className="w-4 h-4 text-[#8D7A6B]" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 sm:pb-12">
        {children}
      </main>

      {/* Floating Cozy Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 sm:bottom-8 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#4A3B31] text-[#FFFDF4] text-xs font-bold shadow-lg flex items-center gap-2 whitespace-nowrap animate-slide-up"
        >
          <FryMascot mood="celebrate" size={24} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="모바일 하단 메뉴"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF4]/95 backdrop-blur-md border-t-[1.5px] border-[#EFE5D4] pb-safe"
      >
        <div className="grid grid-cols-3 h-15 max-w-md mx-auto px-3">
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
                className="relative flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              >
                <div
                  className={`relative px-4 py-1 rounded-full flex items-center gap-1 transition-colors ${
                    active
                      ? 'bg-[#FFE484] text-[#4A3B31]'
                      : 'text-[#A89687]'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" strokeWidth={active ? 2.4 : 1.9} />
                  {badge && (
                    <span
                      className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full text-[10px] font-bold ${
                        badge.urgent
                          ? 'bg-[#E05238] text-white'
                          : 'bg-[#4A3B31] text-[#FFFDF4]'
                      }`}
                    >
                      {badge.count}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[11px] ${
                    active
                      ? 'font-bold text-[#4A3B31]'
                      : 'font-medium text-[#A89687]'
                  }`}
                >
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
