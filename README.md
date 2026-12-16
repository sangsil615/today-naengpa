# 오늘의 냉파 (Today Naengpa)

자취생 · 1인 가구 · 직장인을 위한 **A-3 몽글 다이어리 스타일의 냉장고 파먹기(냉파) 레시피 & 식단 추천** 반응형 웹앱입니다.

- **라이브 사이트**: https://today-naengpa.vercel.app

## 주요 기능
- **내 냉장고**: 재료 직접 입력, 자주 쓰는 자취 재료 원터치 칩 추가, `오늘 임박 / D-3 / 여유` 원터치 표시, 선택 수량·메모, 접이식 기본 양념 14종 체크 리스트
- **AI 추천 (단품 레시피 / 냉파 식단 짜기)**:
  - 1·3·7일 식단 기간 및 아침·점심·저녁 자유 끼니 선택
  - 인원수, 조리 시간, 난이도, 못 먹는 재료 제외, 임박 재료 우선 소진
  - 완전 냉파(100% 보유 재료) 기본 + 부족한 재료 1~2개 허용 시 자동 장보기 체크리스트
  - 식단표에서 마음에 안 드는 **특정 끼니만 다시 추천(교체)**
  - 개인 Gemini API 키(BYOK) 지원 및 키 없이 둘러보는 **샘플 체험 모드**
- **보관함**: 저장한 식단표(장보기 체크 상태 유지) 및 찜한 레시피 관리 (로그인 없이 브라우저 `localStorage` 저장)
- **피그마용 화면설계서**: [`docs/figma-design-spec.md`](./docs/figma-design-spec.md)

## 로컬 실행 방법
```bash
npm install
npm run dev
```

## 무료 배포 방법 (Vercel 추천)
1. 이 폴더(`today-naengpa`)를 GitHub 저장소에 푸시합니다.
2. [Vercel](https://vercel.com)에 로그인 후 **Add New → Project**에서 해당 저장소를 선택합니다.
3. Framework Preset이 `Vite`로 자동 인식되며, 별도 환경변수 없이 **Deploy**를 누르면 1분 내에 무료 배포가 완료됩니다. (Cloudflare Pages, Netlify, GitHub Pages에서도 동일하게 무료 정적 배포 가능)
