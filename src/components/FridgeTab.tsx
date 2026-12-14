import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  Plus,
  Refrigerator,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  INGREDIENT_CATEGORIES,
  QUICK_INGREDIENTS,
  inferCategory,
} from '../data/presets';
import type {
  FridgeItem,
  IngredientCategory,
  SeasoningItem,
  UrgencyLevel,
} from '../types';

interface FridgeTabProps {
  items: FridgeItem[];
  seasonings: SeasoningItem[];
  onAddItem: (name: string, urgency?: UrgencyLevel, memo?: string) => void;
  onUpdateUrgency: (id: string, urgency: UrgencyLevel) => void;
  onUpdateMemo: (id: string, memo: string) => void;
  onRemoveItem: (id: string) => void;
  onToggleSeasoning: (id: string) => void;
  onLoadStarterFridge: () => void;
  onGoRecommend: () => void;
}

const URGENCY_ORDER: Record<UrgencyLevel, number> = {
  today: 0,
  soon: 1,
  normal: 2,
};

const URGENCY_META: Record<
  UrgencyLevel,
  { label: string; shortLabel: string; activeClass: string }
> = {
  today: {
    label: '오늘 임박',
    shortLabel: '오늘',
    activeClass: 'bg-rose-500 text-white shadow-xs',
  },
  soon: {
    label: 'D-3 임박',
    shortLabel: 'D-3',
    activeClass: 'bg-rose-100 text-rose-700 font-semibold',
  },
  normal: {
    label: '여유',
    shortLabel: '여유',
    activeClass: 'bg-[#E9EFEA] text-[#35443E]',
  },
};

