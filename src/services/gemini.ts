import { GoogleGenAI } from '@google/genai';
import { classifyIngredients } from '../data/demoData';
import type {
  FridgeItem,
  MealPlan,
  MealPlanDay,
  MealType,
  Recipe,
  RecommendConditions,
  SeasoningItem,
} from '../types';

const MODEL_FALLBACK_CHAIN = [
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
] as const;

function isRetryableModelError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /503|500|429|UNAVAILABLE|OVERLOADED|RESOURCE_EXHAUSTED|high demand|quota|rate limit|temporarily/i.test(
    msg
  );
}

async function createStructuredJsonText(
  ai: GoogleGenAI,
  prompt: string,
  schema: Record<string, unknown>
): Promise<string> {
  let lastError: unknown;

  for (let i = 0; i < MODEL_FALLBACK_CHAIN.length; i++) {
    const model = MODEL_FALLBACK_CHAIN[i];
    try {
      const response = await ai.interactions.create({
        model,
        system_instruction: SYSTEM_INSTRUCTION,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });
      const text = response.output_text;
      if (!text) throw new Error('AI 응답이 비어 있습니다.');
      return text;
    } catch (err) {
      lastError = err;
      const hasNext = i < MODEL_FALLBACK_CHAIN.length - 1;
      if (hasNext && isRetryableModelError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

function makeId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

const SYSTEM_INSTRUCTION = `당신은 자취생·1인 가구·직장인을 위한 현실적이고 센스 있는 한식/집밥 '냉장고 파먹기(냉파)' 요리 전문가입니다.
원칙:
1. 한국 자취방에서 흔히 쓰는 프라이팬, 냄비, 전자레인지 수준의 조리 도구로 쉽게 만들 수 있는 현실적인 레시피를 제안하세요.
2. '오늘 임박' 및 'D-3 임박' 재료를 최우선으로 소진하도록 메뉴를 구성하세요.
3. 사용자가 보유하지 않은 기본 양념은 절대 쓰지 마세요.
4. '못 먹는 재료 / 제외 식재료'는 절대로 포함하지 마세요.
5. [가장 중요] '부족한 재료 허용'이 false(완전 냉파)인 경우, 반드시 사용자가 보유한 재료 목록과 보유 기본 양념(및 물)만 사용하세요. 목록에 없는 식재료는 단 1개도 추가하지 마세요.
   - 보유 목록에 밥·즉석밥·햇반·쌀이 없으면 볶음밥, 덮밥, 비빔밥, 김밥, 주먹밥, 죽 등 밥이 필요한 요리는 절대 추천하지 마세요. (밥이 없으면 볶음, 조림, 구이, 전, 찌개, 국, 무침, 계란요리 등 보유 재료만으로 가능한 요리를 제안하세요.)
   - 보유 목록에 없는 면류(라면/소면/파스타면), 빵류(식빵), 채소(대파/양파/마늘 등), 계란, 김, 치즈 등도 "집에 당연히 있겠지"라고 가정하지 말고 절대 넣지 마세요.
   - 요리 제목(title), 재료 목록(ingredients), 조리 순서(steps) 어디에도 보유하지 않은 재료가 등장하면 안 됩니다.
6. '부족한 재료 허용'이 true인 경우에만 꼭 필요한 재료 1~2개까지 추가할 수 있습니다.
7. 조리 순서는 초보자도 바로 따라할 수 있게 3~5단계로 간결하고 명확하게 작성하세요.
8. 모든 출력은 자연스러운 한국어이며, 반드시 요청된 JSON 스키마만 반환하세요.`;

const RECIPE_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: '요리 이름 (간결하고 맛있어 보이는 한국어 메뉴명)' },
    summary: { type: 'string', description: '1줄 요약 설명' },
    cookTimeMinutes: { type: 'integer', description: '예상 조리 시간(분)' },
    difficulty: { type: 'string', enum: ['초보', '보통'] },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: '재료 이름 (냉장고 재료명과 가급적 일치)' },
          amount: { type: 'string', description: '계량 (예: 1/2모, 1큰술, 2알)' },
        },
        required: ['name', 'amount'],
      },
    },
    steps: {
      type: 'array',
      items: { type: 'string' },
      description: '번호 없는 단계별 조리 순서 (3~5단계)',
    },
    tip: { type: 'string', description: '자취생/냉파를 위한 보관 또는 대체 재료 꿀팁 1줄' },
  },
  required: ['title', 'summary', 'cookTimeMinutes', 'difficulty', 'ingredients', 'steps', 'tip'],
};

