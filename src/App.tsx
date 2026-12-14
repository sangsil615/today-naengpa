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
} from './data/presets';
import { useLocalStorage } from './hooks/useLocalStorage';
import type {
  AppTab,
  FridgeItem,
  MealPlan,
  Recipe,
  RecommendConditions,
  SeasoningItem,
  UrgencyLevel,
} from './types';

function createItemId() {
  return `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('fridge');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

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

  const urgentCount = useMemo(
    () => fridge.filter((i) => i.urgency === 'today' || i.urgency === 'soon').length,
    [fridge]
  );

  // Fridge Handlers
  const handleAddItem = (
    name: string,
    urgency: UrgencyLevel = 'normal',
    memo?: string
  ) => {
    const clean = name.trim();
    if (!clean) return;
    setFridge((prev) => {
      const exists = prev.find(
        (i) => i.name.trim().toLowerCase() === clean.toLowerCase()
      );
      if (exists) {
        return prev.map((i) =>
          i.id === exists.id
            ? { ...i, urgency, memo: memo ?? i.memo }
            : i
        );
      }
      return [
        {
          id: createItemId(),
          name: clean,
          category: inferCategory(clean),
          urgency,
          memo,
          addedAt: Date.now(),
        },
        ...prev,
      ];
    });
  };

  const handleUpdateUrgency = (id: string, urgency: UrgencyLevel) => {
    setFridge((prev) => prev.map((i) => (i.id === id ? { ...i, urgency } : i)));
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
  };

  return (
    <Layout
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      urgentCount={urgentCount}
      savedCount={savedPlans.length + savedRecipes.length}
      hasApiKey={Boolean(apiKey.trim())}
      onOpenSettings={() => setSettingsOpen(true)}
    >
      {activeTab === 'fridge' && (
        <FridgeTab
          items={fridge}
          seasonings={seasonings}
          onAddItem={handleAddItem}
          onUpdateUrgency={handleUpdateUrgency}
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
        isSaved={selectedRecipe ? isRecipeSaved(selectedRecipe.id) : false}
        onToggleSave={handleToggleSaveRecipe}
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