export function FridgeTab({
  items,
  seasonings,
  onAddItem,
  onUpdateUrgency,
  onUpdateMemo,
  onRemoveItem,
  onToggleSeasoning,
  onLoadStarterFridge,
  onGoRecommend,
}: FridgeTabProps) {
  const [inputName, setInputName] = useState('');
  const [inputMemo, setInputMemo] = useState('');
  const [inputUrgency, setInputUrgency] = useState<UrgencyLevel>('normal');
  const [chipCategory, setChipCategory] = useState<IngredientCategory | '전체'>('전체');
  const [seasoningOpen, setSeasoningOpen] = useState(false);
  const [editingMemoId, setEditingMemoId] = useState<string | null>(null);
  const [editingMemoText, setEditingMemoText] = useState('');

  const ownedNameSet = useMemo(
    () => new Set(items.map((i) => i.name.trim().toLowerCase())),
    [items]
  );

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const diff = URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency];
      if (diff !== 0) return diff;
      return b.addedAt - a.addedAt;
    });
  }, [items]);

  const urgentCount = useMemo(
    () => items.filter((i) => i.urgency === 'today' || i.urgency === 'soon').length,
    [items]
  );

  const ownedSeasoningCount = useMemo(
    () => seasonings.filter((s) => s.owned).length,
    [seasonings]
  );

  const filteredChips = useMemo(() => {
    if (chipCategory === '전체') return QUICK_INGREDIENTS;
    return QUICK_INGREDIENTS.filter((c) => c.category === chipCategory);
  }, [chipCategory]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputName.trim();
    if (!trimmed) return;
    onAddItem(trimmed, inputUrgency, inputMemo.trim() || undefined);
    setInputName('');
    setInputMemo('');
    setInputUrgency('normal');
  };

  const handleChipClick = (name: string) => {
    const existing = items.find(
      (i) => i.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (existing) {
      onRemoveItem(existing.id);
    } else {
      onAddItem(name, 'normal');
    }
  };

  const startMemoEdit = (item: FridgeItem) => {
    setEditingMemoId(item.id);
    setEditingMemoText(item.memo ?? '');
  };

  const commitMemoEdit = (id: string) => {
    onUpdateMemo(id, editingMemoText.trim());
    setEditingMemoId(null);
  };

  return (
    <div className="space-y-5">
      {/* Top Status Banner */}
      <section className="bg-white rounded-2xl border border-[#E6ECE9] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-600 tracking-wide uppercase">
            MY FRIDGE
          </p>
          <h1 className="text-lg sm:text-xl font-bold text-[#17201C] mt-0.5">
            {items.length === 0
              ? '냉장고 속 재료를 담아보세요'
              : urgentCount > 0
                ? `임박 재료 ${urgentCount}개부터 먼저 비워볼까요?`
                : `보유 중인 재료 ${items.length}개로 메뉴를 골라보세요`}
          </h1>
          <p className="text-sm text-[#5C6B64] mt-1">
            재료를 입력하고 임박 표시만 눌러두면 AI가 소진 순서대로 식단을 짜줘요.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onGoRecommend}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>이 재료로 추천받기</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </section>

      {/* Direct Ingredient Input Card */}
      <section className="bg-white rounded-2xl border border-[#E6ECE9] p-4 sm:p-5 space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 flex gap-2">
              <input
                type="text"
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
                placeholder="재료 직접 입력 (예: 대파, 두부, 베이컨)"
                className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-[#F6F8F7] border border-[#E2E9E5] text-sm text-[#17201C] placeholder:text-[#8A9992] focus:outline-none focus:border-emerald-500 focus:bg-white transition-colors"
              />
              <input
                type="text"
                value={inputMemo}
                onChange={(e) => setInputMemo(e.target.value)}
                placeholder="수량·메모 (선택)"
                className="w-28 sm:w-36 h-11 px-3 rounded-xl bg-[#F6F8F7] border border-[#E2E9E5] text-sm text-[#17201C] placeholder:text-[#8A9992] focus:outline-none focus:border-emerald-500 focus:bg-white transition-colors"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setInputUrgency((prev) =>
                    prev === 'normal' ? 'today' : prev === 'today' ? 'soon' : 'normal'
                  )
                }
                className={`h-11 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  inputUrgency === 'today'
                    ? 'bg-rose-500 border-rose-500 text-white'
                    : inputUrgency === 'soon'
                      ? 'bg-rose-50 border-rose-200 text-rose-600'
                      : 'bg-white border-[#E2E9E5] text-[#5C6B64] hover:bg-[#F6F8F7]'
                }`}
                title="클릭하여 임박 상태 전환"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{URGENCY_META[inputUrgency].label}</span>
              </button>

              <button
                type="submit"
                disabled={!inputName.trim()}
                className="flex-1 sm:flex-none h-11 px-4 rounded-xl bg-[#17201C] hover:bg-[#2B3732] disabled:bg-[#D5DDD9] disabled:text-[#8A9992] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                <span>추가</span>
              </button>
            </div>
          </div>
        </form>

        {/* Quick Select Chips */}
        <div className="pt-1 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#5C6B64]">
              자주 쓰는 자취 재료 원터치 추가
            </span>
          </div>

          {/* Category filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(['전체', ...INGREDIENT_CATEGORIES.filter((c) => c !== '기타')] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setChipCategory(cat)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    chipCategory === cat
                      ? 'bg-emerald-50 text-emerald-700 font-semibold'
                      : 'text-[#6A7972] hover:bg-[#F2F5F3]'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {filteredChips.map((chip) => {
              const isOwned = ownedNameSet.has(chip.name.toLowerCase());
              return (
                <button
                  key={chip.name}
                  type="button"
                  onClick={() => handleChipClick(chip.name)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                    isOwned
                      ? 'bg-emerald-500 border-emerald-500 text-white shadow-2xs'
                      : 'bg-white border-[#E2E9E5] text-[#35443E] hover:border-emerald-300 hover:bg-emerald-50/40'
                  }`}
                >
                  {isOwned ? (
                    <Check className="w-3 h-3" strokeWidth={2.5} />
                  ) : (
                    <Plus className="w-3 h-3 text-[#8A9992]" />
                  )}
                  <span>{chip.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Current Fridge Inventory */}
      <section className="bg-white rounded-2xl border border-[#E6ECE9] p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-bold text-[#17201C]">
              내 냉장고 목록
            </h2>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#F2F5F3] text-[#4A5952]">
              {items.length}개
            </span>
            {urgentCount > 0 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 inline-flex items-center gap-1">
                <Flame className="w-3 h-3" />
                임박 {urgentCount}
              </span>
            )}
          </div>
          {items.length > 0 && (
            <span className="text-[11px] text-[#7D8C85]">임박 순 자동 정렬</span>
          )}
        </div>

        {sortedItems.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-xl bg-[#F9FBFA] border border-dashed border-[#DCE4E0]">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <Refrigerator className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-[#17201C]">
              아직 등록된 식재료가 없어요
            </p>
            <p className="text-xs text-[#6A7972] mt-1">
              위에서 자주 쓰는 재료를 탭하거나, 예시 재료로 바로 체험해 보세요.
            </p>
            <button
              type="button"
              onClick={onLoadStarterFridge}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>자취생 기본 냉장고 채워보기 (7종)</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#EFF3F1]">
            {sortedItems.map((item) => {
              const isUrgent = item.urgency === 'today' || item.urgency === 'soon';
              const category = item.category || inferCategory(item.name);

              return (
                <li
                  key={item.id}
                  className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                    <span
                      className={`mt-1 sm:mt-0 w-2 h-2 rounded-full shrink-0 ${
                        item.urgency === 'today'
                          ? 'bg-rose-500'
                          : item.urgency === 'soon'
                            ? 'bg-rose-300'
                            : 'bg-emerald-400'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-sm font-semibold ${
                            isUrgent ? 'text-[#17201C]' : 'text-[#25312C]'
                          }`}
                        >
                          {item.name}
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-[#F2F5F3] text-[#6A7972]">
                          {category}
                        </span>
                        {item.urgency === 'today' && (
                          <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-600 inline-flex items-center gap-0.5">
                            <Flame className="w-3 h-3" />
                            오늘 임박
                          </span>
                        )}
                      </div>

                      {editingMemoId === item.id ? (
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingMemoText}
                            onChange={(e) => setEditingMemoText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                commitMemoEdit(item.id);
                              }
                              if (e.key === 'Escape') setEditingMemoId(null);
                            }}
                            placeholder="예: 반 모, 2알"
                            autoFocus
                            className="h-7 px-2 rounded-lg border border-emerald-400 text-xs bg-white focus:outline-none w-36"
                          />
                          <button
                            type="button"
                            onClick={() => commitMemoEdit(item.id)}
                            className="h-7 px-2 rounded-lg bg-emerald-500 text-white text-xs font-medium cursor-pointer"
                          >
                            저장
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingMemoId(null)}
                            className="h-7 w-7 flex items-center justify-center rounded-lg text-[#6A7972] hover:bg-[#F2F5F3] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startMemoEdit(item)}
                          className="mt-0.5 text-xs text-[#73827B] hover:text-emerald-600 transition-colors cursor-pointer"
                        >
                          {item.memo ? item.memo : '+ 수량·메모 추가'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right controls: urgency segmented pills + delete */}
                  <div className="flex items-center justify-between sm:justify-end gap-2 pl-4 sm:pl-0">
                    <div className="inline-flex items-center bg-[#F4F7F5] p-0.5 rounded-lg">
                      {(['today', 'soon', 'normal'] as UrgencyLevel[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => onUpdateUrgency(item.id, lvl)}
                          className={`px-2.5 py-1 rounded-md text-xs transition-all cursor-pointer ${
                            item.urgency === lvl
                              ? URGENCY_META[lvl].activeClass
                              : 'text-[#6A7972] hover:text-[#17201C]'
                          }`}
                        >
                          {URGENCY_META[lvl].shortLabel}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`${item.name} 삭제`}
                      className="p-1.5 rounded-lg text-[#8A9992] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Collapsible Basic Seasonings Card */}
      <section className="bg-white rounded-2xl border border-[#E6ECE9] overflow-hidden">
        <button
          type="button"
          onClick={() => setSeasoningOpen((v) => !v)}
          className="w-full px-4 sm:px-5 py-4 flex items-center justify-between text-left hover:bg-[#FAFDFB] transition-colors cursor-pointer"
        >
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-bold text-[#17201C]">
                내 기본 양념
              </h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                {ownedSeasoningCount} / {seasonings.length} 보유
              </span>
            </div>
            <p className="text-xs text-[#6A7972] mt-0.5">
              집에 없는 양념만 탭해서 꺼두면 AI가 그 양념을 피해 레시피를 짜줘요.
            </p>
          </div>
          {seasoningOpen ? (
            <ChevronUp className="w-5 h-5 text-[#6A7972] shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-[#6A7972] shrink-0" />
          )}
        </button>

        {seasoningOpen && (
          <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-[#EFF3F1]">
            <div className="flex flex-wrap gap-2 mt-3">
              {seasonings.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleSeasoning(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                    item.owned
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-[#F6F8F7] border-[#E2E9E5] text-[#8A9992] line-through'
                  }`}
                >
                  {item.owned && (
                    <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2.4} />
                  )}
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
