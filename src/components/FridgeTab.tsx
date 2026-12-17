import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  INGREDIENT_CATEGORIES,
  QUICK_INGREDIENTS,
  STORAGE_ZONES,
  inferStorage,
} from '../data/presets';
import type {
  FridgeItem,
  IngredientCategory,
  SeasoningItem,
  StorageZone,
  UrgencyLevel,
} from '../types';
import { FryMascot } from './FryMascot';

interface BatchDraftItem {
  name: string;
  memo?: string;
}

interface FridgeTabProps {
  items: FridgeItem[];
  seasonings: SeasoningItem[];
  resetSignal: number;
  onAddItemsBatch: (
    entries: { name: string; storage: StorageZone; urgency: UrgencyLevel; memo?: string }[]
  ) => void;
  onUpdateUrgency: (id: string, urgency: UrgencyLevel) => void;
  onUpdateStorage: (id: string, storage: StorageZone) => void;
  onUpdateMemo: (id: string, memo: string) => void;
  onRemoveItem: (id: string) => void;
  onClearAllItems: () => void;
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
  { label: string; shortLabel: string; dotColor: string; activeClass: string }
> = {
  today: {
    label: '오늘 임박',
    shortLabel: '오늘',
    dotColor: '#E05238',
    activeClass: 'bg-[#FFE4DC] text-[#B83B24] font-bold',
  },
  soon: {
    label: 'D-3 임박',
    shortLabel: 'D-3',
    dotColor: '#E5A100',
    activeClass: 'bg-[#FFF2CC] text-[#8F5F00] font-bold',
  },
  normal: {
    label: '여유',
    shortLabel: '여유',
    dotColor: '#3AA86E',
    activeClass: 'bg-[#E6F6EC] text-[#276E4A] font-bold',
  },
};

export function FridgeTab({
  items,
  seasonings,
  resetSignal,
  onAddItemsBatch,
  onUpdateUrgency,
  onUpdateStorage,
  onUpdateMemo,
  onRemoveItem,
  onClearAllItems,
  onToggleSeasoning,
  onLoadStarterFridge,
  onGoRecommend,
}: FridgeTabProps) {
  // Batch quick-add state
  const [inputName, setInputName] = useState('');
  const [inputMemo, setInputMemo] = useState('');
  const [batchQueue, setBatchQueue] = useState<BatchDraftItem[]>([]);
  const [batchStorage, setBatchStorage] = useState<StorageZone>('냉장');
  const [batchUrgency, setBatchUrgency] = useState<UrgencyLevel>('normal');
  const [chipCategory, setChipCategory] = useState<IngredientCategory | '전체'>('전체');

  // Fridge inventory filters
  const [zoneFilter, setZoneFilter] = useState<StorageZone | '전체'>('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Seasonings & inline memo edit
  const [seasoningOpen, setSeasoningOpen] = useState(false);
  const [editingMemoId, setEditingMemoId] = useState<string | null>(null);
  const [editingMemoText, setEditingMemoText] = useState('');

  useEffect(() => {
    if (resetSignal > 0) {
      setBatchQueue([]);
      setInputName('');
      setInputMemo('');
      setSearchQuery('');
      setZoneFilter('전체');
      setConfirmClearAll(false);
    }
  }, [resetSignal]);

  const ownedNameSet = useMemo(
    () => new Set(items.map((i) => i.name.trim().toLowerCase())),
    [items]
  );

  const queuedNameSet = useMemo(
    () => new Set(batchQueue.map((q) => q.name.trim().toLowerCase())),
    [batchQueue]
  );

  const urgentItems = useMemo(
    () => items.filter((i) => i.urgency === 'today' || i.urgency === 'soon'),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...items]
      .filter((item) => {
        const storage = item.storage ?? inferStorage(item.name);
        if (zoneFilter !== '전체' && storage !== zoneFilter) return false;
        if (q && !item.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const diff = URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency];
        if (diff !== 0) return diff;
        return b.addedAt - a.addedAt;
      });
  }, [items, zoneFilter, searchQuery]);

  const zoneCounts = useMemo(() => {
    const counts: Record<StorageZone, number> = { 냉장: 0, 냉동: 0, 실온: 0 };
    for (const item of items) {
      const z = item.storage ?? inferStorage(item.name);
      counts[z] += 1;
    }
    return counts;
  }, [items]);

  const ownedSeasoningCount = useMemo(
    () => seasonings.filter((s) => s.owned).length,
    [seasonings]
  );

