# "덕질 여정" (Journey) 기능 명세 — 리뉴얼 이관용

> 홈 화면에서 `우리는 어디를 건너 하나가 되었는가`라는 문구로 진입하는 기능. 정식 이름은 코드상 `journey`이며, 이 문구 자체는 **다인용(여정 합치기) 결과의 기본 제목**으로 쓰인다. 팬이 "거쳐 간 최애 → 현재 최애"로 이어지는 덕질 히스토리를 원형 프로필 이미지 체인으로 시각화하고, 여러 명의 여정을 한 장의 이미지로 합칠 수 있게 하는 기능이다.

## 0. 전체 흐름

```
/ (홈)
 └─ "우리는 어디를 건너 하나가 되었는가" 카드 → /journey
      ├─ "나의 여정 입력하기" → /journey/form            (1인용 폼)
      │     └─ 제출 → POST /api/share/create (responseType: "journey")
      │           → /result?shareId=xxx                 (1인용 결과 렌더링)
      │                 └─ "여정 합치러 가기" → /journey/combine
      └─ "여정 합치기" → /journey/combine                (다인용 폼)
            └─ 여러 명의 /result?shareId=xxx 링크를 입력
            └─ 완료 → 같은 페이지 내부 상태 전환으로 다인용 결과 렌더링
```

핵심은 **1인용 데이터가 먼저 서버에 저장되고, 다인용 합치기는 그 결과 링크(`shareId`)들을 다시 읽어와 클라이언트에서만 합성**한다는 점이다. 다인용 결과는 서버에 저장되지 않고 그 자리에서 캔버스로 그려 PNG로 다운로드한다.

관련 파일:

| 역할                    | 파일                                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| 진입 페이지             | `src/app/journey/page.tsx`                                                                   |
| 1인용 폼                | `src/app/journey/form/page.tsx`                                                              |
| 1인용 결과 렌더링       | `src/app/result/page.tsx` (journey 분기 + `generateJourneyCanvas`)                           |
| 다인용 폼 + 결과 렌더링 | `src/app/journey/combine/page.tsx` (폼: `JourneyCombinePage`, 렌더링: `CombineDownloadView`) |
| 구버전 리다이렉트 스텁  | `src/app/journey/combine/download/page.tsx` (`/journey/combine`으로 redirect만 함)           |
| 저장 API                | `src/app/api/share/create/route.ts`                                                          |
| 조회 API                | `src/app/api/share/[id]/route.ts`                                                            |
| 결과 카드 공통 래퍼     | `src/components/preference/PreferenceChartCard.tsx`                                          |

---

## 1. 1인용 폼 — `src/app/journey/form/page.tsx`

사용자 한 명이 자신의 덕질 히스토리를 입력하는 화면. "거쳐 간 최애"(과거 애정 대상)를 순서대로 여러 개 넣고, 선택적으로 "현재 최애"(도착지)를 넣는다.

### 데이터 모델

```ts
type JourneyItem = {
  id: string;
  name: string;
  imageUrl: string | null; // data URL(업로드 직후) 또는 CDN URL
};
```

- `items: JourneyItem[]` — 거쳐 간 최애 목록 (최소 1개 이상 필요)
- `destination: JourneyItem` — 현재 최애 (선택 사항, 이름+이미지 둘 다 있어야 유효)

### 입력 UX

- **순서 변경**: `@dnd-kit`(`DndContext` + `SortableContext`, `verticalListSortingStrategy`)로 드래그 정렬. `PointerSensor`(5px 이동) + `TouchSensor`(200ms 지연, 5px 허용)로 마우스/터치 모두 지원.
- **아이템 추가/삭제**: `addItem`으로 빈 아이템 추가, `removeItem`은 최소 1개는 남기고 삭제 불가.
- **이름 입력**: `maxLength={15}`. 폼 안내 문구로 "이름은 최대한 짧게 적어야 결과가 예쁘게 나와요!"를 명시 — 결과 캔버스에서 이름이 원 아래 좁은 폭(약 110px)에 줄바꿈되기 때문.
- **이미지 선택**: 각 아이템 클릭 시 바텀시트 모달(`JourneySelectModal`)이 뜨고, 두 경로 중 선택:
  1. **직접 업로드** — `compressImage()`가 캔버스로 정사각형 크롭(400×400) 후 `image/webp` quality 0.7의 data URL로 변환.
  2. **아이돌 멤버에서 선택** — `JourneyGroupSelectionView`(그룹 타입 탭: 보이그룹/걸그룹/혼성그룹/남자솔로/여자솔로, `useGroups` 훅) → `JourneyMemberSelectionView`(`useMembers` 훅, 3열 그리드)로 그룹→멤버 순서로 드릴다운.
- **현재 최애(destination)**: 동일한 모달 재사용, 이름 인풋만 별도 필드.

