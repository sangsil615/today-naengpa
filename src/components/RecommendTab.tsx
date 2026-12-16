import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CalendarDays,
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Clock,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  ShoppingBasket,
  SlidersHorizontal,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import {
  buildDemoMealPlan,
  buildDemoRecipes,
  buildDemoReplacementMeal,
} from '../data/demoData';
import {
  generateMealPlan,
  generateSingleRecipes,
  regenerateSingleMeal,
} from '../services/gemini';
import type {
  CookingTimeOption,
  DifficultyOption,
  FridgeItem,
  MealPlan,
  MealType,
  Recipe,
  RecommendConditions,
  RecommendMode,
  SeasoningItem,
} from '../types';
import { FryMascot } from './FryMascot';

interface RecommendTabProps {
  fridge: FridgeItem[];
  seasonings: SeasoningItem[];
  conditions: RecommendConditions;
  onChangeConditions: (next: RecommendConditions) => void;
  apiKey: string;
  onOpenSettings: () => void;
  onGoFridge: () => void;
  onSelectRecipe: (recipe: Recipe) => void;
  isRecipeSaved: (recipeId: string) => boolean;
  onToggleSaveRecipe: (recipe: Recipe) => void;
  isPlanSaved: (planId: string) => boolean;
  onSaveMealPlan: (plan: MealPlan) => void;
  singleRecipes: Recipe[];
  onSetSingleRecipes: (recipes: Recipe[]) => void;
  currentPlan: MealPlan | null;
  onSetCurrentPlan: (plan: MealPlan | null) => void;
}

const ALL_MEALS: MealType[] = ['아침', '점심', '저녁'];
const DAY_OPTIONS: (1 | 3 | 7)[] = [1, 3, 7];
const TIME_OPTIONS: CookingTimeOption[] = ['15분', '30분', '상관없음'];
const DIFFICULTY_OPTIONS: DifficultyOption[] = ['초보', '보통'];

