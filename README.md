# Ducktility Monorepo

취향표 템플릿 플랫폼 대개편을 위한 pnpm workspace 모노레포입니다.

## 구조

- `apps/web`: 웹 앱. PRD 기준 목표 웹 스택은 TanStack Start + React입니다. 라우팅, 페이지 루트, 웹 전용 라이브러리는 여기 둡니다.
- `apps/mobile`: React Native 앱. 네이티브 라우팅, 앱 루트, 플랫폼 전용 라이브러리는 여기 둡니다.
- `packages/shared`: 웹과 RN이 같이 쓸 수 있는 공유 코드입니다. 플랫폼에 묶이지 않는 컴포넌트, 유틸, 스토어만 둡니다.
- `docs`: 기존 프로젝트에서 가져온 제품/설계 문서입니다.
- `spdd`: SPDD 분석/프롬프트 산출물입니다.

## 공유 원칙

- 페이지 루트와 라우팅은 각 앱 안에 둡니다.
- 웹 전용 DOM, RN 전용 네이티브 API, 라우터, 파일 업로드, 이미지 다운로드 구현은 각 앱에 둡니다.
- `packages/shared`에는 순수 도메인 유틸, 쿼리 훅, 상태 스토어, 그리고 React Native Web에서도 동작하는 단순 UI 컴포넌트만 둡니다.
- 플랫폼별 스타일 차이가 필요한 컴포넌트는 shared에 토큰/기본 props를 두고 앱에서 감싸는 방식을 우선합니다.

## 패키지 매니저

이 저장소는 pnpm을 사용합니다. npm workspace로 운영하지 않습니다.

```sh
pnpm install
pnpm dev:web
pnpm dev:mobile
```

## 가져온 문서

- `docs/PRD.md`
- `docs/REDESIGN.md`
- `docs/DESIGN.md`
- `docs/USER_STORIES.md`
- `docs/TEST_SCENARIOS.md`
- `docs/mockup.html`
- `spdd/analysis/GGQPA-XXX-202607102004-[Analysis]-taste-chart-platform-redesign.md`