### 제출 로직 (`handleSubmit`)

1. `items` 중 이름+이미지가 모두 채워진 것만 필터링(`filledItems`). 0개면 토스트 에러.
2. 중복 제출 방지: `isSubmittingRef`(동기 락) + `isSubmitting` state 이중 체크.
3. `imageUrl`이 `data:image/`로 시작하는 항목만 모아 `uploadImagesDirect()`로 R2에 직접 업로드 → CDN URL 배열을 받아 원래 순서에 맞게 치환. (아이돌 DB에서 고른 이미지는 이미 CDN URL이라 재업로드하지 않음)
4. `POST /api/share/create`에 `{ responseType: "journey", responses: { items, destination } }` 전송.
5. 성공 시 `router.push(/result?shareId=...)`. 실패 시에만 `isSubmittingRef`/`isSubmitting`을 리셋(성공 후 페이지 이동 전 재클릭 방지 목적).

### 이관 시 참고

- 이미지 크롭 비율은 정사각형 고정(400px), 결과 렌더링도 원형 크롭을 다시 하므로 업로드 단계와 렌더 단계에 크롭 로직이 두 곳(폼 압축 + 캔버스 `drawCircleImage`)에 존재 — 새 스키마에서는 하나로 통합 가능.
- "이름 15자 제한"과 "결과 캔버스 줄바꿈 폭(NAME_MAX_WIDTH=110px)"이 암묵적으로 짝을 이루고 있음. 폰트나 레이아웃을 바꾸면 같이 조정해야 함.

---

## 2. 다인용 폼 — `src/app/journey/combine/page.tsx` (`JourneyCombinePage`)

"여정 합치기": 총대 역할의 한 사람이 여러 친구의 1인용 결과 링크를 모아 하나의 비교 이미지로 만든다.

### 데이터 모델

```ts
type UserData = {
  id: string;
  name: string;
  url: string; // 각자의 /result?shareId=xxx 링크
  profileImage: string | null; // 이 화면에서 직접 업로드하는 아바타(선택)
};

type JourneyUserData = {
  name: string;
  profileImage: string | null;
  items: Array<{ name: string; imageUrl: string }>;
  destination: { name: string; imageUrl: string } | null;
};

type CombineData = {
  title: string;
  highlight: string; // 제목 중 강조할 부분 문자열
  highlightColor: string;
  journeyUsers: JourneyUserData[];
};
```

### 입력 UX

1. **사용자 목록**: 기본 2명, `addUser`로 무제한 추가, `removeUser`는 최소 2명 유지. 각 사용자마다:
   - 아바타 업로드(선택, `compressImage(file, 128)`로 128px 압축) — 이 아바타는 본인이 입력한 여정 데이터와 무관하게 합본 이미지에서 자신을 나타내는 용도.
   - 이름 입력.
   - **여정 결과 링크**(`url`) 입력 — 1인용 폼에서 만든 `/result?shareId=...` 링크를 그대로 붙여넣는 방식.
2. **공유 도착지 설정** (토글): 켜면 모든 사용자의 `destination`을 무시하고 하나의 공통 도착지(이름+이미지)로 덮어씀. 이미지 선택은 1인용 폼과 동일한 모달(`CombineDestModal` — 업로드/아이돌 선택).
3. **제목 설정**: `titleText`(기본값 `"우리는 어디를 건너 하나가 되었는가"`), `highlightText`(기본값 `"하나"`), `highlightColor`(프리셋 8색 중 선택). 미리보기 박스에서 `titleText`를 `highlightText` 기준으로 split해 실시간으로 강조색 미리보기.

### 완료 로직 (`handleComplete`)

1. 모든 사용자의 이름+URL이 채워졌고 2명 이상인지 확인.
2. **URL 검증**: `new URL(user.url)`로 파싱해 pathname의 첫 세그먼트가 `result`인지 확인. 아니면 사용자 이름을 모아 에러 토스트("~의 링크가 올바르지 않습니다. 여정 결과 링크만 입력해 주세요.").
3. **병렬 페치**: 각 URL의 `shareId` 쿼리 파라미터를 직접 파싱해 `/api/preference-data`를 거치지 않고 `GET /api/share/{shareId}`를 바로 호출(서버리스 함수 호출 절반 절약이라는 주석 있음). `Promise.all`로 전원 동시 요청.
   - 응답의 `responseType`이 `"journey"`가 아니거나 실패하면 해당 사용자를 `failedUsers`에 적재.
   - 공유 도착지가 설정돼 있으면 각 사용자의 `destination`을 그걸로 덮어씀.
