# AGENTS.md — 오늘의 냉파 (Today Naengpa)

자취생·1인 가구·직장인을 위한 **A-3 몽글 다이어리 스타일의 냉장고 파먹기(냉파) 레시피 & 식단 추천** 무가입 반응형 웹앱입니다.

## 주요 링크
- **라이브 서비스 (Vercel 자동 배포):** https://today-naengpa.vercel.app
- **GitHub 저장소:** https://github.com/sangsil615/today-naengpa
- **연계 피그마 파일:** https://www.figma.com/design/QCs7Pmmh8snuCeLLMrOYor?node-id=2-200
- **문서:**
  - 서비스 기획서 v1.1: `docs/prd-v1.1.md`
  - 피그마 화면설계서: `docs/figma-design-spec.md`

## 기술 스택 & 개발 명령어
- **Stack:** React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + Lucide React + `@google/genai`
- **저장소:** 서버/DB 없이 브라우저 `localStorage` (`naengpa_v1_*`) 사용, 개인 Gemini API 키(BYOK)도 브라우저에만 저장
- **명령어:**
  - `npm install` — 의존성 설치
  - `npm run dev` — 로컬 개발 서버 실행
  - `npm run build` — TypeScript 타입 체크(`tsc -b`) + Vite 프로덕션 빌드 (커밋 전 통과 확인 권장)

## 디렉터리 구조
- `src/App.tsx` — 전체 앱 상태, 최초 API 키 저장 시 냉장고 초기화, 모바일 뒤로가기 히스토리 연동
- `src/components/Layout.tsx` — 반응형 헤더(모바일 뒤로가기 버튼 포함) / 하단 3탭 바(모바일)
- `src/components/FridgeTab.tsx` — TAB 01 내 냉장고 (후라이 배너, Batch 빠른 추가/선택 전체 취소, 내 냉장고 전체 비우기, 보관위치 필터/검색, 임박 정렬, 기본 양념 14종)
- `src/components/RecommendTab.tsx` — TAB 02 AI 추천 (냉파 식단 짜기 / 단품 레시피 전용 재료 선택 + 냉장고 불러오기, 56px 메인 CTA, 완전 냉파/장보기 토글, 개별 끼니 다시 추천)
- `src/components/SavedTab.tsx` — TAB 03 보관함 (저장한 식단표 + 장보기 체크 영속화, 찜한 레시피)
- `src/components/RecipeDetailModal.tsx` — 레시피 상세 + `요리 완료하고 재료 털기` 소진 확인 시트
- `src/components/SettingsModal.tsx` — 개인 Gemini API 키(BYOK) 설정, 예시 채우기, 데이터 초기화
- `src/components/FryMascot.tsx` — 브랜드 마스코트 '후라이' (`sunny` / `urgent` / `cooking` / `celebrate`)
- `src/services/gemini.ts` — `@google/genai` Interactions API 연동 + 503/429 3단계 자동 폴백(`gemini-4-hydrogen` → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite`) + 완전 냉파 누락 재료(밥 등) 검증·자동 재요청 가드
- `src/data/presets.ts`, `src/data/demoData.ts` — 자주 쓰는 36종 재료 칩, 양념 14종, 재료 매칭(`classifyIngredients`)
- `src/hooks/useLocalStorage.ts`, `src/types/index.ts` — 로컬 스토리지 훅 및 타입 정의

## 핵심 디자인·기획 규칙 (수정 시 유지)
- **A-3 몽글 다이어리 톤앤매너:**
  - Colors: Canvas `#FFFDF4`, Paper `#FFFFFF`, Butter `#FFF6D6`, Yolk `#FFE484`, Warm Border `#EFE5D4`, Cocoa `#4A3B31`, Latte `#8D7A6B`, Apricot `#E07A5F`, Urgent `#FFE4DC` / `#B83B24`, Fresh `#E6F6EC` / `#276E4A`
  - Typography: `Noto Sans KR` (400 / 500 / 700 / 900)
- **식재료 UI:** 식재료 일러스트/이모지 없이 **100% 텍스트 기반 UI** 유지, 감성 요소는 마스코트 **'후라이'**에만 집중
- **레시피 상세 모달:** 조리 단계 탭 체크만 제공하고 불필요한 타이머 UI는 넣지 않음
- **한글 IME 방어:** 입력창 Enter 핸들러에서는 macOS 한글 조합 중복 입력 방지를 위해 `e.nativeEvent.isComposing` 체크 유지
- **AI 호출 원칙:** `@google/genai`의 `ai.interactions.create` 사용 및 기존 503/429 자동 폴백 체인 유지

## 멀티 기기(Git) 작업 규칙
- 작업 시작 전 `git pull origin main`으로 최신 변경 사항을 먼저 받기
- `main` 브랜치에 푸시하면 Vercel(`today-naengpa.vercel.app`)에 자동 배포되므로, 푸시 전 `npm run build`로 빌드 오류 여부를 확인
