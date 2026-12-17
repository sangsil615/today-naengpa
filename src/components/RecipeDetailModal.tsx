import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChefHat,
  Clock,
  Lightbulb,
  ShoppingBasket,
  Users,
  X,
} from 'lucide-react';
import { inferStorage } from '../data/presets';
import type {
  ConsumeDecision,
  FridgeItem,
  IngredientMatchStatus,
  Recipe,
} from '../types';
import { FryMascot } from './FryMascot';

interface RecipeDetailModalProps {
  recipe: Recipe | null;
  fridge: FridgeItem[];
  isSaved: boolean;
  onToggleSave: (recipe: Recipe) => void;
  onCompleteCooking: (
    recipe: Recipe,
    decisions: Record<string, ConsumeDecision>
  ) => void;
  onClose: () => void;
}

const STATUS_STYLE: Record<
  IngredientMatchStatus,
  { badge: string; rowClass: string; badgeClass: string }
> = {
  urgent: {
    badge: '임박',
    rowClass: 'bg-[#FFE4DC]/70 border-[#F8C4B4]',
    badgeClass: 'bg-[#E05238] text-white',
  },
  owned: {
    badge: '보유',
    rowClass: 'bg-[#E6F6EC]/80 border-[#BFE5CD]',
    badgeClass: 'bg-[#3AA86E] text-white',
  },
  seasoning: {
    badge: '양념',
    rowClass: 'bg-white border-[#EFE5D4]',
    badgeClass: 'bg-[#F7F1E5] text-[#6E5B4E]',
  },
  missing: {
    badge: '장보기',
    rowClass: 'bg-[#FFF6D6]/70 border-[#F2DC9B] border-dashed',
    badgeClass: 'bg-[#E5A100] text-white',
  },
};