4. 일부 실패해도 1명 이상 성공하면 진행(실패자는 에러 토스트로만 알림). 전원 실패하면 진행 중단.
5. `orderedUsers`로 입력 순서를 유지(병렬 fetch 결과가 순서를 보장하지 않으므로 원래 `users` 배열 순서 기준으로 재정렬).
6. `combineData` state에 저장하고 `view`를 `"download"`로 전환 — **별도 라우트로 이동하지 않고 같은 컴포넌트 안에서 조건부 렌더링**만 바뀐다.

### 참고: 구버전 호환 코드

- `sessionStorage.getItem("journeyCombineData")`를 마운트 시 확인하는 로직이 있음 — 예전 배포에서 `/journey/combine/download`라는 별도 라우트로 데이터를 넘기던 방식의 잔재. 지금은 `journey/combine/download/page.tsx`가 `/journey/combine`으로 redirect만 하는 스텁이라, 옛날 북마크/링크 호환용으로만 남아있다. 새 구현에서는 안 가져가도 됨.

---

## 3. 1인용 결과 렌더링 — `src/app/result/page.tsx`

`/result?shareId=xxx`는 template/ticker/custom/journey 4가지 `responseType`을 한 페이지에서 분기 처리하는데, journey 분기만 발췌하면:

### 데이터 로드

- `GET /api/share/{shareId}`로 `{ responseType: "journey", responses: { items, destination }, color }`를 받음.
- `title`은 하드코딩된 `"나의 덕질 여정"`으로 고정(다인용과 달리 커스터마이징 UI 없음).
- 색상은 `shareData.color`가 없으면 `DEFAULT_COLOR = "#4D96FF"`.

### 렌더링 구조

- 카드 래퍼는 공통 컴포넌트 `PreferenceChartCard`(제목 + 흰 카드 + 하단 로고)를 그대로 사용.
- 실제 그림은 `<img>`로 표시되는데, 이 이미지 자체가 **클라이언트에서 `<canvas>`로 그려서 `toDataURL("image/png")`한 결과**다. `useEffect`가 `shareData`/`title`이 바뀔 때마다 `generateJourneyCanvas(journeyData, title, { showTitle: false, showLogo: false })`를 호출해 `journeyDisplayUrl` state에 저장 — 카드 안에서는 제목/로고를 카드 자체가 이미 그리므로 캔버스에서는 빼고 그린다(다운로드 시엔 `showTitle`/`showLogo` 기본값 `true`로 다시 그려서 완전한 단독 이미지를 만든다는 뜻이나, 실제로 `handleDownload`는 화면에 이미 그려진 카드 DOM(`#preference-chart`)을 `downloadImage()`로 캡처하는 방식이라 `generateJourneyCanvas`를 title/logo 포함으로 재호출하는 코드는 없음 — 카드 DOM 전체를 이미지로 캡처).

### `generateJourneyCanvas` 알고리즘 (핵심 로직)

입력: `{ items, destination }`, 출력: `HTMLCanvasElement`.

1. **폰트 프리로드**: `ensureJourneyFontsLoaded()`가 `DoolgiMayoGothic`(이름용)과 `Pretendard Variable`(제목용) 폰트를 `document.fonts.load` + `.ready`로 강제 로드. 실패해도 120ms 대기 후 재시도, 그래도 안 되면 기본 폰트로 폴백.
2. **노드 목록 구성**: `items` 전부 + (있으면) `destination`을 순서대로 이어붙여 `allNodes` 하나의 배열로 만듦 (destination은 `isDest: true`로 구분).
3. **이름 줄바꿈 사전 계산**: `wrapText()`(공백 기준 줄바꿈, 한 단어가 `maxWidth`(110px)를 넘으면 글자 단위로 강제 분할)로 모든 노드 이름의 최대 줄 수를 구해 행 높이(`ROW_HEIGHT`)를 정함.
4. **동적 열(column) 개수 계산**: 노드가 5개 이하면 한 줄(`COLS = nodeCount`). 그 이상이면 `COLS ≈ sqrt(0.75 × N × ROW_HEIGHT/ITEM_SPACING)`로 대략 3:4 세로 비율이 되도록 3~8 사이에서 반올림 — 즉 **아이템이 많아지면 자동으로 여러 줄로 접히는 스네이크(뱀) 레이아웃**.
5. **스네이크 좌표 배치**: 홀수 행은 오른쪽에서 왼쪽으로(`col = COLS - 1 - col`), 짝수 행은 왼쪽에서 오른쪽으로 진행. 행이 바뀌는 지점은 직선이 아니라 **베지어 U턴 커브**(`bezierCurveTo`)로 연결.
6. **도착지 특수 배치**: 도착지가 마지막 행에 혼자 남고 이전 행이 오른쪽으로 진행 중이었다면, U턴 없이 같은 행에 나란히 배치하고 사이 간격을 `DEST_EXTRA_GAP(80px)`만큼 더 벌림(`destAloneGoingRight` 분기). 그 외에는 스네이크 규칙을 그대로 따르되 도착지 직전 간격만 넓힘.
7. **캔버스 크기**: 모든 노드 좌표의 min/max로 실제 필요한 폭/높이를 역산(`logicalWidth`, `logicalHeight`), `SCALE = 5`배로 고해상도 렌더링.
8. **이미지 프리로드**: `resolveImageSrc()`가 상대경로/절대 URL 모두 `getProfileImageUrl(..., "large")`로 정규화(단, 이미 `data:`인 경우는 그대로). 전 노드 이미지 + (필요시) 로고를 `Promise.all`로 동시 로드.
9. **그리기 순서**: 배경 → (옵션)제목 텍스트 → 노드 간 연결선/커브/화살표(`>>`/`<<`, 도착지 직전에만 표시) → 각 노드(원형 크롭 이미지 또는 빈 회색 원 `drawEmptyCircle`, 도착지는 파란 테두리 추가) + 이름 텍스트 → (옵션)로고.
10. 이미지가 없는 노드(`imageUrl === "/empty.jpg"`)는 빈 회색 원(`#F3F4F6` 채우기 + `#E5E7EB` 테두리)으로 대체.