  const filteredChips = useMemo(() => {
    if (chipCategory === '전체') return QUICK_INGREDIENTS;
    return QUICK_INGREDIENTS.filter((c) => c.category === chipCategory);
  }, [chipCategory]);

  // Add typed ingredient into batch queue (or submit directly if queue is empty and user wants fast single add)
  const handleQueueInput = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputName.trim();
    if (!trimmed) return;

    if (!queuedNameSet.has(trimmed.toLowerCase())) {
      setBatchQueue((prev) => [
        ...prev,
        { name: trimmed, memo: inputMemo.trim() || undefined },
      ]);
    }
    setInputName('');
    setInputMemo('');
  };

  const handleToggleChipInBatch = (name: string) => {
    const lower = name.toLowerCase();
    if (queuedNameSet.has(lower)) {
      setBatchQueue((prev) => prev.filter((q) => q.name.toLowerCase() !== lower));
      return;
    }
    setBatchQueue((prev) => [...prev, { name }]);
  };

  const handleCommitBatch = () => {
    const pendingEntries: BatchDraftItem[] = [...batchQueue];
    if (inputName.trim() && !queuedNameSet.has(inputName.trim().toLowerCase())) {
      pendingEntries.push({
        name: inputName.trim(),
        memo: inputMemo.trim() || undefined,
      });
    }
    if (pendingEntries.length === 0) return;

    onAddItemsBatch(
      pendingEntries.map((entry) => ({
        name: entry.name,
        storage: batchStorage,
        urgency: batchUrgency,
        memo: entry.memo,
      }))
    );
    setBatchQueue([]);
    setInputName('');
    setInputMemo('');
  };

  const cycleStorage = (item: FridgeItem) => {
    const current = item.storage ?? inferStorage(item.name);
    const nextIdx = (STORAGE_ZONES.indexOf(current) + 1) % STORAGE_ZONES.length;
    onUpdateStorage(item.id, STORAGE_ZONES[nextIdx]);
  };

  const startMemoEdit = (item: FridgeItem) => {
    setEditingMemoId(item.id);
    setEditingMemoText(item.memo ?? '');
  };

  const commitMemoEdit = (id: string) => {
    onUpdateMemo(id, editingMemoText.trim());
    setEditingMemoId(null);
  };

  const pendingTotal =
    batchQueue.length +
    (inputName.trim() && !queuedNameSet.has(inputName.trim().toLowerCase()) ? 1 : 0);

  return (
    <div className="space-y-5">
      {/* A-3 Warm Mascot Hero Card */}
      <section className="rounded-3xl bg-[#FFF6D6] border-[1.5px] border-[#F2DC9B] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <FryMascot
            mood={urgentItems.length > 0 ? 'urgent' : 'sunny'}
            size={60}
            floating
          />
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold text-[#E07A5F]">
              {items.length === 0
                ? '따뜻한 집밥 습관의 시작'
                : urgentItems.length > 0
                  ? '후라이가 급하게 불러요!'
                  : '오늘 냉장고 기분: 맑음'}
            </p>
            <h1 className="text-[17px] sm:text-xl font-black tracking-tight text-[#4A3B31] leading-snug">
              {items.length === 0
                ? '냉장고 속 재료를 담아보세요'
                : urgentItems.length > 0
                  ? `임박 재료 ${urgentItems.length}개가 기다리고 있어요`
                  : `보유 재료 ${items.length}개로 오늘 한 끼 골라볼까요?`}
            </h1>
            {urgentItems.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {urgentItems.slice(0, 4).map((u) => (
                  <span
                    key={u.id}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                      u.urgency === 'today'
                        ? 'bg-[#FFE4DC] text-[#B83B24]'
                        : 'bg-white text-[#8F5F00] border border-[#F2DC9B]'
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: URGENCY_META[u.urgency].dotColor }}
                    />
                    {u.name} {URGENCY_META[u.urgency].shortLabel}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onGoRecommend}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#4A3B31] hover:bg-[#3A2D25] text-[#FFFDF4] text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#FFE484]" />
            <span>이 재료로 추천받기</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </section>

      {/* Batch Quick-Add Card (100% Text-Only Ingredients) */}
      <section className="bg-white rounded-3xl border-[1.5px] border-[#EFE5D4] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-bold text-[#4A3B31]">
              재료 빠른 연속 추가
            </h2>
            <p className="text-xs text-[#8D7A6B] mt-0.5">
              여러 재료를 콕콕 골라 한 번에 냉장고에 넣을 수 있어요.
            </p>
          </div>
          {batchQueue.length > 0 && (
            <button
              type="button"
              onClick={() => setBatchQueue([])}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FFE4DC]/80 hover:bg-[#FFE4DC] text-xs font-bold text-[#B83B24] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>선택 전체 취소 ({batchQueue.length})</span>
            </button>
          )}
        </div>

        {/* Direct Text Input -> Add to Queue */}
        <form onSubmit={handleQueueInput} className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 flex gap-2">
            <input
              type="text"
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
              placeholder="재료명 직접 입력 (예: 애호박, 대패삼겹살)"
              className="flex-1 min-w-0 h-11 px-3.5 rounded-2xl bg-[#FFFDF4] border-[1.5px] border-[#EFE5D4] text-sm text-[#4A3B31] placeholder:text-[#A89687] focus:outline-none focus:border-[#4A3B31] focus:bg-white transition-colors"
            />
            <input
              type="text"
              value={inputMemo}
              onChange={(e) => setInputMemo(e.target.value)}
              placeholder="수량·메모 (선택)"
              className="w-28 sm:w-36 h-11 px-3 rounded-2xl bg-[#FFFDF4] border-[1.5px] border-[#EFE5D4] text-sm text-[#4A3B31] placeholder:text-[#A89687] focus:outline-none focus:border-[#4A3B31] focus:bg-white transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={!inputName.trim()}
            className="h-11 px-4 rounded-2xl bg-[#F7F1E5] hover:bg-[#EFE5D4] disabled:opacity-45 text-[#4A3B31] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            <span>대기열 담기</span>
          </button>
        </form>

        {/* Quick Select Text Chips (Multi-select into Batch) */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(['전체', ...INGREDIENT_CATEGORIES.filter((c) => c !== '기타')] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setChipCategory(cat)}
                  className={`shrink-0 px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    chipCategory === cat
                      ? 'bg-[#FFE484] text-[#4A3B31]'
                      : 'text-[#8D7A6B] hover:bg-[#F7F1E5]'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {filteredChips.map((chip) => {
              const inQueue = queuedNameSet.has(chip.name.toLowerCase());
              const alreadyOwned = ownedNameSet.has(chip.name.toLowerCase());

              return (
                <button
                  key={chip.name}
                  type="button"
                  onClick={() => handleToggleChipInBatch(chip.name)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border-[1.5px] transition-all cursor-pointer ${
                    inQueue
                      ? 'bg-[#4A3B31] border-[#4A3B31] text-[#FFFDF4]'
                      : alreadyOwned
                        ? 'bg-[#E6F6EC] border-[#BFE5CD] text-[#276E4A]'
                        : 'bg-[#FFFDF4] border-[#EFE5D4] text-[#4A3B31] hover:border-[#4A3B31]/40'
                  }`}
                >
                  {inQueue ? (
                    <Check className="w-3 h-3" strokeWidth={2.8} />
                  ) : (
                    <Plus className="w-3 h-3 opacity-60" />
                  )}
                  <span>{chip.name}</span>
                  {alreadyOwned && !inQueue && (
                    <span className="text-[10px] opacity-80">보유</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Storage Zone & Urgency Preset + Batch Queue Commit */}
        <div className="pt-3 border-t border-[#F4ECE0] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="block text-[11px] font-bold text-[#8D7A6B] mb-1.5">
                보관 위치
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {STORAGE_ZONES.map((zone) => (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setBatchStorage(zone)}
                    className={`h-9 rounded-xl text-xs font-bold border-[1.5px] transition-all cursor-pointer ${
                      batchStorage === zone
                        ? 'bg-[#4A3B31] border-[#4A3B31] text-[#FFFDF4]'
                        : 'bg-[#FFFDF4] border-[#EFE5D4] text-[#6E5B4E] hover:border-[#D6C7B2]'
                    }`}
                  >
                    {zone}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-bold text-[#8D7A6B] mb-1.5">
                소비기한 상태
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['today', 'soon', 'normal'] as UrgencyLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setBatchUrgency(lvl)}
                    className={`h-9 rounded-xl text-xs font-bold border-[1.5px] transition-all cursor-pointer ${
                      batchUrgency === lvl
                        ? 'bg-[#FFE484] border-[#E8C55A] text-[#4A3B31]'
                        : 'bg-[#FFFDF4] border-[#EFE5D4] text-[#6E5B4E] hover:border-[#D6C7B2]'
                    }`}
                  >
                    {URGENCY_META[lvl].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Staged Queue Chips */}
          {batchQueue.length > 0 && (
            <div className="p-3 rounded-2xl bg-[#FFFDF4] border-[1.5px] border-[#EFE5D4] space-y-2">
              <p className="text-[11px] font-bold text-[#8D7A6B]">
                냉장고에 들어갈 재료 ({batchQueue.length}개 · {batchStorage} ·{' '}
                {URGENCY_META[batchUrgency].shortLabel})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {batchQueue.map((q) => (
                  <span
                    key={q.name}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-[#EFE5D4] text-xs font-bold text-[#4A3B31]"
                  >
                    <span>
                      {q.name}
                      {q.memo ? ` (${q.memo})` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setBatchQueue((prev) => prev.filter((x) => x.name !== q.name))
                      }
                      aria-label={`${q.name} 대기열에서 제거`}
                      className="text-[#A89687] hover:text-[#B83B24] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={pendingTotal === 0}
            onClick={handleCommitBatch}
            className="w-full h-11 rounded-2xl bg-[#4A3B31] hover:bg-[#3A2D25] disabled:bg-[#E7DEC9] disabled:text-[#A89687] text-[#FFFDF4] text-sm font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {pendingTotal > 0
              ? `${pendingTotal}개 냉장고에 한 번에 추가하기 (${batchStorage})`
              : '위에서 재료를 입력하거나 칩을 눌러 담아보세요'}
          </button>
        </div>
      </section>

      {/* Current Fridge Inventory */}
      <section className="bg-white rounded-3xl border-[1.5px] border-[#EFE5D4] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-bold text-[#4A3B31]">내 냉장고 목록</h2>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#F7F1E5] text-[#6E5B4E]">
              {items.length}개
            </span>
            {urgentItems.length > 0 && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FFE4DC] text-[#B83B24]">
                임박 {urgentItems.length}
              </span>
            )}
          </div>
          {items.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-[#A89687] hidden sm:inline">
                임박 순 자동 정렬 · 보관위치 탭해서 변경
              </span>
              {!confirmClearAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border-[1.5px] border-[#EFE5D4] bg-[#FFFDF4] hover:bg-[#FFE4DC]/60 hover:border-[#F8C4B4] text-[11px] font-bold text-[#8D7A6B] hover:text-[#B83B24] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>전체 비우기</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FFE4DC] border border-[#F8C4B4]">
                  <span className="text-[11px] font-bold text-[#B83B24]">
                    모두 비울까요?
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="px-2 py-0.5 rounded-lg bg-white text-[11px] font-bold text-[#6E5B4E] cursor-pointer"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllItems();
                      setConfirmClearAll(false);
                    }}
                    className="px-2 py-0.5 rounded-lg bg-[#E05238] text-white text-[11px] font-bold cursor-pointer"
                  >
                    비우기
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Search + Storage Zone Tabs */}
        {items.length > 0 && (
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#A89687] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="재료명으로 빠르게 찾기 (예: 대파, 두부)"
                className="w-full h-10 pl-9 pr-3.5 rounded-2xl bg-[#FFFDF4] border-[1.5px] border-[#EFE5D4] text-xs font-medium text-[#4A3B31] placeholder:text-[#A89687] focus:outline-none focus:border-[#4A3B31] focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(['전체', ...STORAGE_ZONES] as const).map((zone) => {
                const active = zoneFilter === zone;
                const count = zone === '전체' ? items.length : zoneCounts[zone];
                return (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setZoneFilter(zone)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#4A3B31] text-[#FFFDF4]'
                        : 'bg-[#F7F1E5] text-[#8D7A6B] hover:text-[#4A3B31]'
                    }`}
                  >
                    {zone} {count}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-2xl bg-[#FFFDF4] border-[1.5px] border-dashed border-[#DFD2BC]">
            <div className="flex justify-center mb-3">
              <FryMascot mood="sunny" size={56} />
            </div>
            <p className="text-sm font-bold text-[#4A3B31]">
              아직 등록된 식재료가 없어요
            </p>
            <p className="text-xs text-[#8D7A6B] mt-1">
              위에서 자주 쓰는 재료를 여러 개 콕콕 눌러 한 번에 담아보세요.
            </p>
            <button
              type="button"
              onClick={onLoadStarterFridge}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#FFE484] hover:bg-[#FBD965] text-[#4A3B31] text-xs font-bold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>자취생 기본 냉장고 채워보기 (8종)</span>
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-8 text-center text-xs font-medium text-[#8D7A6B] bg-[#FFFDF4] rounded-2xl border border-[#EFE5D4]">
            해당 조건에 맞는 식재료가 없어요.
          </div>
        ) : (
          <ul className="space-y-2">
            {filteredItems.map((item) => {
              const storage = item.storage ?? inferStorage(item.name);
              const meta = URGENCY_META[item.urgency];
              const isUrgent = item.urgency === 'today';

              return (
                <li
                  key={item.id}
                  className={`p-3 sm:px-3.5 rounded-2xl border-[1.5px] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors ${
                    isUrgent
                      ? 'bg-[#FFF7F4] border-[#F8C4B4]'
                      : 'bg-[#FFFDF4] border-[#EFE5D4]'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                    <span
                      className="mt-1.5 sm:mt-0 w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.dotColor }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-bold text-[#4A3B31]">
                          {item.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => cycleStorage(item)}
                          title="탭하여 보관위치 변경 (냉장 → 냉동 → 실온)"
                          className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white border border-[#EFE5D4] text-[#8D7A6B] hover:border-[#4A3B31] hover:text-[#4A3B31] transition-colors cursor-pointer"
                        >
                          {storage}
                        </button>
                        {item.urgency === 'today' && (
                          <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded-lg bg-[#FFE4DC] text-[#B83B24]">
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
                            className="h-7 px-2.5 rounded-lg border-[1.5px] border-[#4A3B31] text-xs bg-white text-[#4A3B31] focus:outline-none w-36"
                          />
                          <button
                            type="button"
                            onClick={() => commitMemoEdit(item.id)}
                            className="h-7 px-2.5 rounded-lg bg-[#4A3B31] text-[#FFFDF4] text-xs font-bold cursor-pointer"
                          >
                            저장
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingMemoId(null)}
                            className="h-7 w-7 flex items-center justify-center rounded-lg text-[#8D7A6B] hover:bg-[#F7F1E5] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startMemoEdit(item)}
                          className="mt-0.5 text-xs text-[#8D7A6B] hover:text-[#4A3B31] transition-colors cursor-pointer"
                        >
                          {item.memo ? item.memo : '+ 수량·메모 추가'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Urgency pills + delete */}
                  <div className="flex items-center justify-between sm:justify-end gap-2 pl-4 sm:pl-0">
                    <div className="inline-flex items-center bg-white border border-[#EFE5D4] p-0.5 rounded-xl">
                      {(['today', 'soon', 'normal'] as UrgencyLevel[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => onUpdateUrgency(item.id, lvl)}
                          className={`px-2.5 py-1 rounded-lg text-xs transition-all cursor-pointer ${
                            item.urgency === lvl
                              ? URGENCY_META[lvl].activeClass
                              : 'text-[#A89687] hover:text-[#4A3B31]'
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
                      className="p-1.5 rounded-xl text-[#A89687] hover:text-[#B83B24] hover:bg-[#FFE4DC]/60 transition-colors cursor-pointer"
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
      <section className="bg-white rounded-3xl border-[1.5px] border-[#EFE5D4] overflow-hidden">
        <button
          type="button"
          onClick={() => setSeasoningOpen((v) => !v)}
          className="w-full px-4 sm:px-5 py-4 flex items-center justify-between text-left hover:bg-[#FFFDF4] transition-colors cursor-pointer"
        >
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-bold text-[#4A3B31]">내 기본 양념</h2>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#E6F6EC] text-[#276E4A]">
                {ownedSeasoningCount} / {seasonings.length} 보유
              </span>
            </div>
            <p className="text-xs text-[#8D7A6B] mt-0.5">
              집에 없는 양념만 탭해서 꺼두면 AI가 그 양념을 피해 레시피를 짜줘요.
            </p>
          </div>
          {seasoningOpen ? (
            <ChevronUp className="w-5 h-5 text-[#8D7A6B] shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-[#8D7A6B] shrink-0" />
          )}
        </button>

        {seasoningOpen && (
          <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-[#F4ECE0]">
            <div className="flex flex-wrap gap-2 mt-3">
              {seasonings.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleSeasoning(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border-[1.5px] transition-all cursor-pointer ${
                    item.owned
                      ? 'bg-[#E6F6EC] border-[#BFE5CD] text-[#276E4A]'
                      : 'bg-[#FFFDF4] border-[#EFE5D4] text-[#A89687] line-through'
                  }`}
                >
                  {item.owned && (
                    <Check className="w-3.5 h-3.5 text-[#276E4A]" strokeWidth={2.6} />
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
