import type {
  FridgeItem,
  MealPlan,
  MealPlanDay,
  MealType,
  Recipe,
  RecipeIngredient,
  RecommendConditions,
  SeasoningItem,
} from '../types';

function makeId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

const WATER_NAMES = new Set(['물', '생수', '찬물', '온수', '뜨거운물', '미지근한물', '정수']);

const INGREDIENT_ALIAS_GROUPS: string[][] = [
  ['밥', '찬밥', '공기밥', '즉석밥', '햇반', '쌀', '현미밥', '잡곡밥', '흰밥'],
  ['계란', '달걀', '유정란', '구운계란'],
  ['대파', '쪽파', '파'],
  ['다진마늘', '간마늘'],
  ['돼지고기', '삼겹살', '대패삼겹살', '앞다리살', '목살', '뒷다리살', '돼지앞다리살'],
  ['소고기', '차돌박이', '우삼겹', '다진소고기'],
  ['닭가슴살', '닭고기', '닭다리살'],
  ['스팸', '통조림햄', '캔햄', '리챔'],
  ['참치캔', '참치', '통조림참치'],
  ['냉동새우', '새우', '칵테일새우', '흰다리새우'],
  ['치즈', '모짜렐라치즈', '슬라이스치즈', '체다치즈', '피자치즈'],
  ['버섯', '팽이버섯', '새송이버섯', '표고버섯', '느타리버섯', '양송이버섯'],
  ['김치', '배추김치', '묵은지', '신김치'],
  ['간장', '진간장', '양조간장', '국간장'],
];

function normalizeIngredientName(name: string): string {
  return name.replace(/\s+/g, '').toLowerCase();
}

function isIngredientMatch(targetRaw: string, ownedRaw: string): boolean {
  const target = normalizeIngredientName(targetRaw);
  const owned = normalizeIngredientName(ownedRaw);
  if (!target || !owned) return false;
  if (target === owned) return true;

  // Match within known alias groups (e.g., 즉석밥 <-> 밥, 계란 <-> 달걀)
  for (const group of INGREDIENT_ALIAS_GROUPS) {
    if (group.includes(target) && group.includes(owned)) {
      return true;
    }
  }

  // Only allow target containing owned (e.g. owned '대파' matches '다진 대파', owned '간장' matches '진간장')
  // Never match owned containing shorter target (avoids '고추장' matching '고추' or '김치' matching '김')
  if (owned.length >= 2 && target.includes(owned)) return true;

  return false;
}

export function classifyIngredients(
  rawIngredients: { name: string; amount: string }[],
  fridge: FridgeItem[],
  seasonings: SeasoningItem[]
): {
  ingredients: RecipeIngredient[];
  usedUrgentIngredients: string[];
  missingIngredients: string[];
} {
  const urgentNames = fridge
    .filter((i) => i.urgency === 'today' || i.urgency === 'soon')
    .map((i) => i.name.trim());
  const ownedNames = fridge.map((i) => i.name.trim());
  const seasoningNames = seasonings.filter((s) => s.owned).map((s) => s.name.trim());

  const matchesList = (target: string, list: string[]) =>
    list.some((item) => isIngredientMatch(target, item));

  const usedUrgentSet = new Set<string>();
  const missingSet = new Set<string>();

  const ingredients: RecipeIngredient[] = rawIngredients.map((ing) => {
    const clean = ing.name.trim();
    const norm = normalizeIngredientName(clean);

    if (matchesList(clean, urgentNames)) {
      const matchedName = urgentNames.find((u) => isIngredientMatch(clean, u));
      if (matchedName) usedUrgentSet.add(matchedName);
      return { ...ing, status: 'urgent' };
    }
    if (matchesList(clean, ownedNames)) {
      return { ...ing, status: 'owned' };
    }
    if (matchesList(clean, seasoningNames) || WATER_NAMES.has(norm)) {
      return { ...ing, status: 'seasoning' };
    }
    missingSet.add(clean);
    return { ...ing, status: 'missing' };
  });

  return {
    ingredients,
    usedUrgentIngredients: Array.from(usedUrgentSet),
    missingIngredients: Array.from(missingSet),
  };
}

interface DemoTemplate {
  title: string;
  summary: string;
  cookTimeMinutes: number;
  difficulty: '초보' | '보통';
  rawIngredients: { name: string; amount: string }[];
  steps: string[];
  tip: string;
  optionalAdd?: { name: string; amount: string };
}