function hasRiceInList(fridge: FridgeItem[]): boolean {
  return fridge.some((item) => /(밥|쌀|햇반)/.test(item.name));
}

const RICE_DISH_PATTERN = /(볶음밥|덮밥|비빔밥|주먹밥|김밥|오므라이스|리조또|죽|공기밥|찬밥|즉석밥|햇반|밥\s*위|밥을\s*넣|밥과\s*함께)/;

function findStrictViolations(recipes: Recipe[], fridge: FridgeItem[]): string[] {
  const violations = new Set<string>();
  const riceOwned = hasRiceInList(fridge);

  for (const recipe of recipes) {
    for (const missing of recipe.missingIngredients) {
      violations.add(missing);
    }
    if (!riceOwned) {
      const fullText = `${recipe.title} ${recipe.steps.join(' ')}`;
      if (RICE_DISH_PATTERN.test(fullText)) {
        violations.add('밥(보유 목록에 없음)');
      }
    }
  }
  return Array.from(violations);
}

function buildFridgeContext(
  fridge: FridgeItem[],
  seasonings: SeasoningItem[],
  conditions: RecommendConditions
): string {
  const urgentToday = fridge
    .filter((i) => i.urgency === 'today')
    .map((i) => (i.memo ? `${i.name}(${i.memo})` : i.name));
  const urgentSoon = fridge
    .filter((i) => i.urgency === 'soon')
    .map((i) => (i.memo ? `${i.name}(${i.memo})` : i.name));
  const normal = fridge
    .filter((i) => i.urgency === 'normal')
    .map((i) => (i.memo ? `${i.name}(${i.memo})` : i.name));

  const ownedNames = fridge.map((i) => i.name.trim());
  const ownedSeasonings = seasonings.filter((s) => s.owned).map((s) => s.name);
  const missingSeasonings = seasonings.filter((s) => !s.owned).map((s) => s.name);
  const riceOwned = hasRiceInList(fridge);

  const strictRules = !conditions.allowMissing
    ? [
        `- [절대 규칙 - 완전 냉파] 사용 가능한 식재료 화이트리스트: ${ownedNames.join(', ')}`,
        `- [절대 규칙 - 보유 양념 + 물만 허용]: ${ownedSeasonings.length ? ownedSeasonings.join(', ') : '없음'}, 물`,
        ...(!riceOwned
          ? [
              '- [절대 금지] 보유 목록에 밥·즉석밥·쌀이 없으므로 볶음밥, 덮밥, 비빔밥, 김밥, 주먹밥, 죽 등 밥이 필요한 요리는 절대 만들지 마세요.',
            ]
          : []),
        '- 위 화이트리스트에 없는 식재료는 단 1개도 넣지 말고, ingredients의 name은 화이트리스트에 있는 이름 그대로 사용하세요.',
      ]
    : [];

  return [
    `[보유 식재료]`,
    `- 오늘 임박(최우선 소진): ${urgentToday.length ? urgentToday.join(', ') : '없음'}`,
    `- D-3 임박(우선 소진): ${urgentSoon.length ? urgentSoon.join(', ') : '없음'}`,
    `- 일반 보유 재료: ${normal.length ? normal.join(', ') : '없음'}`,
    ``,
    `[보유 기본 양념]`,
    `- 있음: ${ownedSeasonings.length ? ownedSeasonings.join(', ') : '없음'}`,
    `- 없음(사용 금지): ${missingSeasonings.length ? missingSeasonings.join(', ') : '없음'}`,
    ``,
    `[조리 조건]`,
    `- 인원수: ${conditions.servings}인분`,
    `- 희망 조리 시간: ${conditions.maxTime === '상관없음' ? '제한 없음' : `${conditions.maxTime} 이내`}`,
    `- 희망 난이도: ${conditions.difficulty}`,
    `- 못 먹는/제외 재료: ${conditions.excludedIngredients.length ? conditions.excludedIngredients.join(', ') : '없음'}`,
    `- 임박/남은 재료 소진 우선: ${conditions.prioritizeUrgent ? '예 (매우 중요)' : '보통'}`,
    `- 부족한 재료 허용 여부: ${
      conditions.allowMissing
        ? '허용 (레시피당 꼭 필요한 재료 1~2개까지만 추가 가능)'
        : '완전 냉파 (절대 없는 재료를 추가하지 말고 보유 재료와 보유 양념 및 물만 사용)'
    }`,
    ...strictRules,
  ].join('\n');
}