### 다운로드/공유 액션

- **다운로드**: `downloadImage("preference-chart", "나의 덕질 여정")` — 카드 DOM 전체를 캡처(별도 유틸 `@/utils/downloadImage`).
- **여정 합치러 가기** 버튼 → `/journey/combine`으로 이동(이 링크를 다인용 폼에서 붙여넣게 됨).
- **링크 복사**, **X(트위터) 공유**도 제공.
- 안내 문구로 "이 링크를 친구들에게 공유한 뒤, 여정 합치기에서 모아보면 **"우리는 어디를 건너 하나가 되었는가"** 양식으로 볼 수 있어요!"가 표시됨 — 다인용 결과의 기본 제목을 여기서 미리 홍보하는 문구.

---

## 4. 다인용 결과 렌더링 — `CombineDownloadView` (`src/app/journey/combine/page.tsx` 내부)

폼 완료 후 `view === "download"`일 때 같은 컴포넌트 트리 안에서 렌더링된다(라우트 전환 없음). 1인용과 달리 **행(row) 기반 레이아웃**: 한 사람 = 한 가로 줄.

### 캔버스 크기 산정

- `maxItems = 모든 사용자 items 중 최댓값`, 도착지가 한 명이라도 있으면 `hasDestination = true`.
- `logicalWidth`는 프로필 열(`PROFILE_X=120`) + 아이템 시작 열(`ITEMS_START_X=280`) + `maxItems × itemSpacing(120)` + (도착지가 있으면 80px 여유 + 화살표/원 공간).
- `logicalHeight = TITLE_HEIGHT(100) + userData.length × ROW_HEIGHT(160) + padding`.
- **캔버스 해상도 상한 처리**: `TARGET_SCALE=3`을 기본으로 하되, 사용자 수가 많아 `logicalWidth/Height`가 커지면 브라우저 캔버스 한계(`MAX_CANVAS_EDGE=4096`, `MAX_CANVAS_AREA=4096²`)를 넘지 않도록 `exportScale`을 `min(edgeScale, areaScale, TARGET_SCALE)`로 자동 축소(`useMemo`). 1인용 캔버스에는 없는 안전장치 — 다인용은 인원이 많아질수록 캔버스가 매우 커질 수 있기 때문.

### 그리기 순서 (`drawCanvas`, `useEffect` 내부)

1. 폰트 로드 대기(`document.fonts.ready`).
2. 이미지 프리로드: 사용자별 아바타(`profile-{i}`), 사용자별 아이템(`item-{ui}-{ii}`), 사용자별 도착지(`dest-{i}`), 로고. `preloadProgress` state로 로딩 진행률(로딩된 개수/전체)을 UI에 진행바로 표시.
3. **제목**: `highlightText`가 `titleText`에 포함되면 문자열을 split해 일반 텍스트(`600 32px`, `TEXT_COLOR`)와 강조 텍스트(`700 32px`, `highlightColor`)를 각각 다른 폰트 굵기/색으로 이어 그림(가운데 정렬을 수동으로 구현 — 전체 폭을 미리 측정해 시작 X좌표를 계산한 뒤 `textAlign="left"`로 조각조각 그림).
4. **사용자별 행**: 왼쪽부터 아바타 원(없으면 빈 원) + 이름(`drawWrappedText`, 최대 2줄, 초과 시 `...` 말줄임) → 그 사용자의 아이템들을 가로로 나열(원 + 이름, 아이템 사이는 `highlightColor` 직선으로 연결) → (도착지가 있으면) 마지막 아이템에서 `highlightColor` 직선 + `>>` 화살표로 도착지 원 + 이름까지 연결.
   - 다인용은 **스네이크/U턴이 없다** — 사용자별로 한 줄씩만 쓰기 때문에 1인용의 복잡한 열 계산(`COLS`, 베지어 U턴)이 필요 없음. 대신 사용자 수만큼 세로로 늘어난다.
   - 아이템 개수가 사용자마다 다를 수 있는데(`maxItems` 기준으로 폭만 맞추고), 각 사용자의 실제 아이템 개수만큼만 그린다.
