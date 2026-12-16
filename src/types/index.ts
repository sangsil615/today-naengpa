export type AppTab = 'fridge' | 'recommend' | 'saved';

export type UrgencyLevel = 'today' | 'soon' | 'normal';

export type StorageZone = '냉장' | '냉동' | '실온';

export type ConsumeDecision = 'all' | 'half' | 'keep';

export type IngredientCategory =
  | '채소'
  | '육류·계란'
  | '두부·유제품'
  | '해산물'
  | '면·밥·가공'
  | '기타';

export interface FridgeItem {
  id: string;
  name: string;
  category: IngredientCategory;
  storage?: StorageZone;
  urgency: UrgencyLevel;
  memo?: string;
  addedAt: number;
}

export interface SeasoningItem {
  id: string;
  name: string;
  owned: boolean;
}

export type MealType = '아침' | '점심' | '저녁';
export type CookingTimeOption = '15분' | '30분' | '상관없음';
export type DifficultyOption = '초보' | '보통';
export type RecommendMode = 'recipe' | 'mealplan';

export interface RecommendConditions {
  days: 1 | 3 | 7;
  meals: MealType[];
  servings: number;
  maxTime: CookingTimeOption;
  difficulty: DifficultyOption;
  excludedIngredients: string[];
  allowMissing: boolean;
  prioritizeUrgent: boolean;
}

export type IngredientMatchStatus = 'urgent' | 'owned' | 'seasoning' | 'missing';

export interface RecipeIngredient {
  name: string;
  amount: string;
  status: IngredientMatchStatus;
}

export interface Recipe {
  id: string;
  title: string;
  summary: string;
  cookTimeMinutes: number;
  difficulty: '초보' | '보통';
  servings: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  tip: string;
  usedUrgentIngredients: string[];
  missingIngredients: string[];
  savedAt?: number;
}

export interface MealSlot {
  id: string;
  mealType: MealType;
  recipe: Recipe;
}

export interface MealPlanDay {
  day: number;
  label: string;
  meals: MealSlot[];
}

export interface ShoppingItem {
  name: string;
  amount?: string;
  checked: boolean;
}

export interface MealPlan {
  id: string;
  title: string;
  createdAt: number;
  daysCount: 1 | 3 | 7;
  servings: number;
  allowMissing: boolean;
  days: MealPlanDay[];
  shoppingList: ShoppingItem[];
  summaryTip?: string;
}