const DEMO_POOL: DemoTemplate[] = [
  {
    title: '5분 컷 두부 간장 덮밥',
    summary: '임박한 두부와 대파를 달짝지근한 간장 소스에 조려 따뜻하게 얹어 먹는 자취 필수 한 그릇',
    cookTimeMinutes: 10,
    difficulty: '초보',
    rawIngredients: [
      { name: '두부', amount: '1/2모' },
      { name: '대파', amount: '1/3대' },
      { name: '계란', amount: '1알' },
      { name: '즉석밥', amount: '1공기' },
      { name: '간장', amount: '1.5큰술' },
      { name: '설탕', amount: '0.5큰술' },
      { name: '다진 마늘', amount: '0.5큰술' },
      { name: '참기름', amount: '0.5큰술' },
    ],
    steps: [
      '두부는 한입 크기로 깍둑 썰고 키친타월로 물기를 가볍게 닦아주세요.',
      '팬에 식용유를 두르고 대파를 먼저 볶아 파기름을 낸 뒤 두부를 노릇하게 굽습니다.',
      '간장 1.5큰술, 설탕 0.5큰술, 다진 마늘, 물 2큰술을 섞어 붓고 중불에서 2분간 졸여주세요.',
      '따뜻한 밥 위에 조린 두부와 반숙 계란후라이를 올리고 참기름을 한 바퀴 둘러 완성합니다.',
    ],
    tip: '두부 대신 어묵이나 스팸이 남았다면 똑같은 양념 비율로 대체해도 실패 없어요.',
    optionalAdd: { name: '김가루', amount: '약간' },
  },
  {
    title: '참치 김치 볶음밥',
    summary: '묵은지와 참치캔 하나로 설거지까지 최소화하는 원팬 냉파 대표 메뉴',
    cookTimeMinutes: 12,
    difficulty: '초보',
    rawIngredients: [
      { name: '김치', amount: '1컵' },
      { name: '참치캔', amount: '1/2캔' },
      { name: '대파', amount: '1/3대' },
      { name: '양파', amount: '1/4개' },
      { name: '즉석밥', amount: '1공기' },
      { name: '계란', amount: '1알' },
      { name: '고춧가루', amount: '0.5큰술' },
      { name: '간장', amount: '0.5큰술' },
      { name: '참기름', amount: '1큰술' },
    ],
    steps: [
      '김치는 가위로 잘게 자르고, 양파와 대파는 송송 썰어 준비합니다.',
      '팬에 참치 기름을 두르고 대파와 양파를 1분간 볶아 향을 내세요.',
      '김치와 설탕 한 꼬집, 고춧가루를 넣고 김치가 투명해질 때까지 볶다가 참치를 넣습니다.',
      '밥을 넣고 간장을 팬 가장자리에 둘러 불향을 입힌 뒤, 참기름과 계란후라이를 얹어 마무리합니다.',
    ],
    tip: '김치가 너무 시다면 설탕 반 스푼을 먼저 넣고 볶으면 신맛이 부드럽게 잡혀요.',
    optionalAdd: { name: '모짜렐라 치즈', amount: '한 줌' },
  },
  {
    title: '양파 계란 덮밥 (초간단 오야코동풍)',
    summary: '양파를 달큰하게 졸여 몽글몽글한 계란으로 감싼 부드러운 10분 저녁 메뉴',
    cookTimeMinutes: 10,
    difficulty: '초보',
    rawIngredients: [
      { name: '양파', amount: '1/2개' },
      { name: '계란', amount: '2알' },
      { name: '대파', amount: '1/4대' },
      { name: '즉석밥', amount: '1공기' },
      { name: '간장', amount: '1.5큰술' },
      { name: '설탕', amount: '0.5큰술' },
      { name: '물', amount: '5큰술' },
      { name: '후추', amount: '약간' },
    ],
    steps: [
      '양파는 얇게 채 썰고, 계란 2알은 알끈만 풀어질 정도로 가볍게 섞어둡니다.',
      '작은 팬에 물 5큰술, 간장 1.5큰술, 설탕 0.5큰술과 채 썬 양파를 넣고 중불에서 3분 끓입니다.',
      '양파가 부드러워지면 약불로 줄이고 계란물을 둥글게 부어 뚜껑을 덮고 1분간 익혀주세요.',
      '계란이 반숙 상태로 몽글해지면 밥 위에 그대로 밀어 올리고 송송 썬 대파와 후추를 뿌립니다.',
    ],
    tip: '굴소스 반 티스푼을 추가하면 일식당 덮밥 못지않은 감칠맛이 살아나요.',
  },
  {
    title: '얼큰 두부 김치찌개 (1인 뚝배기)',
    summary: '임박한 두부와 김치, 남은 채소를 한 번에 털어 넣는 든든한 자취 집밥',
    cookTimeMinutes: 18,
    difficulty: '초보',
    rawIngredients: [
      { name: '김치', amount: '1.5컵' },
      { name: '두부', amount: '1/2모' },
      { name: '참치캔', amount: '1/2캔' },
      { name: '양파', amount: '1/4개' },
      { name: '대파', amount: '1/3대' },
      { name: '다진 마늘', amount: '0.5큰술' },
      { name: '고춧가루', amount: '1큰술' },
      { name: '간장', amount: '1큰술' },
    ],
    steps: [
      '냄비에 참치 기름을 살짝 두르고 먹기 좋게 자른 김치를 2분간 먼저 볶아주세요.',
      '물 350ml와 양파, 다진 마늘, 고춧가루, 간장을 넣고 센불에서 팔팔 끓입니다.',
      '국물이 우러나면 참치와 도톰하게 썬 두부를 넣고 중불에서 7분 더 끓여주세요.',
      '마지막에 대파를 올리고 한소끔만 더 끓여 따뜻하게 즐깁니다.',
    ],
    tip: '국물이 밋밋하다면 김치 국물 2~3큰술을 넣으면 별도 육수 없이도 깊어져요.',
  },
  {
    title: '대파 계란 볶음밥',
    summary: '파기름 향이 가득한 고슬고슬한 7분 초스피드 한 끼',
    cookTimeMinutes: 8,
    difficulty: '초보',
    rawIngredients: [
      { name: '대파', amount: '1/2대' },
      { name: '계란', amount: '2알' },
      { name: '즉석밥', amount: '1공기' },
      { name: '식용유', amount: '2큰술' },
      { name: '간장', amount: '1큰술' },
      { name: '굴소스', amount: '0.5큰술' },
      { name: '후추', amount: '약간' },
    ],
    steps: [
      '대파를 잘게 송송 썰어 식용유를 두른 팬에 약불로 천천히 볶아 파기름을 만듭니다.',
      '파를 한쪽으로 밀고 계란 2알을 깨 넣어 빠르게 스크램블 해주세요.',
      '즉석밥은 데우지 않고 그대로 넣어 주걱으로 누르듯 고슬고슬하게 볶아줍니다.',
      '팬 가장자리에 간장 1큰술을 태우듯 넣고 굴소스·후추로 간을 맞춰 완성합니다.',
    ],
    tip: '즉석밥은 전자레인지에 돌리지 않고 차가운 상태로 볶아야 밥알이 뭉치지 않아요.',
  },
  {
    title: '양파 참치 마요 덮밥',
    summary: '달콤짭짤한 간장 양파 볶음과 담백한 참치, 마요네즈의 실패 없는 조합',
    cookTimeMinutes: 12,
    difficulty: '초보',
    rawIngredients: [
      { name: '참치캔', amount: '1캔' },
      { name: '양파', amount: '1/2개' },
      { name: '계란', amount: '1알' },
      { name: '즉석밥', amount: '1공기' },
      { name: '간장', amount: '1큰술' },
      { name: '설탕', amount: '0.5큰술' },
      { name: '마요네즈', amount: '1.5큰술' },
    ],
    steps: [
      '양파는 얇게 채 썰고, 참치는 기름을 꼭 짜서 준비합니다.',
      '팬에 양파와 간장 1큰술, 설탕 0.5큰술, 물 2큰술을 넣고 갈색빛이 돌 때까지 졸여주세요.',
      '계란은 부드럽게 스크램블해 둡니다.',
      '밥 위에 간장 양파 → 스크램블 에그 → 참치 순으로 올리고 마요네즈를 지그재그로 뿌립니다.',
    ],
    tip: '청양고추나 후추를 살짝 추가하면 느끼함 없이 끝까지 맛있게 먹을 수 있어요.',
    optionalAdd: { name: '조미김', amount: '1봉' },
  },
  {
    title: '바삭 두부 김치 볶음',
    summary: '노릇하게 구운 두부에 매콤달콤 볶은 김치를 곁들이는 고단백 자취 반찬 겸 한 끼',
    cookTimeMinutes: 15,
    difficulty: '초보',
    rawIngredients: [
      { name: '두부', amount: '1/2모' },
      { name: '김치', amount: '1컵' },
      { name: '양파', amount: '1/4개' },
      { name: '대파', amount: '1/4대' },
      { name: '식용유', amount: '1.5큰술' },
      { name: '설탕', amount: '0.5큰술' },
      { name: '참기름', amount: '1큰술' },
    ],
    steps: [
      '두부는 먹기 좋은 두께로 썰어 키친타월로 물기를 닦고 소금을 살짝 뿌립니다.',
      '중불 팬에 식용유를 두르고 두부 앞뒤를 노릇노릇하게 구워 접시에 옮겨 담아요.',
      '같은 팬에 김치와 양파, 설탕을 넣고 4~5분간 볶다가 대파와 참기름으로 마무리합니다.',
      '구운 두부 옆에 볶은 김치를 가지런히 올려 완성합니다.',
    ],
    tip: '두부 물기를 꼭 제거해야 기름이 튀지 않고 겉이 바삭하게 구워져요.',
  },
];