5. 로고를 하단 중앙에 그림.

### 텍스트 줄바꿈 (`drawWrappedText`)

`generateJourneyCanvas`의 `wrapText`와 별개로 다인용 전용 헬퍼가 하나 더 있음(파라미터화된 버전 — `maxLines`, `fontSize`, `lineHeight`, `weight`, `color`, `fontFamily`를 인자로 받고, 최대 줄 수를 넘으면 마지막 줄을 잘라 `...`을 붙임). 1인용의 `wrapText`는 줄 수 제한이 없고 wordwrap만 하는 더 단순한 버전 — **두 파일에 이름은 다르지만 목적이 겹치는 헬퍼가 중복 구현돼 있다.**

### 다운로드

- `canvasRef.current.toBlob(...)` → `file-saver`의 `saveAs(blob, "journey-chart.png")`로 다운로드. (1인용은 DOM 캡처 방식, 다인용은 캔버스 자체를 blob으로 직접 저장 — 방식이 다르다.)
- 다운로드 버튼은 `imagesLoaded` state가 true가 될 때까지(모든 이미지 프리로드 완료) 비활성화.

---

## 5. 결과 이미지 디자인 구현 상세 — "어떻게 그렸는가"

두 렌더러 모두 결과물이 **DOM이 아니라 `<canvas>` 픽셀로 직접 그려진 이미지**라서, 색상·폰트·간격이 CSS가 아니라 JS 상수와 `ctx.font`/`ctx.fillStyle` 문자열로 박혀 있다. 리뉴얼 시 이 상수들을 그대로 옮기거나(동일 룩 유지), 의도적으로 새 디자인 시스템 값으로 교체할지 결정해야 한다.

### 5.1 폰트 소스 (`src/app/globals.css`)

```css
@font-face {
  font-family: "DoolgiMayoGothic";
  src: url("../../public/Dovemayo.ttf");
}
@font-face {
  font-family: "YeogiOttaeJalnan";
  src: url("../../public/Jalnan2TTF.ttf");
}
@import url(".../pretendardvariable-dynamic-subset.min.css"); /* "Pretendard Variable" */
```

- **DoolgiMayoGothic**(`Dovemayo.ttf`) — 손글씨 느낌의 둥근 고딕. 1인용 캔버스의 **이름 라벨**에만 쓰인다.
- **YeogiOttaeJalnan**(`Jalnan2TTF.ttf`) — 두꺼운 타이틀 전용 폰트. `PreferenceChartCard`의 **카드 헤더 제목**(예: "나의 덕질 여정")에만 쓰인다. 캔버스 내부에는 안 쓰임.
- **Pretendard Variable** — 나머지 전부(제목, 화살표, 다인용의 모든 텍스트)의 기본 산세리프.
- 캔버스에 그리기 전 `ensureJourneyFontsLoaded()`(1인용에서만 존재)가 `document.fonts.load()` + `.ready`로 강제 로드 — 웹폰트 로딩 전에 그리면 기본 폰트로 잘못 렌더링되는 걸 방지하는 용도. 다인용(`CombineDownloadView`)은 이 함수 없이 `await document.fonts.ready`만 호출한다(살짝 덜 엄격함 — 이관 시 통일 권장).

### 5.2 공통 카드 프레임 — `PreferenceChartCard.tsx`

1인용 결과만 이 컴포넌트로 감싸진다(다인용은 캔버스 단독, 아래 5.6 참고).

```
바깥 래퍼   : rounded-[20px], padding(px-4 py-3), background = hexToRgba(color, 0.12)  ← 강조색의 12% 옅은 틴트
안쪽 카드   : bg-white, rounded-[14px], border 1px solid hexToRgba(color, 0.4)
헤더        : 제목 텍스트, fontFamily "YeogiOttaeJalnan", fontWeight normal, fontSize 18px,
              letterSpacing -0.2px, color = 강조색 그대로(hexToRgba 아님, 원색)
콘텐츠 영역 : margin 10px(mx-2.5 mb-2.5), rounded-[14px], padding(px-3 pt-3.5 pb-2.5)
              → 여기 안에 저해상도 <img>(journeyDisplayUrl)가 들어감
푸터        : 우측 정렬 ducktility 로고, height 12px(h-3), opacity 80%
```

