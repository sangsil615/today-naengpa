import { useMemo, useState } from 'react';
import { FridgeTab } from './components/FridgeTab';
import { Layout } from './components/Layout';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { RecommendTab } from './components/RecommendTab';
import { SavedTab } from './components/SavedTab';
import { SettingsModal } from './components/SettingsModal';
import {
  DEFAULT_CONDITIONS,
  DEFAULT_SEASONINGS,
  STARTER_FRIDGE_ITEMS,
  inferCategory,
  inferStorage,
} from './data/presets';
import { useLocalStorage } from './hooks/useLocalStorage';
import type {
  AppTab,
  ConsumeDecision,
  FridgeItem,
  MealPlan,
  Recipe,
  RecommendConditions,
  SeasoningItem,
  StorageZone,
  UrgencyLevel,
} from './types';

function createItemId() {
  return `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('fridge');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Persisted LocalStorage State
  const [fridge, setFridge] = useLocalStorage<FridgeItem[]>('naengpa_v1_fridge', []);
  const [seasonings, setSeasonings] = useLocalStorage<SeasoningItem[]>(
    'naengpa_v1_seasonings',
    DEFAULT_SEASONINGS
  );
  const [conditions, setConditions] = useLocalStorage<RecommendConditions>(
    'naengpa_v1_conditions',
    DEFAULT_CONDITIONS
  );
  const [savedPlans, setSavedPlans] = useLocalStorage<MealPlan[]>(
    'naengpa_v1_saved_plans',
    []
  );
  const [savedRecipes, setSavedRecipes] = useLocalStorage<Recipe[]>(
    'naengpa_v1_saved_recipes',
    []
  );
  const [apiKey, setApiKey] = useLocalStorage<string>('naengpa_v1_gemini_key', '');

  // Session Recommendation Results
  const [singleRecipes, setSingleRecipes] = useState<Recipe[]>([]);
  const [currentPlan, setCurrentPlan] = useState<MealPlan | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const urgentCount = useMemo(
    () => fridge.filter((i) => i.urgency === 'today' || i.urgency === 'soon').length,
    [fridge]
  );

  // Batch Fridge Addition
  const handleAddItemsBatch = (
    entries: { name: string; storage: StorageZone; urgency: UrgencyLevel; memo?: string }[]
  ) => {
    if (entries.length === 0) return;
    const now = Date.now();

    setFridge((prev) => {
      const next = [...prev];
      entries.forEach((entry, idx) => {
        const clean = entry.name.trim();
        if (!clean) return;
        const existingIdx = next.findIndex(
          (i) => i.name.trim().toLowerCase() === clean.toLowerCase()
        );
        if (existingIdx >= 0) {
          next[existingIdx] = {
            ...next[existingIdx],
            storage: entry.storage,
            urgency: entry.urgency,
            memo: entry.memo ?? next[existingIdx].memo,
          };
        } else {
          next.unshift({
            id: `${createItemId()}_${idx}`,
            name: clean,
            category: inferCategory(clean),
            storage: entry.storage || inferStorage(clean),
            urgency: entry.urgency,
            memo: entry.memo,
            addedAt: now - idx * 10,
          });
        }
      });
      return next;
    });

    showToast(`${entries.length}개 재료가 냉장고에 들어갔어요!`);
  };

  const handleUpdateUrgency = (id: string, urgency: UrgencyLevel) => {
    setFridge((prev) => prev.map((i) => (i.id === id ? { ...i, urgency } : i)));
  };

  const handleUpdateStorage = (id: string, storage: StorageZone) => {
    setFridge((prev) => prev.map((i) => (i.id === id ? { ...i, storage } : i)));
  };

  const handleUpdateMemo = (id: string, memo: string) => {
    setFridge((prev) =>
      prev.map((i) => (i.id === id ? { ...i, memo: memo || undefined } : i))
    );
  };

  const handleRemoveItem = (id: string) => {
    setFridge((prev) => prev.filter((i) => i.id !== id));
  };

  const handleToggleSeasoning = (id: string) => {
    setSeasonings((prev) =>
      prev.map((s) => (s.id === id ? { ...s, owned: !s.owned } : s))
    );
  };

  const handleLoadStarterFridge = () => {
    const now = Date.now();
    setFridge((prev) => {
      const existingNames = new Set(prev.map((i) => i.name.toLowerCase()));
      const additions: FridgeItem[] = STARTER_FRIDGE_ITEMS.filter(
        (s) => !existingNames.has(s.name.toLowerCase())
      ).map((s, idx) => ({
        ...s,
        id: `starter_${now}_${idx}`,
        addedAt: now - idx * 1000,
      }));
      return [...additions, ...prev];
    });
    showToast('자취생 기본 냉장고 8종을 채웠어요!');
  };

  // Cooking Completion -> Apply Consume Decisions
  const handleCompleteCooking = (
    recipe: Recipe,
    decisions: Record<string, ConsumeDecision>
  ) => {
    let clearedCount = 0;
    let halfCount = 0;

    setFridge((prev) => {
      const next: FridgeItem[] = [];
      for (const item of prev) {
        const decision = decisions[item.id];
        if (decision === 'all') {
          clearedCount += 1;
          continue;
        }
        if (decision === 'half') {
          halfCount += 1;
          next.push({ ...item, memo: '반 남음' });
          continue;
        }
        next.push(item);
      }
      return next;
    });

    if (clearedCount > 0) {
      showToast(`${recipe.title} 완성! 재료 ${clearedCount}개를 알뜰하게 비웠어요`);
    } else if (halfCount > 0) {
      showToast(`${recipe.title} 완성! 남은 재료 상태를 정리했어요`);
    } else {
      showToast(`${recipe.title} 맛있게 드세요!`);
    }
  };

  // Saved Handlers
  const isRecipeSaved = (recipeId: string) =>
    savedRecipes.some((r) => r.id === recipeId);

  const handleToggleSaveRecipe = (recipe: Recipe) => {
    setSavedRecipes((prev) => {
      const exists = prev.some((r) => r.id === recipe.id);
      if (exists) {
        return prev.filter((r) => r.id !== recipe.id);
      }
      return [{ ...recipe, savedAt: Date.now() }, ...prev];
    });
  };

  const isPlanSaved = (planId: string) =>
    savedPlans.some((p) => p.id === planId);

  const handleSaveMealPlan = (plan: MealPlan) => {
    setSavedPlans((prev) => {
      if (prev.some((p) => p.id === plan.id)) return prev;
      return [{ ...plan, createdAt: Date.now() }, ...prev];
    });
    showToast('식단표를 보관함에 저장했어요!');
  };

  const handleDeletePlan = (planId: string) => {
    setSavedPlans((prev) => prev.filter((p) => p.id !== planId));
  };

  const handleTogglePlanShoppingItem = (planId: string, itemName: string) => {
    setSavedPlans((prev) =>
      prev.map((plan) =>
        plan.id !== planId
          ? plan
          : {
              ...plan,
              shoppingList: plan.shoppingList.map((item) =>
                item.name === itemName ? { ...item, checked: !item.checked } : item
              ),
            }
      )
    );
  };

  const handleResetAllData = () => {
    setFridge([]);
    setSeasonings(DEFAULT_SEASONINGS);
    setConditions(DEFAULT_CONDITIONS);
    setSavedPlans([]);
    setSavedRecipes([]);
    setSingleRecipes([]);
    setCurrentPlan(null);
    showToast('로컬 데이터를 초기화했어요.');
  };

  return (
    <Layout
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      urgentCount={urgentCount}
      savedCount={savedPlans.length + savedRecipes.length}
      hasApiKey={Boolean(apiKey.trim())}
      onOpenSettings={() => setSettingsOpen(true)}
      toastMessage={toastMessage}
    >
      {activeTab === 'fridge' && (
        <FridgeTab
          items={fridge}
          seasonings={seasonings}
          onAddItemsBatch={handleAddItemsBatch}
          onUpdateUrgency={handleUpdateUrgency}
          onUpdateStorage={handleUpdateStorage}
          onUpdateMemo={handleUpdateMemo}
          onRemoveItem={handleRemoveItem}
          onToggleSeasoning={handleToggleSeasoning}
          onLoadStarterFridge={handleLoadStarterFridge}
          onGoRecommend={() => setActiveTab('recommend')}
        />
      )}

      {activeTab === 'recommend' && (
        <RecommendTab
          fridge={fridge}
          seasonings={seasonings}
          conditions={conditions}
          onChangeConditions={setConditions}
          apiKey={apiKey}
          onOpenSettings={() => setSettingsOpen(true)}
          onGoFridge={() => setActiveTab('fridge')}
          onSelectRecipe={setSelectedRecipe}
          isRecipeSaved={isRecipeSaved}
          onToggleSaveRecipe={handleToggleSaveRecipe}
          isPlanSaved={isPlanSaved}
          onSaveMealPlan={handleSaveMealPlan}
          singleRecipes={singleRecipes}
          onSetSingleRecipes={setSingleRecipes}
          currentPlan={currentPlan}
          onSetCurrentPlan={setCurrentPlan}
        />
      )}

      {activeTab === 'saved' && (
        <SavedTab
          savedPlans={savedPlans}
          savedRecipes={savedRecipes}
          onSelectRecipe={setSelectedRecipe}
          onDeletePlan={handleDeletePlan}
          onDeleteRecipe={(id) =>
            setSavedRecipes((prev) => prev.filter((r) => r.id !== id))
          }
          onTogglePlanShoppingItem={handleTogglePlanShoppingItem}
          onGoRecommend={() => setActiveTab('recommend')}
        />
      )}

      <RecipeDetailModal
        recipe={selectedRecipe}
        fridge={fridge}
        isSaved={selectedRecipe ? isRecipeSaved(selectedRecipe.id) : false}
        onToggleSave={handleToggleSaveRecipe}
        onCompleteCooking={handleCompleteCooking}
        onClose={() => setSelectedRecipe(null)}
      />

      <SettingsModal
        isOpen={settingsOpen}
        apiKey={apiKey}
        onSaveApiKey={setApiKey}
        onLoadStarterFridge={handleLoadStarterFridge}
        onResetAllData={handleResetAllData}
        onClose={() => setSettingsOpen(false)}
      />
    </Layout>
  );
}
