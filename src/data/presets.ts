import type {
  FridgeItem,
  IngredientCategory,
  RecommendConditions,
  SeasoningItem,
} from '../types';

export interface QuickIngredientPreset {
  name: string;
  category: IngredientCategory;
}

export const INGREDIENT_CATEGORIES: IngredientCategory[] = [
  '채소',
  '육류·계란',
  '두부·유제품',
  '해산물',
  '면·밥·가공',
  '기타',
];

export const QUICK_INGREDIENTS: QuickIngredientPreset[] = [
  // 채소
  { name: '대파', category: '채소' },
  { name: '양파', category: '채소' },
  { name: '김치', category: '채소' },
  { name: '감자', category: '채소' },
  { name: '당근', category: '채소' },
  { name: '애호박', category: '채소' },
  { name: '버섯', category: '채소' },
  { name: '양배추', category: '채소' },
  { name: '콩나물', category: '채소' },
  { name: '청양고추', category: '채소' },
  { name: '깻잎', category: '채소' },
  { name: '시금치', category: '채소' },
  // 육류·계란
  { name: '계란', category: '육류·계란' },
  { name: '돼지고기', category: '육류·계란' },
  { name: '닭가슴살', category: '육류·계란' },
  { name: '대패삼겹살', category: '육류·계란' },
  { name: '소고기', category: '육류·계란' },
  { name: '베이컨', category: '육류·계란' },
  // 두부·유제품
  { name: '두부', category: '두부·유제품' },
  { name: '순두부', category: '두부·유제품' },
  { name: '우유', category: '두부·유제품' },
  { name: '치즈', category: '두부·유제품' },
  { name: '버터', category: '두부·유제품' },
  // 해산물
  { name: '참치캔', category: '해산물' },
  { name: '냉동새우', category: '해산물' },
  { name: '어묵', category: '해산물' },
  { name: '고등어', category: '해산물' },
  { name: '오징어', category: '해산물' },
  // 면·밥·가공
  { name: '즉석밥', category: '면·밥·가공' },
  { name: '스팸', category: '면·밥·가공' },
  { name: '소시지', category: '면·밥·가공' },
  { name: '라면', category: '면·밥·가공' },
  { name: '소면', category: '면·밥·가공' },
  { name: '파스타면', category: '면·밥·가공' },
  { name: '식빵', category: '면·밥·가공' },
  { name: '만두', category: '면·밥·가공' },
];

export const DEFAULT_SEASONINGS: SeasoningItem[] = [
  { id: 'salt', name: '소금', owned: true },
  { id: 'sugar', name: '설탕', owned: true },
  { id: 'soy', name: '간장', owned: true },
  { id: 'oil', name: '식용유', owned: true },
  { id: 'sesame_oil', name: '참기름', owned: true },
  { id: 'gochujang', name: '고추장', owned: true },
  { id: 'chili_powder', name: '고춧가루', owned: true },
  { id: 'garlic', name: '다진 마늘', owned: true },
  { id: 'pepper', name: '후추', owned: true },
  { id: 'oyster', name: '굴소스', owned: true },
  { id: 'ketchup', name: '케첩', owned: true },
  { id: 'mayo', name: '마요네즈', owned: true },
  { id: 'vinegar', name: '식초', owned: true },
  { id: 'doenjang', name: '된장', owned: true },
];

export const DEFAULT_CONDITIONS: RecommendConditions = {
  days: 3,
  meals: ['점심', '저녁'],
  servings: 1,
  maxTime: '30분',
  difficulty: '초보',
  excludedIngredients: [],
  allowMissing: false,
  prioritizeUrgent: true,
};

export const STARTER_FRIDGE_ITEMS: Omit<FridgeItem, 'id' | 'addedAt'>[] = [
  { name: '두부', category: '두부·유제품', urgency: 'today', memo: '반 모 남음' },
  { name: '대파', category: '채소', urgency: 'soon', memo: '1대' },
  { name: '계란', category: '육류·계란', urgency: 'normal', memo: '6알' },
  { name: '김치', category: '채소', urgency: 'normal', memo: '묵은지' },
  { name: '양파', category: '채소', urgency: 'soon', memo: '1개' },
  { name: '참치캔', category: '해산물', urgency: 'normal', memo: '1캔' },
  { name: '즉석밥', category: '면·밥·가공', urgency: 'normal', memo: '3개' },
];

export function inferCategory(name: string): IngredientCategory {
  const normalized = name.trim().toLowerCase();
  const matched = QUICK_INGREDIENTS.find(
    (item) => item.name.toLowerCase() === normalized
  );
  if (matched) return matched.category;

  if (/(파|양파|마늘|김치|감자|고구마|당근|호박|버섯|배추|무|오이|시금치|콩나물|숙주|고추|깻잎|상추|브로콜리|토마토|피망|파프리카|부추|미나리|양상추)/.test(normalized)) {
    return '채소';
  }
  if (/(계란|달걀|돼지|소고기|닭|오리|삼겹|목살|앞다리|안심|베이컨|고기|차돌)/.test(normalized)) {
    return '육류·계란';
  }
  if (/(두부|우유|치즈|버터|요거트|생크림|크림치즈|연두부)/.test(normalized)) {
    return '두부·유제품';
  }
  if (/(참치|새우|어묵|고등어|오징어|연어|멸치|게맛살|크래미|조개|바지락|명란|꽁치|해물)/.test(normalized)) {
    return '해산물';
  }
  if (/(밥|스팸|햄|소시지|라면|면|우동|파스타|빵|떡|만두|또띠아|시리얼|카레|짜장|통조림|옥수수)/.test(normalized)) {
    return '면·밥·가공';
  }
  return '기타';
}
