import { useState } from 'react';
import {
  CalendarDays,
  Check,
  ChefHat,
  Clock,
  ShoppingBasket,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { MealPlan, Recipe } from '../types';
import { FryMascot } from './FryMascot';

interface SavedTabProps {
  savedPlans: MealPlan[];
  savedRecipes: Recipe[];
  onSelectRecipe: (recipe: Recipe) => void;
  onDeletePlan: (planId: string) => void;
  onDeleteRecipe: (recipeId: string) => void;
  onTogglePlanShoppingItem: (planId: string, itemName: string) => void;
  onGoRecommend: () => void;
}

export function SavedTab({
  savedPlans,
  savedRecipes,
  onSelectRecipe,
  onDeletePlan,
  onDeleteRecipe,
  onTogglePlanShoppingItem,
  onGoRecommend,
}: SavedTabProps) {
  const [subTab, setSubTab] = useState<'plans' | 'recipes'>('plans');

  return (
    <div className="space-y-5">
      {/* Sub-tab Switch */}
      <div className="bg-white rounded-3xl border-[1.5px] border-[#EFE5D4] p-1.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setSubTab('plans')}
          className={`h-10 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            subTab === 'plans'
              ? 'bg-[#4A3B31] text-[#FFFDF4]'
              : 'text-[#8D7A6B] hover:bg-[#FFFDF4]'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>저장한 식단표</span>
          <span className="text-xs opacity-80">({savedPlans.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('recipes')}
          className={`h-10 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            subTab === 'recipes'
              ? 'bg-[#4A3B31] text-[#FFFDF4]'
              : 'text-[#8D7A6B] hover:bg-[#FFFDF4]'
          }`}
        >
          <Utensils className="w-4 h-4" />
          <span>찜한 레시피</span>
          <span className="text-xs opacity-80">({savedRecipes.length})</span>
        </button>
      </div>

      {/* Saved Meal Plans */}
      {subTab === 'plans' && (
        <div className="space-y-4">
          {savedPlans.length === 0 ? (
            <div className="bg-white rounded-3xl border-[1.5px] border-dashed border-[#DFD2BC] py-12 px-5 text-center">
              <div className="flex justify-center mb-3">
                <FryMascot mood="sunny" size={56} />
              </div>
              <p className="text-sm font-bold text-[#4A3B31]">
                아직 저장된 식단표가 없어요
              </p>
              <p className="text-xs text-[#8D7A6B] mt-1">
                AI 추천 탭에서 식단을 생성한 뒤 보관함에 담아두면 언제든 꺼내볼 수 있어요.
              </p>
              <button
                type="button"
                onClick={onGoRecommend}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#4A3B31] hover:bg-[#3A2D25] text-[#FFFDF4] text-xs font-bold transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#FFE484]" />
                <span>냉파 식단 짜러 가기</span>
              </button>
            </div>
          ) : (
            savedPlans.map((plan) => (
              <article
                key={plan.id}
                className="bg-white rounded-3xl border-[1.5px] border-[#EFE5D4] overflow-hidden"
              >
                {/* Plan Header */}
                <div className="p-4 sm:p-5 border-b border-[#F4ECE0] flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#FFE484] text-[#4A3B31]">
                        {plan.daysCount}일 · {plan.servings}인분
                      </span>
                      <span className="text-[11px] text-[#A89687]">
                        {new Date(plan.createdAt).toLocaleDateString('ko-KR', {
                          month: 'short',
                          day: 'numeric',
                        })}{' '}
                        저장
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-[#4A3B31] mt-1.5">
                      {plan.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeletePlan(plan.id)}
                    aria-label="식단표 삭제"
                    className="p-1.5 rounded-xl text-[#A89687] hover:text-[#B83B24] hover:bg-[#FFE4DC]/60 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Shopping list if present */}
                {plan.shoppingList.length > 0 && (
                  <div className="px-4 sm:px-5 py-3 bg-[#FFF6D6]/60 border-b border-[#F4ECE0] space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#4A3B31]">
                      <ShoppingBasket className="w-3.5 h-3.5 text-[#E07A5F]" />
                      <span>장보기 체크리스트</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {plan.shoppingList.map((item) => (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => onTogglePlanShoppingItem(plan.id, item.name)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            item.checked
                              ? 'bg-white/60 border-[#EFE5D4] text-[#A89687] line-through'
                              : 'bg-white border-[#F2DC9B] text-[#4A3B31]'
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                              item.checked
                                ? 'bg-[#4A3B31] border-[#4A3B31] text-[#FFFDF4]'
                                : 'border-[#D6C7B2]'
                            }`}
                          >
                            {item.checked && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                          </span>
                          <span>{item.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Days & Meals */}
                <div className="divide-y divide-[#F4ECE0]">
                  {plan.days.map((dayObj) => (
                    <div key={dayObj.day} className="p-4 sm:px-5 space-y-2">
                      <p className="text-xs font-bold text-[#8D7A6B]">
                        {dayObj.label}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {dayObj.meals.map((slot) => (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => onSelectRecipe(slot.recipe)}
                            className="p-3 rounded-2xl bg-[#FFFDF4] hover:bg-[#FFF6D6]/60 border-[1.5px] border-[#EFE5D4] hover:border-[#E8C55A] text-left transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#FFE484] text-[#4A3B31]">
                                {slot.mealType}
                              </span>
                              <span className="text-[11px] text-[#8D7A6B]">
                                {slot.recipe.cookTimeMinutes}분
                              </span>
                            </div>
                            <p className="text-sm font-bold text-[#4A3B31] mt-1.5 truncate">
                              {slot.recipe.title}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Saved Individual Recipes */}
      {subTab === 'recipes' && (
        <div>
          {savedRecipes.length === 0 ? (
            <div className="bg-white rounded-3xl border-[1.5px] border-dashed border-[#DFD2BC] py-12 px-5 text-center">
              <div className="flex justify-center mb-3">
                <FryMascot mood="cooking" size={56} />
              </div>
              <p className="text-sm font-bold text-[#4A3B31]">
                아직 찜한 레시피가 없어요
              </p>
              <p className="text-xs text-[#8D7A6B] mt-1">
                마음에 드는 레시피의 북마크 아이콘을 눌러 모아보세요.
              </p>
              <button
                type="button"
                onClick={onGoRecommend}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#4A3B31] hover:bg-[#3A2D25] text-[#FFFDF4] text-xs font-bold transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#FFE484]" />
                <span>레시피 추천받으러 가기</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {savedRecipes.map((recipe) => (
                <div
                  key={recipe.id}
                  onClick={() => onSelectRecipe(recipe)}
                  className="bg-white rounded-3xl border-[1.5px] border-[#EFE5D4] hover:border-[#4A3B31]/50 p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFF6D6] text-[#8F5F00] text-[11px] font-bold">
                          <Clock className="w-3 h-3" />
                          {recipe.cookTimeMinutes}분
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F7F1E5] text-[#6E5B4E] text-[11px] font-bold">
                          <ChefHat className="w-3 h-3" />
                          {recipe.difficulty}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteRecipe(recipe.id);
                        }}
                        aria-label="찜한 레시피 삭제"
                        className="p-1.5 rounded-xl text-[#A89687] hover:text-[#B83B24] hover:bg-[#FFE4DC]/60 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <h3 className="text-[15px] font-bold text-[#4A3B31]">
                      {recipe.title}
                    </h3>
                    <p className="text-xs text-[#8D7A6B] line-clamp-2 leading-relaxed">
                      {recipe.summary}
                    </p>
                  </div>

                  {recipe.usedUrgentIngredients.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-[#F4ECE0]">
                      {recipe.usedUrgentIngredients.map((u) => (
                        <span
                          key={u}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFE4DC] text-[#B83B24] text-[11px] font-bold"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#E05238]" />
                          {u}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