`hexToRgba(hex, alpha)`는 hex를 r/g/b로 파싱해 `rgba(r,g,b,alpha)` 문자열을 반환하는 단순 헬퍼. **강조색 하나(`shareData.color`, 기본 `#4D96FF`)로 카드 배경 틴트 + 테두리 + 제목 색을 전부 파생**시키는 게 이 카드의 핵심 디자인 규칙 — 색이 바뀌면 카드 전체 톤이 자동으로 바뀐다.

### 5.3 색상 팔레트

8색 프리셋이 `PreferenceChartCard.tsx`의 `PREFERENCE_COLOR_PRESETS`와 `journey/combine/page.tsx`의 `COLOR_PRESETS`에 **동일한 배열이 두 번 따로 선언**돼 있음:

```
#FF6B6B(코랄) #FF8C42(오렌지) #FFD93D(옐로우) #6BCB77(그린)
#4D96FF(블루, 기본값) #9B59B6(퍼플) #FF69B4(핑크) #AFAFAF(그레이)
```

### 5.4 1인용 캔버스 디자인 값 — `generateJourneyCanvas` (`result/page.tsx`)

| 상수               | 값        | 의미                                                     |
| ------------------ | --------- | -------------------------------------------------------- |
| `SCALE`            | 5         | 논리 좌표 대비 실제 캔버스 배율(5x, 고해상도 다운로드용) |
| `CANVAS_PADDING`   | 60px      | 캔버스 여백                                              |
| `CIRCLE_RADIUS`    | 45px      | 프로필 원 반지름(지름 90px)                              |
| `NAME_OFFSET`      | 25px      | 원 하단 ~ 이름 텍스트 시작 거리                          |
| `ITEM_SPACING`     | 120px     | 노드 간 가로 간격                                        |
| `NAME_LINE_HEIGHT` | 18px      | 이름 줄바꿈 시 줄 간격                                   |
| `NAME_MAX_WIDTH`   | 110px     | 이름 줄바꿈 폭(ITEM_SPACING보다 살짝 좁게)               |
| `TURN_MARGIN`      | 40px      | 스네이크 U턴 곡선이 옆으로 부푸는 정도                   |
| `DEST_EXTRA_GAP`   | 80px      | 도착지 직전 여분 간격                                    |
| `BG_COLOR`         | `#FFFFFF` | 배경                                                     |
| `TEXT_COLOR`       | `#1B1D1F` | 제목, 도착지 이름                                        |
| `SUB_TEXT_COLOR`   | `#6B7280` | 일반 아이템 이름(연한 회색)                              |
| `LINE_COLOR`       | `#AFAFAF` | 연결선·화살표 — **강조색과 무관하게 항상 고정 회색**     |

**폰트 적용:**

- 제목(옵션, `showTitle`일 때만): `600 28px Pretendard Variable`, `TEXT_COLOR`, 중앙 정렬.
- 일반 아이템 이름: `400 16px DoolgiMayoGothic`, `SUB_TEXT_COLOR`.
- 도착지 이름: `500 18px DoolgiMayoGothic`, `TEXT_COLOR` — 일반 아이템보다 **더 크고 진한 색**으로 "여기가 최종 목적지"임을 타이포로 강조.
- 화살표(`>>`/`<<`): `bold 24px Pretendard Variable`, `LINE_COLOR`.

**그리기 순서**(z-order): 배경 → (옵션)제목 → 연결선/베지어 곡선/화살표 → 원+이름(각 노드) → (옵션)로고. 선이 원보다 먼저 그려지므로, 선의 끝점을 원 중심에서 `CIRCLE_RADIUS + 5px`만큼 짧게 잘라 원 안으로 파고들지 않게 한다(도착지 직전 화살표 자리는 `+40px`로 더 짧게 잘라 화살표 텍스트가 들어갈 공간을 비움).

**도착지 강조**: 원 테두리에 반지름 `CIRCLE_RADIUS + 3px`짜리 파란 링(`#3377FF`, `lineWidth 3`) 오버레이. 이 파일 전체에서 **유일하게 브랜드 블루 고정색이 쓰이는 지점**(나머지는 회색 아니면 사용자가 고른 강조색).

**원형 이미지 크롭**(`drawCircleImage`): `ctx.arc`로 원 클리핑 패스를 만들고, 원본 이미지에서 `min(width, height)` 기준 정중앙 정사각형만 잘라(`sourceX/Y` 계산) 지름 크기로 그려 넣음 — CSS의 `object-fit: cover; border-radius: 50%`를 캔버스로 수동 구현한 것.

**빈 원**(이미지 없을 때, `drawEmptyCircle`): 채우기 `#F3F4F6` + 테두리 `#E5E7EB`(`lineWidth 2`) — 아주 옅은 회색 placeholder.