export function RecommendTab({
  fridge,
  seasonings,
  conditions,
  onChangeConditions,
  apiKey,
  onOpenSettings,
  onGoFridge,
  onSelectRecipe,
  isRecipeSaved,
  onToggleSaveRecipe,
  isPlanSaved,
  onSaveMealPlan,
  singleRecipes,
  onSetSingleRecipes,
  currentPlan,
  onSetCurrentPlan,
}: RecommendTabProps) {
  const [mode, setMode] = useState<RecommendMode>('mealplan');
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [excludeInput, setExcludeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [regeneratingSlotId, setRegeneratingSlotId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDemoResult, setIsDemoResult] = useState(false);

  const urgentCount = useMemo(
    () => fridge.filter((i) => i.urgency === 'today' || i.urgency === 'soon').length,
    [fridge]
  );

  const toggleMeal = (meal: MealType) => {
    const exists = conditions.meals.includes(meal);
    if (exists && conditions.meals.length === 1) return;
    const nextMeals = exists
      ? conditions.meals.filter((m) => m !== meal)
      : ALL_MEALS.filter((m) => m === meal || conditions.meals.includes(m));
    onChangeConditions({ ...conditions, meals: nextMeals });
  };

  const addExcluded = () => {
    const trimmed = excludeInput.trim();
    if (!trimmed) return;
    if (!conditions.excludedIngredients.includes(trimmed)) {
      onChangeConditions({
        ...conditions,
        excludedIngredients: [...conditions.excludedIngredients, trimmed],
      });
    }
    setExcludeInput('');
  };

  const removeExcluded = (name: string) => {
    onChangeConditions({
      ...conditions,
      excludedIngredients: conditions.excludedIngredients.filter((e) => e !== name),
    });
  };

  const handleGenerate = async (useDemo = false) => {
    if (fridge.length === 0 && !useDemo) {
      setError('먼저 [내 냉장고] 탭에서 보유 중인 식재료를 1개 이상 추가해 주세요.');
      return;
    }

    setError(null);
    setLoading(true);
    setIsDemoResult(useDemo);

    try {
      if (useDemo) {
        await new Promise((r) => setTimeout(r, 450));
        if (mode === 'recipe') {
          const demoRecipes = buildDemoRecipes(fridge, seasonings, conditions);
          onSetSingleRecipes(demoRecipes);
        } else {
          const demoPlan = buildDemoMealPlan(fridge, seasonings, conditions);
          onSetCurrentPlan(demoPlan);
        }
        setFiltersOpen(false);
        return;
      }

      if (!apiKey.trim()) {
        setError('AI 추천을 사용하려면 Gemini API 키를 설정하거나 샘플 체험을 눌러보세요.');
        return;
      }

      if (mode === 'recipe') {
        const recipes = await generateSingleRecipes(
          apiKey,
          fridge,
          seasonings,
          conditions
        );
        onSetSingleRecipes(recipes);
      } else {
        const plan = await generateMealPlan(apiKey, fridge, seasonings, conditions);
        onSetCurrentPlan(plan);
      }
      setFiltersOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '추천 생성에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateSlot = async (
    dayIndex: number,
    slotId: string,
    mealType: MealType,
    currentTitle: string
  ) => {
    if (!currentPlan) return;
    setError(null);
    setRegeneratingSlotId(slotId);

    try {
      let replacement: Recipe;
      if (isDemoResult || !apiKey.trim()) {
        await new Promise((r) => setTimeout(r, 350));
        replacement = buildDemoReplacementMeal(
          currentTitle,
          fridge,
          seasonings,
          conditions
        );
      } else {
        const allTitles = currentPlan.days.flatMap((d) =>
          d.meals.map((m) => m.recipe.title)
        );
        replacement = await regenerateSingleMeal(
          apiKey,
          fridge,
          seasonings,
          conditions,
          mealType,
          allTitles
        );
      }

      const updatedDays = currentPlan.days.map((d, idx) => {
        if (idx !== dayIndex) return d;
        return {
          ...d,
          meals: d.meals.map((m) =>
            m.id === slotId ? { ...m, recipe: replacement } : m
          ),
        };
      });

      onSetCurrentPlan({
        ...currentPlan,
        days: updatedDays,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : '끼니 교체에 실패했습니다.');
    } finally {
      setRegeneratingSlotId(null);
    }
  };

  const toggleShoppingItem = (name: string) => {
    if (!currentPlan) return;
    onSetCurrentPlan({
      ...currentPlan,
      shoppingList: currentPlan.shoppingList.map((item) =>
        item.name === name ? { ...item, checked: !item.checked } : item
      ),
    });
  };

  const hasResult =
    mode === 'recipe' ? singleRecipes.length > 0 : currentPlan !== null;

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="bg-white rounded-3xl border-[1.5px] border-[#EFE5D4] p-1.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setMode('mealplan')}
          className={`h-11 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            mode === 'mealplan'
              ? 'bg-[#FFE484] text-[#4A3B31] shadow-2xs'
              : 'text-[#8D7A6B] hover:bg-[#FFFDF4]'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>냉파 식단 짜기</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('recipe')}
          className={`h-11 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            mode === 'recipe'
              ? 'bg-[#FFE484] text-[#4A3B31] shadow-2xs'
              : 'text-[#8D7A6B] hover:bg-[#FFFDF4]'
          }`}
        >
          <Utensils className="w-4 h-4" />
          <span>단품 레시피 추천</span>
        </button>
      </div>

      {/* Compact Fridge Context Bar */}
      <div className="bg-white rounded-2xl border-[1.5px] border-[#EFE5D4] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm">
          <span className="font-bold text-[#4A3B31]">
            내 냉장고 {fridge.length}개
          </span>
          {urgentCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFE4DC] text-[#B83B24] text-xs font-bold">
              임박 {urgentCount}개
            </span>
          )}
          <span className="text-[#8D7A6B] text-xs hidden sm:inline">
            · 기본 양념 {seasonings.filter((s) => s.owned).length}종 보유
          </span>
        </div>
        <button
          type="button"
          onClick={onGoFridge}
          className="text-xs font-bold text-[#E07A5F] hover:text-[#B83B24] shrink-0 cursor-pointer"
        >
          재료 수정
        </button>
      </div>

      {/* Conditions Card */}
      <section className="bg-white rounded-3xl border-[1.5px] border-[#EFE5D4] overflow-hidden">
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#FFFDF4] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-[#E07A5F] shrink-0" />
            <span className="text-sm font-bold text-[#4A3B31] shrink-0">추천 조건 설정</span>
            <span className="text-xs text-[#8D7A6B] truncate">
              {mode === 'mealplan'
                ? `${conditions.days}일 · ${conditions.meals.join('/')} · ${conditions.servings}인분`
                : `${conditions.servings}인분 · ${conditions.maxTime} · ${conditions.difficulty}`}
            </span>
          </div>
          {filtersOpen ? (
            <ChevronUp className="w-4.5 h-4.5 text-[#8D7A6B] shrink-0" />
          ) : (
            <ChevronDown className="w-4.5 h-4.5 text-[#8D7A6B] shrink-0" />
          )}
        </button>

        {filtersOpen && (
          <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[#F4ECE0] space-y-4">
            {/* Mealplan-only options */}
            {mode === 'mealplan' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#8D7A6B] mb-2">
                    식단 기간
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {DAY_OPTIONS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => onChangeConditions({ ...conditions, days: d })}
                        className={`h-9 rounded-xl text-xs font-bold border-[1.5px] transition-all cursor-pointer ${
                          conditions.days === d
                            ? 'bg-[#4A3B31] border-[#4A3B31] text-[#FFFDF4]'
                            : 'bg-[#FFFDF4] border-[#EFE5D4] text-[#6E5B4E] hover:border-[#D6C7B2]'
                        }`}
                      >
                        {d}일
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#8D7A6B] mb-2">
                    하루 끼니 선택 (복수 선택)
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ALL_MEALS.map((m) => {
                      const active = conditions.meals.includes(m);
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => toggleMeal(m)}
                          className={`h-9 rounded-xl text-xs font-bold border-[1.5px] inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
                            active
                              ? 'bg-[#4A3B31] border-[#4A3B31] text-[#FFFDF4]'
                              : 'bg-[#FFFDF4] border-[#EFE5D4] text-[#6E5B4E] hover:border-[#D6C7B2]'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" strokeWidth={2.6} />}
                          <span>{m}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Common filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#8D7A6B] mb-2">
                  인원수
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() =>
                        onChangeConditions({ ...conditions, servings: num })
                      }
                      className={`h-9 rounded-xl text-xs font-bold border-[1.5px] transition-all cursor-pointer ${
                        conditions.servings === num
                          ? 'bg-[#FFE484] border-[#E8C55A] text-[#4A3B31]'
                          : 'bg-[#FFFDF4] border-[#EFE5D4] text-[#6E5B4E] hover:border-[#D6C7B2]'
                      }`}
                    >
                      {num}인
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#8D7A6B] mb-2">
                  조리 시간
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {TIME_OPTIONS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        onChangeConditions({ ...conditions, maxTime: t })
                      }
                      className={`h-9 rounded-xl text-xs font-bold border-[1.5px] transition-all cursor-pointer ${
                        conditions.maxTime === t
                          ? 'bg-[#FFE484] border-[#E8C55A] text-[#4A3B31]'
                          : 'bg-[#FFFDF4] border-[#EFE5D4] text-[#6E5B4E] hover:border-[#D6C7B2]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#8D7A6B] mb-2">
                  난이도
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {DIFFICULTY_OPTIONS.map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() =>
                        onChangeConditions({ ...conditions, difficulty: diff })
                      }
                      className={`h-9 rounded-xl text-xs font-bold border-[1.5px] transition-all cursor-pointer ${
                        conditions.difficulty === diff
                          ? 'bg-[#FFE484] border-[#E8C55A] text-[#4A3B31]'
                          : 'bg-[#FFFDF4] border-[#EFE5D4] text-[#6E5B4E] hover:border-[#D6C7B2]'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Excluded ingredients */}
            <div>
              <label className="block text-xs font-bold text-[#8D7A6B] mb-2">
                못 먹는 재료 · 알레르기 제외
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={excludeInput}
                  onChange={(e) => setExcludeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      addExcluded();
                    }
                  }}
                  placeholder="예: 오이, 고수, 갑각류"
                  className="flex-1 h-9 px-3 rounded-xl bg-[#FFFDF4] border-[1.5px] border-[#EFE5D4] text-xs text-[#4A3B31] placeholder:text-[#A89687] focus:outline-none focus:border-[#4A3B31] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={addExcluded}
                  disabled={!excludeInput.trim()}
                  className="h-9 px-3 rounded-xl bg-[#F7F1E5] hover:bg-[#EFE5D4] disabled:opacity-50 text-xs font-bold text-[#4A3B31] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>제외</span>
                </button>
              </div>
              {conditions.excludedIngredients.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {conditions.excludedIngredients.map((ex) => (
                    <span
                      key={ex}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FFE4DC] text-[#B83B24] text-xs font-bold"
                    >
                      <span>{ex} 제외</span>
                      <button
                        type="button"
                        onClick={() => removeExcluded(ex)}
                        className="hover:opacity-70 cursor-pointer"
                        aria-label={`${ex} 제외 해제`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Smart Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  onChangeConditions({
                    ...conditions,
                    prioritizeUrgent: !conditions.prioritizeUrgent,
                  })
                }
                className={`p-3 rounded-2xl border-[1.5px] text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  conditions.prioritizeUrgent
                    ? 'bg-[#E6F6EC] border-[#BFE5CD]'
                    : 'bg-[#FFFDF4] border-[#EFE5D4]'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-[#4A3B31]">
                    임박 · 남은 재료 소진 우선
                  </p>
                  <p className="text-[11px] text-[#8D7A6B] mt-0.5">
                    유통기한 임박 재료부터 먼저 활용
                  </p>
                </div>
                <div
                  className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                    conditions.prioritizeUrgent ? 'bg-[#3AA86E]' : 'bg-[#D6C7B2]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      conditions.prioritizeUrgent ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  onChangeConditions({
                    ...conditions,
                    allowMissing: !conditions.allowMissing,
                  })
                }
                className={`p-3 rounded-2xl border-[1.5px] text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  conditions.allowMissing
                    ? 'bg-[#FFF6D6] border-[#F2DC9B]'
                    : 'bg-[#FFFDF4] border-[#EFE5D4]'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-[#4A3B31]">
                    부족한 재료 1~2개 허용
                  </p>
                  <p className="text-[11px] text-[#8D7A6B] mt-0.5">
                    {conditions.allowMissing
                      ? 'ON · 장보기 체크리스트 자동 생성'
                      : 'OFF · 보유 재료 100% 완전 냉파'}
                  </p>
                </div>
                <div
                  className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                    conditions.allowMissing ? 'bg-[#E07A5F]' : 'bg-[#D6C7B2]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      conditions.allowMissing ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Primary Action Area */}
      <div className="space-y-2.5">
        {!apiKey.trim() && (
          <div className="p-3.5 rounded-2xl bg-[#FFF6D6] border-[1.5px] border-[#F2DC9B] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start gap-2.5">
              <KeyRound className="w-4 h-4 text-[#8F5F00] shrink-0 mt-0.5" />
              <p className="text-xs text-[#6E5B4E] leading-relaxed">
                <strong className="text-[#4A3B31]">Gemini API 키가 아직 설정되지 않았어요.</strong> 개인 무료 키를 입력하거나, 아래 <strong className="text-[#4A3B31]">샘플 체험</strong>으로 먼저 둘러보세요.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="shrink-0 px-3 py-1.5 rounded-xl bg-white border-[1.5px] border-[#F2DC9B] text-xs font-bold text-[#4A3B31] hover:bg-[#FFFDF4] cursor-pointer"
            >
              API 키 설정하기
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleGenerate(false)}
            className="flex-1 h-12 px-5 rounded-2xl bg-[#4A3B31] hover:bg-[#3A2D25] disabled:opacity-60 text-[#FFFDF4] text-sm font-bold shadow-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-wait"
          >
            {loading && !isDemoResult ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin text-[#FFE484]" />
                <span>후라이가 냉파 조합을 짜는 중...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4.5 h-4.5 text-[#FFE484]" />
                <span>
                  {mode === 'mealplan'
                    ? `AI로 ${conditions.days}일 냉파 식단 짜기`
                    : 'AI로 오늘의 레시피 추천받기'}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleGenerate(true)}
            className="h-12 px-4 rounded-2xl bg-[#FFF6D6] hover:bg-[#FFE484] border-[1.5px] border-[#F2DC9B] text-xs font-bold text-[#4A3B31] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            {loading && isDemoResult ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#E07A5F]" />
            )}
            <span>샘플 체험</span>
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-[#FFE4DC] border-[1.5px] border-[#F8C4B4] flex items-start gap-2 text-xs font-medium text-[#B83B24]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white rounded-3xl border-[1.5px] border-[#EFE5D4] p-5 space-y-3"
            >
              <div className="h-4 w-1/3 bg-[#F7F1E5] rounded-lg" />
              <div className="h-3.5 w-3/4 bg-[#FFFDF4] rounded-lg" />
              <div className="flex gap-2">
                <div className="h-6 w-16 bg-[#F7F1E5] rounded-full" />
                <div className="h-6 w-20 bg-[#F7F1E5] rounded-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* RESULTS: Single Recipe Mode */}
      {!loading && mode === 'recipe' && singleRecipes.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#4A3B31]">
              추천 레시피 ({singleRecipes.length})
              {isDemoResult && (
                <span className="ml-2 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFF6D6] text-[#8F5F00]">
                  샘플 모드
                </span>
              )}
            </h2>
            <span className="text-xs text-[#8D7A6B]">카드를 누르면 조리법과 재료 털기가 열려요</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {singleRecipes.map((recipe) => {
              const saved = isRecipeSaved(recipe.id);
              return (
                <div
                  key={recipe.id}
                  onClick={() => onSelectRecipe(recipe)}
                  className="bg-white rounded-3xl border-[1.5px] border-[#EFE5D4] hover:border-[#4A3B31]/50 hover:shadow-sm p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer"
                >
                  <div className="space-y-2.5">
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
                          onToggleSaveRecipe(recipe);
                        }}
                        aria-label={saved ? '찜 해제' : '레시피 찜하기'}
                        className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                          saved
                            ? 'text-[#4A3B31] bg-[#FFE484]'
                            : 'text-[#A89687] hover:bg-[#F7F1E5]'
                        }`}
                      >
                        <Bookmark
                          className="w-4 h-4"
                          fill={saved ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>

                    <div>
                      <h3 className="text-[15px] font-bold text-[#4A3B31] leading-snug">
                        {recipe.title}
                      </h3>
                      <p className="text-xs text-[#8D7A6B] mt-1 line-clamp-2 leading-relaxed">
                        {recipe.summary}
                      </p>
                    </div>
                  </div>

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
                    {recipe.missingIngredients.length === 0 ? (
                      <span className="px-2 py-0.5 rounded-lg bg-[#E6F6EC] text-[#276E4A] text-[11px] font-bold">
                        재료 100% 보유
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-lg bg-[#FFF2CC] text-[#8F5F00] text-[11px] font-bold">
                        부족 {recipe.missingIngredients.length}개
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* RESULTS: Meal Plan Mode */}
      {!loading && mode === 'mealplan' && currentPlan && (
        <section className="space-y-4">
          {/* Plan Header Card */}
          <div className="bg-[#FFF6D6] rounded-3xl border-[1.5px] border-[#F2DC9B] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#FFE484] text-[#4A3B31]">
                  {currentPlan.daysCount}일 식단 · {currentPlan.servings}인분
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-white text-[#6E5B4E]">
                  {currentPlan.allowMissing ? '부족 재료 일부 허용' : '100% 완전 냉파'}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-[#4A3B31] mt-1.5">
                {currentPlan.title}
              </h2>
              {currentPlan.summaryTip && (
                <p className="text-xs text-[#6E5B4E] mt-1 leading-relaxed">
                  {currentPlan.summaryTip}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSaveMealPlan(currentPlan)}
              disabled={isPlanSaved(currentPlan.id)}
              className={`shrink-0 h-10 px-4 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isPlanSaved(currentPlan.id)
                  ? 'bg-[#E6F6EC] text-[#276E4A] border-[1.5px] border-[#BFE5CD] cursor-default'
                  : 'bg-[#4A3B31] hover:bg-[#3A2D25] text-[#FFFDF4]'
              }`}
            >
              <Bookmark
                className="w-4 h-4"
                fill={isPlanSaved(currentPlan.id) ? 'currentColor' : 'none'}
              />
              <span>
                {isPlanSaved(currentPlan.id) ? '보관함에 저장됨' : '식단 보관함에 저장'}
              </span>
            </button>
          </div>

          {/* Shopping Checklist */}
          {currentPlan.shoppingList.length > 0 && (
            <div className="bg-white rounded-3xl border-[1.5px] border-[#F2DC9B] p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <ShoppingBasket className="w-4 h-4 text-[#E07A5F]" />
                <h3 className="text-sm font-bold text-[#4A3B31]">
                  부족한 재료 장보기 체크리스트 ({currentPlan.shoppingList.length})
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {currentPlan.shoppingList.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => toggleShoppingItem(item.name)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border-[1.5px] transition-all cursor-pointer ${
                      item.checked
                        ? 'bg-[#F7F1E5] border-[#EFE5D4] text-[#A89687] line-through'
                        : 'bg-[#FFFDF4] border-[#EFE5D4] text-[#4A3B31] hover:border-[#4A3B31]'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-md border-[1.5px] flex items-center justify-center ${
                        item.checked
                          ? 'bg-[#4A3B31] border-[#4A3B31] text-[#FFFDF4]'
                          : 'border-[#D6C7B2]'
                      }`}
                    >
                      {item.checked && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                    <span>{item.name}</span>
                    {item.amount && (
                      <span className="text-[11px] font-medium text-[#8D7A6B]">
                        ({item.amount})
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Day-by-Day Cards */}
          <div className="space-y-3">
            {currentPlan.days.map((dayObj, dayIndex) => (
              <div
                key={dayObj.day}
                className="bg-white rounded-3xl border-[1.5px] border-[#EFE5D4] overflow-hidden"
              >
                <div className="px-4 py-3 bg-[#FFFDF4] border-b border-[#F4ECE0] flex items-center justify-between">
                  <span className="text-xs font-bold text-[#4A3B31]">
                    {dayObj.label}
                  </span>
                  <span className="text-[11px] font-bold text-[#8D7A6B]">
                    {dayObj.meals.length}끼
                  </span>
                </div>

                <div className="divide-y divide-[#F4ECE0]">
                  {dayObj.meals.map((slot) => {
                    const isRegenerating = regeneratingSlotId === slot.id;
                    return (
                      <div
                        key={slot.id}
                        className="p-4 flex items-start sm:items-center justify-between gap-3 hover:bg-[#FFFDF4]/70 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectRecipe(slot.recipe)}
                          className="flex-1 text-left min-w-0 cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#FFE484] text-[#4A3B31]">
                              {slot.mealType}
                            </span>
                            <span className="text-xs text-[#8D7A6B] inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {slot.recipe.cookTimeMinutes}분 · {slot.recipe.difficulty}
                            </span>
                            {slot.recipe.usedUrgentIngredients.map((u) => (
                              <span
                                key={u}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFE4DC] text-[#B83B24] text-[11px] font-bold"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-[#E05238]" />
                                {u}
                              </span>
                            ))}
                          </div>
                          <p className="text-sm sm:text-[15px] font-bold text-[#4A3B31] mt-1.5 truncate">
                            {slot.recipe.title}
                          </p>
                          <p className="text-xs text-[#8D7A6B] mt-0.5 line-clamp-1">
                            {slot.recipe.summary}
                          </p>
                        </button>

                        <button
                          type="button"
                          disabled={isRegenerating || regeneratingSlotId !== null}
                          onClick={() =>
                            handleRegenerateSlot(
                              dayIndex,
                              slot.id,
                              slot.mealType,
                              slot.recipe.title
                            )
                          }
                          title="이 끼니만 다시 추천받기"
                          className="shrink-0 px-3 py-2 rounded-xl border-[1.5px] border-[#EFE5D4] bg-white hover:border-[#4A3B31] text-xs font-bold text-[#6E5B4E] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin text-[#E07A5F]' : ''}`}
                          />
                          <span className="hidden sm:inline">
                            {isRegenerating ? '교체 중' : '다시 추천'}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Initial Empty Guidance */}
      {!loading && !hasResult && (
        <div className="bg-white rounded-3xl border-[1.5px] border-dashed border-[#DFD2BC] py-10 px-5 text-center space-y-2">
          <div className="flex justify-center">
            <FryMascot mood="cooking" size={54} />
          </div>
          <p className="text-sm font-bold text-[#4A3B31]">
            위 조건을 확인하고 추천 버튼을 눌러보세요
          </p>
          <p className="text-xs text-[#8D7A6B]">
            임박한 재료부터 알뜰하게 소진하는 맞춤 레시피와 식단표를 만들어 드립니다.
          </p>
        </div>
      )}
    </div>
  );
}
