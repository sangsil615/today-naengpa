import {
  Bookmark,
  ChefHat,
  Clock,
  Flame,
  Lightbulb,
  ShoppingBasket,
  Users,
  X,
} from 'lucide-react';
import type { IngredientMatchStatus, Recipe } from '../types';

interface RecipeDetailModalProps {
  recipe: Recipe | null;
  isSaved: boolean;
  onToggleSave: (recipe: Recipe) => void;
  onClose: () => void;
}

const STATUS_STYLE: Record<
  IngredientMatchStatus,
  { badge: string; rowClass: string; badgeClass: string }
> = {
  urgent: {
    badge: '임박',
    rowClass: 'bg-rose-50/70 border-rose-200/80',
    badgeClass: 'bg-rose-500 text-white',
  },
  owned: {
    badge: '보유',
    rowClass: 'bg-emerald-50/60 border-emerald-200/70',
    badgeClass: 'bg-emerald-500 text-white',
  },
  seasoning: {
    badge: '양념',
    rowClass: 'bg-[#F6F8F7] border-[#E6ECE9]',
    badgeClass: 'bg-[#DCE4E0] text-[#4A5952]',
  },
  missing: {
    badge: '장보기',
    rowClass: 'bg-amber-50/60 border-amber-200 border-dashed',
    badgeClass: 'bg-amber-500 text-white',
  },
};

export function RecipeDetailModal({
  recipe,
  isSaved,
  onToggleSave,
  onClose,
}: RecipeDetailModalProps) {
  if (!recipe) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={recipe.title}
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-[#E6ECE9] max-h-[92vh] flex flex-col overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="px-5 py-4 border-b border-[#EFF3F1] flex items-start justify-between gap-3 bg-white">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F2F5F3] text-[#4A5952] text-[11px] font-semibold">
                <Clock className="w-3 h-3" />
                {recipe.cookTimeMinutes}분
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F2F5F3] text-[#4A5952] text-[11px] font-semibold">
                <ChefHat className="w-3 h-3" />
                {recipe.difficulty}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F2F5F3] text-[#4A5952] text-[11px] font-semibold">
                <Users className="w-3 h-3" />
                {recipe.servings}인분
              </span>
              {recipe.usedUrgentIngredients.length > 0 && (
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 text-[11px] font-semibold">
                  <Flame className="w-3 h-3" />
                  임박 {recipe.usedUrgentIngredients.length}개 소진
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-[#17201C] leading-snug">
              {recipe.title}
            </h2>
            <p className="text-xs text-[#5C6B64] mt-1 leading-relaxed">
              {recipe.summary}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(recipe)}
              aria-label={isSaved ? '찜 해제' : '레시피 찜하기'}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                  : 'border-[#E6ECE9] text-[#6A7972] hover:bg-[#F6F8F7]'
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
              className="p-2 rounded-xl text-[#6A7972] hover:bg-[#F2F5F3] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-6">
          {/* Ingredients */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#17201C]">
                필요한 재료 ({recipe.ingredients.length})
              </h3>
              {recipe.missingIngredients.length > 0 && (
                <span className="text-[11px] font-medium text-amber-700 inline-flex items-center gap-1">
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
                    className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${style.rowClass}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-md ${style.badgeClass}`}
                      >
                        {style.badge}
                      </span>
                      <span className="text-sm font-medium text-[#17201C] truncate">
                        {ing.name}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#5C6B64] shrink-0">
                      {ing.amount}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Steps */}
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-[#17201C]">조리 순서</h3>
            <ol className="space-y-3">
              {recipe.steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <p className="text-sm text-[#26332D] leading-relaxed flex-1">
                    {step}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          {/* Solo-cooking Tip */}
          {recipe.tip && (
            <section className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-100 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <Lightbulb className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-emerald-800">
                  자취 · 냉파 꿀팁
                </p>
                <p className="text-sm text-emerald-950/90 mt-0.5 leading-relaxed">
                  {recipe.tip}
                </p>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