### 5.5 다인용 캔버스 디자인 값 — `CombineDownloadView` (`journey/combine/page.tsx`)

| 상수                  | 값                                  | 1인용과 비교                                               |
| --------------------- | ----------------------------------- | ---------------------------------------------------------- |
| `TARGET_SCALE`        | 3 (상한 로직으로 더 줄어들 수 있음) | 1인용(5x)보다 낮음 — 인원이 늘면 캔버스가 쉽게 커지기 때문 |
| `ROW_HEIGHT`          | 160px 고정                          | 1인용은 이름 줄 수 기반 동적 계산인 반면 다인용은 고정값   |
| `CIRCLE_RADIUS`       | 45px                                | 동일                                                       |
| `NAME_OFFSET`         | 25px                                | 동일                                                       |
| `PROFILE_X`           | 120px                               | 사용자 아바타의 고정 x좌표                                 |
| `ITEMS_START_X`       | 280px                               | 아이템 시작 x좌표(아바타와 160px 간격)                     |
| `USER_NAME_MAX_WIDTH` | 130px                               | 사용자 이름 줄바꿈 폭 — 셋 중 가장 넓음                    |
| `ITEM_NAME_MAX_WIDTH` | 96px                                | 아이템 이름 줄바꿈 폭 — 가장 좁음                          |
| `DEST_NAME_MAX_WIDTH` | 110px                               | 도착지 이름 줄바꿈 폭 — 중간                               |

**색상/선의 결정적 차이**: 1인용은 선·화살표가 항상 `LINE_COLOR(#AFAFAF)` 고정인데, **다인용은 사용자가 폼에서 고른 `highlightColor`를 선·화살표 색으로 그대로 사용**한다. 즉 다인용 결과 이미지는 사용자가 고른 프리셋 색이 타이틀 강조뿐 아니라 다이어그램 연결선 전체의 톤을 바꾼다.

**폰트**: `DoolgiMayoGothic`을 전혀 쓰지 않고 전부 `Pretendard Variable`만 사용(굵기로만 위계 구분):

- 사용자명: `500 20px`, `TEXT_COLOR`, 최대 2줄
- 아이템명: `400 16px`, `SUB_TEXT_COLOR`, 최대 2줄
- 도착지명: `500 18px`, `TEXT_COLOR`, 최대 2줄
- 제목: 기본 `600 32px`, 강조 구간만 `700 32px` + `highlightColor`

**제목 강조 렌더링 트릭**: `ctx.textAlign="center"`로는 부분별로 다른 색/굵기를 이어 그릴 수 없어서, 전체 문자열 폭을 `ctx.measureText(titleText).width`로 먼저 재고 시작 x좌표(`logicalWidth/2 - fullWidth/2`)를 계산한 뒤 `textAlign="left"`로 전환해 조각(일반 텍스트 / 강조 텍스트)을 순서대로 이어 그리며 매번 `currentX`를 그 조각의 실측 폭만큼 전진시킨다 — 즉 **수동 텍스트 조판(kerning-aware concatenation)**.

**`drawWrappedText`**(다인용 전용 텍스트 헬퍼, 1인용의 `wrapText`와 별개 구현): `textBaseline="top"`으로 그려(1인용의 `wrapText`는 baseline 지정 없이 기본값 `alphabetic` 사용 — 미묘하게 텍스트의 수직 기준점이 다름), `maxLines`를 넘는 줄은 마지막 줄 끝을 한 글자씩 줄여가며 `"..."`이 들어갈 폭을 확보해 말줄임 처리한다. 1인용의 `wrapText`는 이런 말줄임이 없고 넘치는 줄 수만큼 그냥 다 그린다.

### 5.6 두 렌더러의 디자인 차이 요약

| 항목             | 1인용 (`generateJourneyCanvas`)                       | 다인용 (`CombineDownloadView`)                                              |
| ---------------- | ----------------------------------------------------- | --------------------------------------------------------------------------- |
| 카드 프레임      | `PreferenceChartCard`로 감싸 하단 로고·틴트 배경 공유 | 감싸지 않음, 흰 배경 위 캔버스 단독(풀블리드), 로고는 캔버스 안에 직접 그림 |
| 배치 알고리즘    | 동적 열 계산 + 스네이크 + 베지어 U턴                  | 사용자당 1행 고정, 가로로만 나열                                            |
| 선/화살표 색     | 고정 회색 `#AFAFAF`                                   | 사용자가 고른 `highlightColor`                                              |
| 이름 폰트        | `DoolgiMayoGothic`(손글씨)                            | `Pretendard Variable`(고딕)                                                 |
| 제목 표시 위치   | 카드 헤더(`YeogiOttaeJalnan`, 캔버스엔 제목 없음)     | 캔버스 안에 직접(`Pretendard`, 부분 강조색)                                 |
| 해상도 배율      | 고정 5x                                               | 3x 기본, 캔버스 크기 상한 넘으면 자동 축소                                  |
| 텍스트 말줄임    | 없음                                                  | 2줄 초과 시 `...`                                                           |
| 도착지 강조 방식 | 파란 테두리 링(`#3377FF`) 오버레이                    | 별도 테두리 없이 폰트 크기(18px vs 아이템 16px)로만 구분                    |
| 다운로드 방식    | 카드 DOM 전체를 이미지 캡처                           | 캔버스를 직접 `toBlob`                                                      |