function buildRecipeFromTemplate(
  tpl: DemoTemplate,
  fridge: FridgeItem[],
  seasonings: SeasoningItem[],
  servings: number,
  allowMissing: boolean
): Recipe {
  const rawList =
    allowMissing && tpl.optionalAdd
      ? [...tpl.rawIngredients, tpl.optionalAdd]
      : tpl.rawIngredients;

  const { ingredients, usedUrgentIngredients, missingIngredients } =
    classifyIngredients(rawList, fridge, seasonings);

  return {
    id: makeId('demo_recipe'),
    title: tpl.title,
    summary: tpl.summary,
    cookTimeMinutes: tpl.cookTimeMinutes,
    difficulty: tpl.difficulty,
    servings,
    ingredients,
    steps: tpl.steps,
    tip: tpl.tip,
    usedUrgentIngredients,
    missingIngredients,
  };
}

export function buildDemoRecipes(
  fridge: FridgeItem[],
  seasonings: SeasoningItem[],
  conditions: RecommendConditions
): Recipe[] {
  const excluded = conditions.excludedIngredients.map((s) => s.trim().toLowerCase());
  const filtered = DEMO_POOL.filter(
    (tpl) =>
      !excluded.some(
        (ex) =>
          ex &&
          (tpl.title.toLowerCase().includes(ex) ||
            tpl.rawIngredients.some((ing) => ing.name.toLowerCase().includes(ex)))
      )
  );
  const source = filtered.length >= 3 ? filtered : DEMO_POOL;
  return source
    .slice(0, 3)
    .map((tpl) =>
      buildRecipeFromTemplate(
        tpl,
        fridge,
        seasonings,
        conditions.servings,
        conditions.allowMissing
      )
    );
}