interface RawRecipePayload {
  title: string;
  summary: string;
  cookTimeMinutes: number;
  difficulty: '초보' | '보통';
  ingredients: { name: string; amount: string }[];
  steps: string[];
  tip: string;
}

function hydrateRecipe(
  raw: RawRecipePayload,
  fridge: FridgeItem[],
  seasonings: SeasoningItem[],
  servings: number
): Recipe {
  const { ingredients, usedUrgentIngredients, missingIngredients } =
    classifyIngredients(raw.ingredients ?? [], fridge, seasonings);

  return {
    id: makeId('recipe'),
    title: raw.title,
    summary: raw.summary,
    cookTimeMinutes: Math.max(3, Math.round(raw.cookTimeMinutes || 15)),
    difficulty: raw.difficulty === '보통' ? '보통' : '초보',
    servings,
    ingredients,
    steps: raw.steps ?? [],
    tip: raw.tip || '남은 재료는 소분해 냉동 보관하면 다음 냉파에 편하게 쓸 수 있어요.',
    usedUrgentIngredients,
    missingIngredients,
  };
}

function formatGeminiError(err: unknown): Error {
  const msg = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|API key not valid|401|403/i.test(msg)) {
    return new Error(
      'Gemini API 키가 올바르지 않거나 권한이 없습니다. 우측 상단 설정에서 키를 다시 확인해 주세요.'
    );
  }
  if (/503|UNAVAILABLE|OVERLOADED|high demand/i.test(msg)) {
    return new Error(
      '현재 Google AI 서버가 일시적으로 혼잡합니다. 잠시 후 다시 시도해 주세요.'
    );
  }
  if (/429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) {
    return new Error(
      '잠시 API 호출 한도에 도달했습니다. 1분 정도 뒤에 다시 시도해 주세요.'
    );
  }
  if (/Failed to fetch|NetworkError|ENOTFOUND/i.test(msg)) {
    return new Error(
      '네트워크 연결을 확인해 주세요. 인터넷이 연결된 상태에서 AI 추천을 이용할 수 있습니다.'
    );
  }
  return new Error(`AI 추천 생성 중 오류가 발생했습니다: ${msg}`);
}