**이관 시 판단 포인트**: 이 표의 차이들이 "의도한 디자인 분화"인지 "구현 편의상 생긴 우연한 불일치"인지 구분이 필요하다. 예를 들어 이름 폰트가 1인용/다인용에서 다른 것, 도착지 강조 방식이 다른 것은 특별히 의도가 적혀있지 않아 통일해도 무방해 보이지만, "선 색이 고정 회색 vs 사용자 강조색을 따름"은 다인용 쪽이 제목 강조색과 다이어그램을 시각적으로 묶어주는 의도된 선택일 가능성이 높다.

---

## 6. 공통 유틸리티 중복 (이관 시 정리 포인트)

`result/page.tsx`와 `journey/combine/page.tsx` 양쪽에 **거의 동일한 캔버스 헬퍼 함수들이 각자 따로 정의**돼 있다:

- `resolveImageSrc` — 완전히 동일한 로직 2벌.
- `drawCircleImage`, `drawEmptyCircle`, `drawLine` — 완전히 동일한 로직 2벌.
- 텍스트 줄바꿈은 `wrapText`(1인용, 줄 수 제한 없음) vs `drawWrappedText`(다인용, `maxLines` + 말줄임 지원)로 이름과 시그니처가 다름.

새 구조로 옮길 때는 이 헬퍼들을 `src/lib/journey-canvas.ts` 같은 공용 모듈로 뽑아서, "노드(원+이름) 하나를 그리는 함수"와 "노드 배치 알고리즘(스네이크 vs 행 기반)"을 분리하는 게 좋다. 두 렌더러의 실질적 차이는 배치 알고리즘뿐이고, 원/선/텍스트를 그리는 저수준 함수는 완전히 같아도 된다.

## 7. API 계약

### `POST /api/share/create` (journey 분기)

```json
{
  "responseType": "journey",
  "responses": {
    "items": [{ "name": "string", "imageUrl": "data:image/... 또는 CDN URL" }],
    "destination": { "name": "string", "imageUrl": "..." } // or null
  }
}
```

- `data:image/`로 시작하는 `imageUrl`만 서버에서 R2(`journey-responses` 폴더)에 업로드 후 CDN URL로 치환해 저장(`insertWithUniqueId`로 `shared_responses` 테이블, 충돌 시 최대 3회 재시도).
- 응답: `{ success, shareId, url }`.

### `GET /api/share/{id}`

- `shared_responses` 테이블에서 조회, `expires_at` 지난 건 410 반환(안내 문구상 "공유 링크는 14일 후 자동으로 만료됩니다").
- 구버전 호환: `responses`가 `{ items, color }`로 래핑돼 있으면 언래핑. journey 응답은 애초에 `{ items, destination }` 형태라 이 언래핑 대상이 아님(`color` 키가 없으므로).
- 응답 헤더에 `s-maxage=86400, stale-while-revalidate=604800` 캐싱 설정.

---

## 8. 이관 시 체크리스트

- [ ] 1인용 폼의 이미지 압축(400px 정사각형 webp 0.7) 규칙 유지 여부 결정.
- [ ] 이름 15자 제한 ↔ 캔버스 이름 줄바꿈 폭(110px)의 연동 관계를 새 디자인 시스템 폰트에 맞춰 재계산.
- [ ] 다인용 URL 검증이 `pathname` 첫 세그먼트가 `result`인지만 보는 방식이라, 새 URL 구조(REDESIGN.md의 문서 스키마 기반 라우팅)로 바뀌면 이 검증 로직도 같이 바뀌어야 함.
- [ ] 1인용은 DOM 캡처, 다인용은 캔버스 blob 직다운로드로 **다운로드 구현 방식 자체가 다름** — 새 구조에서는 하나로 통일할지 결정 필요.
- [ ] 다인용의 캔버스 크기 상한(`MAX_CANVAS_EDGE`/`MAX_CANVAS_AREA`) 로직은 인원이 늘어날수록 필요해지는 안전장치이므로, 리뉴얼 후에도 인원 제한이 없다면 반드시 유지.
- [ ] `journey/combine/download`의 sessionStorage 백워드 호환 코드는 신규 구현에 가져가지 않아도 됨(레거시 전용).