export function buildDemoMealPlan(
  fridge: FridgeItem[],
  seasonings: SeasoningItem[],
  conditions: RecommendConditions
): MealPlan {
  const mealsToUse: MealType[] =
    conditions.meals.length > 0 ? conditions.meals : ['점심', '저녁'];

  const days: MealPlanDay[] = [];
  const missingMap = new Map<string, string>();
  let poolIndex = 0;

  for (let d = 1; d <= conditions.days; d++) {
    const slots = mealsToUse.map((mealType) => {
      const tpl = DEMO_POOL[poolIndex % DEMO_POOL.length];
      poolIndex += 1;
      const recipe = buildRecipeFromTemplate(
        tpl,
        fridge,
        seasonings,
        conditions.servings,
        conditions.allowMissing
      );
      if (conditions.allowMissing) {
        for (const ing of recipe.ingredients) {
          if (ing.status === 'missing' && !missingMap.has(ing.name)) {
            missingMap.set(ing.name, ing.amount);
          }
        }
      }
      return {
        id: makeId(`slot_d${d}`),
        mealType,
        recipe,
      };
    });

    days.push({
      day: d,
      label: d === 1 ? 'Day 1 · 임박 재료 집중 소진' : `Day ${d} · 알뜰 냉파`,
      meals: slots,
    });
  }

  return {
    id: makeId('demo_plan'),
    title: `${conditions.days}일 냉장고 파먹기 식단 (샘플 체험)`,
    createdAt: Date.now(),
    daysCount: conditions.days,
    servings: conditions.servings,
    allowMissing: conditions.allowMissing,
    days,
    shoppingList: Array.from(missingMap.entries()).map(([name, amount]) => ({
      name,
      amount,
      checked: false,
    })),
    summaryTip:
      'Day 1에 유통기한 임박 재료를 우선 소진하고, 이후 끼니는 냉장고 기본 재료와 양념으로 돌려 쓰도록 구성했어요.',
  };
}

export function buildDemoReplacementMeal(
  currentTitle: string,
  fridge: FridgeItem[],
  seasonings: SeasoningItem[],
  conditions: RecommendConditions
): Recipe {
  const alternatives = DEMO_POOL.filter((t) => t.title !== currentTitle);
  const picked = alternatives[Math.floor(Math.random() * alternatives.length)] ?? DEMO_POOL[0];
  return buildRecipeFromTemplate(
    picked,
    fridge,
    seasonings,
    conditions.servings,
    conditions.allowMissing
  );
}