export async function generateSingleRecipes(
  apiKey: string,
  fridge: FridgeItem[],
  seasonings: SeasoningItem[],
  conditions: RecommendConditions
): Promise<Recipe[]> {
  try {
    const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
    const basePrompt = `${buildFridgeContext(fridge, seasonings, conditions)}

위 재료와 조건을 바탕으로 지금 바로 만들어 먹기 좋은 서로 다른 매력의 단품 레시피 3가지를 추천해 주세요.`;

    const schema = {
      type: 'object',
      properties: {
        recipes: {
          type: 'array',
          items: RECIPE_ITEM_SCHEMA,
          description: '추천 단품 레시피 3개',
        },
      },
      required: ['recipes'],
    };

    const runOnce = async (prompt: string) => {
      const text = await createStructuredJsonText(ai, prompt, schema);
      const parsed = JSON.parse(text) as { recipes: RawRecipePayload[] };
      return (parsed.recipes ?? [])
        .slice(0, 3)
        .map((r) => hydrateRecipe(r, fridge, seasonings, conditions.servings));
    };

    let recipes = await runOnce(basePrompt);

    if (!conditions.allowMissing) {
      const violations = findStrictViolations(recipes, fridge);
      if (violations.length > 0) {
        const retryPrompt = `${basePrompt}

[재작성 필수 지시]
이전 응답에 보유하지 않은 재료(${violations.join(', ')})가 포함되었습니다.
부족한 재료 허용이 OFF이므로 위 재료들과 해당 재료가 필요한 요리(예: 밥이 없는데 볶음밥/덮밥 등)를 완전히 제외하고, 오직 [보유 식재료]와 [보유 기본 양념] 및 물만 사용한 3가지 레시피로 다시 작성해 주세요.`;
        const retried = await runOnce(retryPrompt);
        const retryViolations = findStrictViolations(retried, fridge);
        if (retryViolations.length <= violations.length) {
          recipes = retried;
        }
      }
    }

    return recipes;
  } catch (err) {
    throw formatGeminiError(err);
  }
}

export async function generateMealPlan(
  apiKey: string,
  fridge: FridgeItem[],
  seasonings: SeasoningItem[],
  conditions: RecommendConditions
): Promise<MealPlan> {
  try {
    const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
    const selectedMeals: MealType[] =
      conditions.meals.length > 0 ? conditions.meals : ['점심', '저녁'];

    const basePrompt = `${buildFridgeContext(fridge, seasonings, conditions)}

[식단표 구성 요청]
- 총 기간: ${conditions.days}일 (Day 1 ~ Day ${conditions.days})
- 하루 끼니: ${selectedMeals.join(', ')} (매일 정확히 이 끼니들만 구성)
- Day 1과 앞쪽 날짜에 임박 재료를 집중적으로 소진하고, 메뉴가 지나치게 겹치지 않도록 알차게 짜주세요.
- 부족한 재료가 있다면 shoppingList에 중복 없이 정리하고, 완전 냉파(부족한 재료 비허용)일 때는 shoppingList를 빈 배열로 두세요.`;

    const schema = {
      type: 'object',
      properties: {
        title: { type: 'string', description: '식단표 제목 (예: 임박 두부·대파 3일 냉파 식단)' },
        summaryTip: { type: 'string', description: '이 식단표를 따라가며 재료를 알뜰하게 쓰는 전체 팁 1~2문장' },
        days: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              day: { type: 'integer' },
              label: { type: 'string', description: '예: Day 1 · 임박 재료 집중 소진' },
              meals: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    mealType: { type: 'string', enum: ['아침', '점심', '저녁'] },
                    recipe: RECIPE_ITEM_SCHEMA,
                  },
                  required: ['mealType', 'recipe'],
                },
              },
            },
            required: ['day', 'label', 'meals'],
          },
        },
        shoppingList: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              amount: { type: 'string' },
            },
            required: ['name'],
          },
        },
      },
      required: ['title', 'summaryTip', 'days', 'shoppingList'],
    };

    const runOnce = async (prompt: string): Promise<MealPlan> => {
      const text = await createStructuredJsonText(ai, prompt, schema);
      const parsed = JSON.parse(text) as {
        title: string;
        summaryTip: string;
        days: {
          day: number;
          label: string;
          meals: { mealType: MealType; recipe: RawRecipePayload }[];
        }[];
        shoppingList: { name: string; amount?: string }[];
      };

      const missingFallback = new Map<string, string>();
      const hydratedDays: MealPlanDay[] = (parsed.days ?? []).map((d, idx) => ({
        day: d.day || idx + 1,
        label: d.label || `Day ${idx + 1}`,
        meals: (d.meals ?? []).map((m) => {
          const recipe = hydrateRecipe(m.recipe, fridge, seasonings, conditions.servings);
          if (conditions.allowMissing) {
            for (const ing of recipe.ingredients) {
              if (ing.status === 'missing' && !missingFallback.has(ing.name)) {
                missingFallback.set(ing.name, ing.amount);
              }
            }
          }
          return {
            id: makeId(`slot_d${idx + 1}`),
            mealType: m.mealType,
            recipe,
          };
        }),
      }));

      const shoppingItems = conditions.allowMissing
        ? (parsed.shoppingList?.length
            ? parsed.shoppingList
            : Array.from(missingFallback.entries()).map(([name, amount]) => ({
                name,
                amount,
              }))
          ).map((item) => ({
            name: item.name,
            amount: item.amount,
            checked: false,
          }))
        : [];

      return {
        id: makeId('plan'),
        title: parsed.title || `${conditions.days}일 냉장고 파먹기 식단`,
        createdAt: Date.now(),
        daysCount: conditions.days,
        servings: conditions.servings,
        allowMissing: conditions.allowMissing,
        days: hydratedDays,
        shoppingList: shoppingItems,
        summaryTip: parsed.summaryTip,
      };
    };

    let plan = await runOnce(basePrompt);

    if (!conditions.allowMissing) {
      const allRecipes = plan.days.flatMap((d) => d.meals.map((m) => m.recipe));
      const violations = findStrictViolations(allRecipes, fridge);
      if (violations.length > 0) {
        const retryPrompt = `${basePrompt}

[재작성 필수 지시]
이전 식단에 보유하지 않은 재료(${violations.join(', ')})가 포함되었습니다.
부족한 재료 허용이 OFF이므로 위 재료들과 해당 재료가 필요한 요리(예: 밥이 없는데 볶음밥/덮밥 등)를 모든 끼니에서 완전히 제외하고, 오직 [보유 식재료]와 [보유 기본 양념] 및 물만 사용한 식단표로 다시 작성해 주세요.`;
        const retried = await runOnce(retryPrompt);
        const retryRecipes = retried.days.flatMap((d) => d.meals.map((m) => m.recipe));
        const retryViolations = findStrictViolations(retryRecipes, fridge);
        if (retryViolations.length <= violations.length) {
          plan = retried;
        }
      }
    }

    return plan;
  } catch (err) {
    throw formatGeminiError(err);
  }
}