export function RecipeDetailModal({
  recipe,
  fridge,
  isSaved,
  onToggleSave,
  onCompleteCooking,
  onClose,
}: RecipeDetailModalProps) {
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
  const [showConsumeStep, setShowConsumeStep] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, ConsumeDecision>>({});

  // Match recipe ingredients against actual fridge items for the Consume Sheet
  const matchedFridgeItems = useMemo(() => {
    if (!recipe) return [];
    const seen = new Set<string>();
    const list: FridgeItem[] = [];

    for (const ing of recipe.ingredients) {
      if (ing.status !== 'urgent' && ing.status !== 'owned') continue;
      const clean = ing.name.trim();
      const matched = fridge.find(
        (f) =>
          !seen.has(f.id) &&
          (clean.includes(f.name.trim()) || f.name.trim().includes(clean))
      );
      if (matched) {
        seen.add(matched.id);
        list.push(matched);
      }
    }
    return list;
  }, [recipe, fridge]);

  useEffect(() => {
    setCheckedSteps([]);
    setShowConsumeStep(false);
    const initial: Record<string, ConsumeDecision> = {};
    for (const item of matchedFridgeItems) {
      initial[item.id] = item.urgency === 'today' ? 'all' : 'half';
    }
    setDecisions(initial);
  }, [recipe?.id, matchedFridgeItems]);

  if (!recipe) return null;

  const toggleStep = (index: number) => {
    setCheckedSteps((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const handleConfirmConsume = () => {
    onCompleteCooking(recipe, decisions);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#4A3B31]/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={recipe.title}
        className="w-full sm:max-w-xl bg-[#FFFDF4] rounded-t-3xl sm:rounded-3xl shadow-xl border-[1.5px] border-[#EFE5D4] max-h-[92vh] flex flex-col overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {!showConsumeStep ? (
          <>
            {/* Sticky Header */}
            <div className="px-5 py-4 border-b border-[#EFE5D4] space-y-2.5 bg-[#FFF6D6]">
              <div className="flex items-center justify-between sm:hidden">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#6E5B4E] hover:text-[#4A3B31] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>뒤로가기</span>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleSave(recipe)}
                    aria-label={isSaved ? '찜 해제' : '레시피 찜하기'}
                    className={`p-1.5 rounded-xl border-[1.5px] transition-colors cursor-pointer ${
                      isSaved
                        ? 'bg-[#FFE484] border-[#E8C55A] text-[#4A3B31]'
                        : 'bg-white border-[#EFE5D4] text-[#8D7A6B] hover:text-[#4A3B31]'
                    }`}
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={isSaved ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="레시피 닫기"
                    className="p-1.5 rounded-xl bg-white/80 text-[#8D7A6B] hover:bg-white cursor-pointer"
                  >
                    <X className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <FryMascot mood="cooking" size={48} className="hidden xs:block sm:block mt-0.5" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white text-[#6E5B4E] text-[11px] font-bold">
                      <Clock className="w-3 h-3" />
                      {recipe.cookTimeMinutes}분
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white text-[#6E5B4E] text-[11px] font-bold">
                      <ChefHat className="w-3 h-3" />
                      {recipe.difficulty}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white text-[#6E5B4E] text-[11px] font-bold">
                      <Users className="w-3 h-3" />
                      {recipe.servings}인분
                    </span>
                    {recipe.usedUrgentIngredients.length > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFE4DC] text-[#B83B24] text-[11px] font-bold">
                        임박 {recipe.usedUrgentIngredients.length}개 소진
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-black text-[#4A3B31] leading-snug">
                    {recipe.title}
                  </h2>
                  <p className="text-xs text-[#6E5B4E] mt-1 leading-relaxed">
                    {recipe.summary}
                  </p>
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleSave(recipe)}
                  aria-label={isSaved ? '찜 해제' : '레시피 찜하기'}
                  className={`p-2 rounded-xl border-[1.5px] transition-colors cursor-pointer ${
                    isSaved
                      ? 'bg-[#FFE484] border-[#E8C55A] text-[#4A3B31]'
                      : 'bg-white border-[#EFE5D4] text-[#8D7A6B] hover:text-[#4A3B31]'
                  }`}
                >
                  <Bookmark
                    className="w-4.5 h-4.5"
                    fill={isSaved ? 'currentColor' : 'none'}
                  />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="레시피 닫기"
                  className="p-2 rounded-xl bg-white/80 text-[#8D7A6B] hover:bg-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              </div>
            </div>

            {/* Scrollable Body (No timer — focused on ingredients & interactive steps) */}
            <div className="p-5 overflow-y-auto space-y-6 flex-1">
              {/* Ingredients */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#4A3B31]">
                    필요한 재료 ({recipe.ingredients.length})
                  </h3>
                  {recipe.missingIngredients.length > 0 && (
                    <span className="text-[11px] font-bold text-[#8F5F00] inline-flex items-center gap-1">
                      <ShoppingBasket className="w-3.5 h-3.5" />
                      장보기 {recipe.missingIngredients.length}개
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {recipe.ingredients.map((ing, idx) => {
                    const style = STATUS_STYLE[ing.status];
                    return (
                      <div
                        key={`${ing.name}_${idx}`}
                        className={`px-3 py-2 rounded-2xl border-[1.5px] flex items-center justify-between gap-2 ${style.rowClass}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-md ${style.badgeClass}`}
                          >
                            {style.badge}
                          </span>
                          <span className="text-sm font-bold text-[#4A3B31] truncate">
                            {ing.name}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-[#6E5B4E] shrink-0">
                          {ing.amount}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Interactive Cooking Steps */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#4A3B31]">
                    조리 순서 (완료한 단계를 탭해 체크)
                  </h3>
                  <span className="text-[11px] font-bold text-[#8D7A6B]">
                    {checkedSteps.length} / {recipe.steps.length}
                  </span>
                </div>
                <ol className="space-y-2.5">
                  {recipe.steps.map((step, idx) => {
                    const done = checkedSteps.includes(idx);
                    return (
                      <li key={idx}>
                        <button
                          type="button"
                          onClick={() => toggleStep(idx)}
                          className={`w-full text-left p-3 rounded-2xl border-[1.5px] flex items-start gap-3 transition-all cursor-pointer ${
                            done
                              ? 'bg-[#F7F1E5]/70 border-[#EFE5D4] opacity-70'
                              : 'bg-white border-[#EFE5D4] hover:border-[#4A3B31]/40'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                              done
                                ? 'bg-[#4A3B31] text-[#FFFDF4]'
                                : 'bg-[#FFE484] text-[#4A3B31]'
                            }`}
                          >
                            {done ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : idx + 1}
                          </span>
                          <p
                            className={`text-sm leading-relaxed flex-1 ${
                              done ? 'line-through text-[#8D7A6B]' : 'text-[#4A3B31]'
                            }`}
                          >
                            {step}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>

              {/* Solo-cooking Tip */}
              {recipe.tip && (
                <section className="p-4 rounded-2xl bg-[#FFF6D6] border-[1.5px] border-[#F2DC9B] flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#FFE484] text-[#4A3B31] flex items-center justify-center shrink-0">
                    <Lightbulb className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#8F5F00]">
                      자취 · 냉파 꿀팁
                    </p>
                    <p className="text-sm text-[#4A3B31] mt-0.5 leading-relaxed">
                      {recipe.tip}
                    </p>
                  </div>
                </section>
              )}
            </div>

            {/* Sticky Bottom CTA: Complete Cooking & Consume Sheet */}
            <div className="px-5 py-3.5 border-t border-[#EFE5D4] bg-[#FFFDF4]">
              <button
                type="button"
                onClick={() => setShowConsumeStep(true)}
                className="w-full h-12 rounded-2xl bg-[#4A3B31] hover:bg-[#3A2D25] text-[#FFFDF4] text-sm font-bold transition-colors cursor-pointer"
              >
                요리 완료하고 재료 털기
              </button>
            </div>
          </>
        ) : (
          /* A-3 STEP 06-B: Ingredient Consume Confirmation Sheet */
          <>
            <div className="px-5 py-4 border-b border-[#EFE5D4] flex items-center justify-between bg-[#FFF6D6]">
              <button
                type="button"
                onClick={() => setShowConsumeStep(false)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#6E5B4E] hover:text-[#4A3B31] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>레시피로 돌아가기</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="닫기"
                className="p-1.5 rounded-xl bg-white/80 text-[#8D7A6B] hover:bg-white cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              <div className="flex items-center gap-3">
                <FryMascot mood="celebrate" size={56} />
                <div>
                  <p className="text-[11px] font-bold text-[#E07A5F]">
                    {recipe.title} 조리 완료!
                  </p>
                  <h2 className="text-base sm:text-lg font-black text-[#4A3B31]">
                    사용한 재료를 정리할까요?
                  </h2>
                  <p className="text-xs text-[#8D7A6B] mt-0.5">
                    ‘전부 소진’은 냉장고에서 비워지고, ‘반 남김’은 메모가 업데이트돼요.
                  </p>
                </div>
              </div>

              {matchedFridgeItems.length === 0 ? (
                <div className="p-5 rounded-2xl bg-white border-[1.5px] border-[#EFE5D4] text-center text-xs text-[#8D7A6B]">
                  내 냉장고 목록과 바로 매칭되는 재료가 없어요. 완료 버튼을 눌러 집밥 기록을 마쳐보세요!
                </div>
              ) : (
                <div className="space-y-2.5">
                  {matchedFridgeItems.map((item) => {
                    const current = decisions[item.id] ?? 'half';
                    const storage = item.storage ?? inferStorage(item.name);

                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-2xl bg-white border-[1.5px] border-[#EFE5D4] space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#4A3B31]">
                            {item.name}
                          </span>
                          <span className="text-[11px] font-medium text-[#8D7A6B]">
                            {storage}
                            {item.memo ? ` · ${item.memo}` : ''}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              ['all', '전부 소진'],
                              ['half', '반 남김'],
                              ['keep', '그대로'],
                            ] as [ConsumeDecision, string][]
                          ).map(([val, label]) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() =>
                                setDecisions((prev) => ({ ...prev, [item.id]: val }))
                              }
                              className={`h-9 rounded-xl text-xs font-bold border-[1.5px] transition-all cursor-pointer ${
                                current === val
                                  ? 'bg-[#4A3B31] border-[#4A3B31] text-[#FFFDF4]'
                                  : 'bg-[#FFFDF4] border-[#EFE5D4] text-[#6E5B4E] hover:border-[#D6C7B2]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-[#EFE5D4] bg-[#FFFDF4]">
              <button
                type="button"
                onClick={handleConfirmConsume}
                className="w-full h-12 rounded-2xl bg-[#E07A5F] hover:bg-[#CA674D] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                정리 완료하고 오늘의 냉파 마치기
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