export async function regenerateSingleMeal(
  apiKey: string,
  fridge: FridgeItem[],
  seasonings: SeasoningItem[],
  conditions: RecommendConditions,
  mealType: MealType,
  existingTitles: string[]
): Promise<Recipe> {
  try {
    const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
    const basePrompt = `${buildFridgeContext(fridge, seasonings, conditions)}

[개별 끼니 교체 요청]
- 교체할 끼니: ${mealType}
- 현재 식단에 이미 포함된 메뉴(절대 중복 금지): ${existingTitles.join(', ')}

위 메뉴들과 겹치지 않으면서 보유 재료를 잘 활용하는 새로운 ${mealType} 레시피 1가지만 추천해 주세요.`;

    const runOnce = async (prompt: string) => {
      const text = await createStructuredJsonText(ai, prompt, RECIPE_ITEM_SCHEMA);
      const parsed = JSON.parse(text) as RawRecipePayload;
      return hydrateRecipe(parsed, fridge, seasonings, conditions.servings);
    };

    let recipe = await runOnce(basePrompt);

    if (!conditions.allowMissing) {
      const violations = findStrictViolations([recipe], fridge);
      if (violations.length > 0) {
        const retryPrompt = `${basePrompt}

[재작성 필수 지시]
이전 추천에 보유하지 않은 재료(${violations.join(', ')})가 포함되었습니다.
부족한 재료 허용이 OFF이므로 위 재료들을 완전히 제외하고 오직 [보유 식재료]와 [보유 기본 양념] 및 물만 사용한 ${mealType} 레시피 1가지를 다시 작성해 주세요.`;
        const retried = await runOnce(retryPrompt);
        const retryViolations = findStrictViolations([retried], fridge);
        if (retryViolations.length <= violations.length) {
          recipe = retried;
        }
      }
    }

    return recipe;
  } catch (err) {
    throw formatGeminiError(err);
  }
}
