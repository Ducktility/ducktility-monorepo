# 대개편 설계 문서 — 취향표 템플릿 플랫폼

> 2026-07-09 논의 기준 초안. "K-POP 취향표 생성기" → "누구나 취향표 양식을 만들고, 누구나 응답하는 플랫폼"으로의 전환.

## 1. 배경과 제품 결정

현재 팬덤의 취향표 문화는 이렇게 돌아간다:

- 개인 창작자가 PSD/PNG로 양식을 만들어 트위터에 배포하고, 사람들은 포토샵이나 이미지 앱으로 직접 칸을 채운다. "다른 멤버 버전 만들어 주세요" 요청이 오면 창작자가 이름 뺀 빈 버전을 다시 배포한다.
- 일부는 IFboard 같은 외부 사이트(카테고리 갤러리 + 보드 참여 + 광고 수익화)를 쓴다.
- 아이돌뿐 아니라 배우, 중드, 유튜버, 밴드, 만화/애니 캐릭터, CP표까지 대상이 다양하다.
- 다인용 표(행=응답자, 열=문항)가 트위터에서 수만 뷰 단위로 퍼진다. 표가 퍼질 때 제작자 워터마크(핸들)가 같이 퍼지는 것이 제작자의 유인이다.

이에 따른 결정:

| 결정 | 이유 |
|---|---|
| `[ticker]` 그룹별 진입점, 팀 등록 어드민 승인 시스템 **제거** | 서비스가 아이돌 사진을 직접 제공하는 구조는 수익화 시 저작권·초상권 리스크. 유지 비용도 큼 |
| 템플릿을 **유저 창작물**로 전환, 서비스는 official 템플릿 2종(일반 취향표, journey)만 기본 제공 | PSD 배포 문화를 웹으로 흡수. 링크는 포토샵 없이 누구나 열 수 있음 |
| 이미지는 **응답자/제작자가 업로드(UGC)** | 플랫폼은 호스팅만, 통지-삭제로 대응. 수익화와 양립 가능 |
| 템플릿 제작은 **소셜 로그인(카카오/구글) 필수**, 응답은 로그인 불필요 | 창작물 소유·관리 필요, 응답은 마찰 최소화 |
| 템플릿 공개 범위: **public / unlisted(링크 공개) / private** | |
| 다인용: 총대(로그인)가 세션 생성 → 링크 공유 → 응답자는 링크에서 제출만 → 총대가 취합·수정·다운로드 | |
| PC/모바일 반응형 | |
| **다국어 지원: 한국어/영어/일본어** | 예시에서 이미 일본어 CP표·일본 팬덤 수요 확인. 글로벌 K-pop 팬덤(영어), 일본 팬덤 모두 링크로 유입될 수 있어야 함 |
| 개인 결과의 **공유 URL은 로그인 필요**, 비로그인은 이미지 저장만 | 결과가 계정에 귀속 → 프로필 취향표와 자연스럽게 연결, 로그인 유인. 단 로그인 왕복 중 작성한 응답이 유실되면 절대 안 됨 |

### 경쟁 서비스 관찰 (IFboard 보드 만들기 플로우)

- 보드 = **배경 이미지 + 아이템 자유 배치**가 전부. 배경이 곧 템플릿이라 구조(문항, 타이포, 테마)가 없고, 결과물이 전부 비슷하게 조잡함. 다운로드 이미지가 "툴 스크린샷"처럼 보임 → 우리의 차별점은 **PSD 양식 수준의 결과물 품질**(타이포그래피, 테마, 제작자 크레딧).
- 배경/아이템이 전부 공용 라이브러리로 강제 공유(RESOURCE SHARING) → 라이브러리가 잡탕이 되고 권리 문제도 모호. 우리는 제작자 소유 리소스(템플릿 내 options)와 전역 카탈로그(카테고리·검색)를 분리.
- 취향표·티어표·밸런스게임·첫인상표가 한 갤러리에 뒤섞여 탐색이 어려움 → 카테고리 taxonomy + MVP는 문항 블럭 중심의 구조화된 TemplateDocument. (배치는 자유지만 문항·순서·라벨이 구조로 남는 점이 IFboard와 다름)
- 참고할 것: 공개 범위 3단계(공개/비공개/일부 공개 — 우리 설계와 동일), 유튜브 링크 일괄 추가 UX(에디터에서 options 대량 등록에 유용), 텍스트→이미지 아이템.

### 성장 루프

다운로드 이미지에 제작자 크레딧 + 서비스 URL → 트위터에 퍼짐 → 결과/공유 페이지의 "이 양식으로 나도 만들기" 버튼 → 신규 사용자. 갤러리 카드에는 참여 수/공유 수를 노출(IFboard 방식의 social proof).

## 2. 핵심 아키텍처: 템플릿 = JSON 문서

에디터가 아니라 **문서 스키마가 심장**이다. 에디터 조작감은 Figma처럼 만들 수 있지만, 저장 모델은 자유 배치 파일이 아니라 구조화된 `TemplateDocument`다. 렌더러 하나가 같은 문서를 세 곳에서 그린다:
① 제작자 에디터 미리보기 ② 응답자 입력 화면 ③ 최종 다운로드 이미지.

official 템플릿(일반 취향표, journey)도 이 문서로 표현되는 그냥 템플릿이다. 하드코딩 페이지는 전부 걷어낸다.

### 2.1 문서 스키마 (Zod로 정의, DB에는 JSONB)

```ts
type TemplateDocument = {
  version: 1;
  canvas: {
    width: number;                       // 기준 px (논리 크기) — 렌더는 기기에 맞춰 비율 스케일, 다운로드는 2x
    height: number | "auto";             // "auto" = 내용만큼 (기본) | 숫자 = 고정 프레임 (PSD처럼 판 크기 지정)
    // 에디터에는 프리셋 제공: 1:1(트위터 정방형) · 4:5 · 5:4 · 9:16(스토리) · 16:9 · 자유 W×H 입력(100–2000px) · 자동
    // 캔버스는 Figma 프레임처럼 콘텐츠를 클리핑 — 판을 줄여 밖으로 나간 블록은 잘려 보이고, 레이어 패널로 복구
    background: Background;              // 색 | 그라데이션 | 이미지 — 색은 프리셋이 아닌 자유값 (에디터에 Figma식 컬러 피커)
  };
  theme: {
    fontFamily: string;                        // 기본 폰트 (글리프 커버리지 확인된 폰트만)
    typography: {                              // 역할별 텍스트 스타일 — 제목·문항·선택지를 따로 설정
      title:    TextStyle & { align: "left" | "center" | "right" };  // 취향표 제목 (+ 정렬)
      question: TextStyle & { chip: ChipStyle | null };  // 문항 이름 — chip=null이면 "그냥 글자만"
      answer:   TextStyle;                     // 선택지 라벨 (선택한 항목 이름 — 인물명·곡명)
    };
    palette: { frame: string };
    multi?: {                                  // ★ 다인용 캔버스 스타일 (2026-07-10): 다인용은 자동 생성이 아니라
                                               //   Figma 페이지처럼 전환하는 "두 번째 캔버스" — 배경·취합 제목·문항 이름 헤더·행 머리를
                                               //   직접 커스텀. 응답자 행은 반복 요소(한 행 스타일 = 전체 행 적용).
                                               //   ★없으면(안 만지면) 1인용 테마 상속 + 기본 다인용 스타일 적용
      avatar: { size: number; radius: number;  //   응답자 프로필 사진 크기 · 라운드(999 = 원형)
                border?: { width: number; color: string } };  // 테두리 여부/두께/색
      name: Partial<TextStyle>;                //   응답자 이름 — 문항과 동일한 타이포 설정 체계
      gap: { item: number; row: number };      //   항목 간 간격 · 행(응답자) 간 간격
    };
  };

type TextStyle = {
  fontFamily?: string;                         // 없으면 theme.fontFamily 상속
  size: number;                                // px — canvas.width 기준 논리값
  weight: 400 | 500 | 600 | 700 | 800 | 900;
  color: string;
  stroke?: { width: number; color: string };   // 포토샵 "획" — 글자 바깥 외곽선 (렌더: -webkit-text-stroke + paint-order: stroke fill)
};
type ChipStyle = {                             // 문항 이름을 "글자 뒤 배경"으로 감쌀 때
  background: string;
  radius: number;
  border?: { width: number; color: string };   // 테두리 여부/두께/색
};
  // 총대(또는 1인용 사용자)가 응답 시작 시 채우는 값. "2026 상반기 ___ 취향표"의 빈칸.
  // 템플릿을 특정 인물에 묶지 않게 해서 "다른 멤버 버전" 요청 자체를 없앤다.
  // ★ UX: 에디터에 "변수"라는 말을 노출하지 않는다 — 제작자는 제목을 쓰고 바뀔 단어를 탭해
  //   "빈칸으로 만들기". 이름 뺀 빈 틀을 배포하던 익숙한 행동 그대로. key는 자동 생성,
  //   label(채우는 사람에게 물어볼 질문)은 기본 문구 자동 제공("누구의 취향표인가요?") — 안 만져도 됨.
  // ★ 빈칸 값은 자유 텍스트 또는 카탈로그 그룹 참조 — 그룹으로 채우면 fromBlank 바인딩된
  //   카탈로그 슬롯들의 범위가 함께 정해진다 (sessions.variable_values에 { text, groupId? }로 저장).
  variables: {
    key: string; label: string; placeholder?: string;
    // (빈칸 꾸미기 style은 text 블록의 강조 스팬으로 통합 — 빈칸 = blankKey 있는 스팬. 2026-07-10)
    // ★ 에디터 UX 재정의(2026-07-10): 단어 탭 → 기본 동작은 "강조"(그룹 전용 UGC는 제목이 고정 텍스트라 이게 주 용도),
    //   "빈칸으로 만들기"는 같은 메뉴의 보조 옵션 — 멤버 버전 빈 틀("라이즈 ＿＿ 취향표"), 연대기 대상, 공식 기본 취향표가 사용.
  }[];
  blocks: Block[];
  credit?: { text: string; showServiceUrl: boolean };  // 제작자 워터마크
};

// ★ 자유 배치 모델 (2026-07-10 방향 전환): 모든 블록이 frame을 갖는 1급 캔버스 요소다.
//   "question_grid" 구조 블록은 폐기 — 문항은 Figma 도형처럼 캔버스에 직접 얹는 question 블록이고,
//   그리드는 에디터의 다중 선택 정렬 도구(열·간격)일 뿐 스키마에 존재하지 않는다.
//   자유 배치가 응답·취합을 깨지 않는 근거: 응답 플로우와 다인용 취합은
//   blocks 배열에서 question이 등장하는 순서(= 레이어 순서)만 사용하고 위치는 쓰지 않는다.
type Frame = {
  x: number; y: number;                    // canvas.width 기준 논리 px
  w: number; h: number;
  rotation?: number;                       // deg
};

type Block =
  | {
      kind: "question";                    // ★ 문항 블럭 — 1급 캔버스 요소. blocks 내 등장 순서 = 응답 순서 = 다인용 취합 순서
      id: string;
      frame: Frame;
      label: string;                                          // "셀카", "직캠", ...
      labelStyle?: LabelStyle;             // 없으면 theme.typography 상속 — 에디터는 컴포넌트 속성처럼 노출(토글/text property/variant)
      slot: {
        source: SlotSource;
        ratio: "free" | "1:1" | "2:1" | "1:2" | "16:9" | "9:16" | "3:4" | "4:3";  // free = frame 그대로, 나머지는 리사이즈 시 비율 고정
        style?: {                                             // 없으면 theme 상속
          fill?: string;                                      // 빈 상태 채우기
          radius?: number;                                    // 모서리 라운드 — 1:1에서 최대값이면 원형
          border?: { width: number; color: string };
        };
      };
    }
  | {
      kind: "sequence";                    // journey형 타임라인 — ★ 공식 템플릿 전용, UGC 블록 팔레트에는 없음 (2026-07-10)
      frame: Frame;
      slot: { source: SlotSource };        // 항목 = 이미지 + 이름 (원형 프레임 기본)
      itemsPerRow: number;                 // 한 줄 개수, 스네이크(지그재그) 배치 + 줄 끝 연결 곡선
      minItems?: number;
      maxItems?: number;
      emphasizeLast: boolean;              // 마지막 항목 = "현재" 강조 (링 + ">>")
    }
    // ★ question과 달리 응답이 "가변 길이의 순서 있는 목록" — 문항 고정이 아님.
    //   journey가 최다 사용 기능이므로 sequence는 확장이 아니라 MVP 블록(공식 렌더 전용).
  | { kind: "text";
      frame: Frame;
      content: { text: string;                            // 인라인 스팬 배열 — 이어 붙여 한 문단
                 style?: { bold?: boolean; color?: string; // ★ 강조 스팬 — 에디터에서 단어 탭 → "강조하기"가 기본 동작 (2026-07-10)
                           underline?: { color: string } | null };
                 blankKey?: string }[];                    // ★ 빈칸 = blankKey 연결된 스팬 — 강조와 같은 구조·같은 메뉴의 보조 옵션.
      style: TextStyle }                                   //   블록 기본 타이포. (제목·설명 등 자유 텍스트, 빈칸 치환 지원)
    // ★ 여러 줄 지원 — 에디터 입력은 textarea, 렌더는 줄바꿈 그대로(white-space: pre-wrap).
    //   "제목 아래 설명 문단"이 대표 사용처 ("멤버·장르 상관없이 자유롭게!\n빈 칸이 있어도 괜찮아요")
  | { kind: "image"; frame: Frame; url: string; style: ImageStyle }  // 장식 이미지 — 투명 PNG 업로드/붙여넣기가 스티커 라이브러리를 대체
  | { kind: "spacer"; frame: Frame };                     // 렌더에 그려지지 않는 간격용 블록
  // 이후 확장 블록 (MVP 제외, union에 추가만 하면 됨):
  //
  // ★ "표 형식(column×row)"은 문항 목록의 배치가 아니라 별개 패러다임 — 문항 목록이 아니라
  //   2차원 라벨 격자이고, 셀이 곧 응답이다. 별도 블록 패밀리로 확장:
  // { kind: "table" } — 행 라벨 × 열 라벨 격자, 셀 = 응답 슬롯(SlotSource 재사용).
  //   예: "~~한다면 누구와?"(열=연애/결혼/참/차임…), 첫인상표(첫인상×현인상), 로판 배역표.
  // { kind: "pair_matrix" } — table의 특수형: 양 축 = 같은 인물 목록 (RPS 취향표).
  //   ★ 방향이 있는 비대칭 매트릭스: 축 의미 라벨(행="공", 열="수")이 있어 (A,B)≠(B,A).
  //   각 인물에 축약명(예: "톤", "넨") 지정 → 셀 텍스트는 행+열 축약 자동 조합("톤넨").
  //   대각선은 자동 비활성(♡ 등 플레이스홀더). 응답 = 범례(라벨+색) 선택으로 셀을 칠하는 것,
  //   안 칠한 셀 = 기본값(관심없음). 응답 = { row, col, legendId }[].
  // { kind: "tier_board" } — IFboard식 티어표/2축 자유 배치 보드 (유일하게 자유 배치)

// (기존 Question 타입은 question 블록으로 흡수 — span(1칸/2칸)은 frame이 대체하므로 폐기. 2026-07-10)

// 라벨은 두 층이며 각각 표시/숨김/위치를 제작자가 설정 — 에디터는 Figma 컴포넌트 속성처럼 노출한다:
// boolean 토글(보이기), text property(입력 즉시 캔버스 반영), variant 드롭다운(위치·스타일).
// 텍스트·칩 스타일(폰트/크기/굵기/색/배경)은 theme.typography가 기본값(◇ 테마 변수 바인딩) —
// 문항에서 고치면 detach(문항별 덮어쓰기), 테마에서 고치면 전역 반영.
// chip=null("글자만")이면 배경 없이 투명하게 글자만 그린다.
type LabelStyle = {
  question: { position: "top" | "bottom" | "inside_corner" | "none";    // 문항 이름 ("셀카") — none = 완전 숨김
              align?: "left" | "center" | "right";                      // 가로 정렬 — 위치와 독립된 variant (기본: top/bottom=left, corner=right)
              text?: Partial<TextStyle>; chip?: ChipStyle | null };
  answer:   { position: "below" | "inside_bottom" | "none";             // 선택한 항목 이름 (인물명·곡명·선택지명)
              align?: "left" | "center" | "right";                      // 가로 정렬 (기본 center)
              text?: Partial<TextStyle>;                                // 폰트·크기·굵기·컬러
              chip?: ChipStyle | null };                                // 배경 유무 — 칩(배경색·라운드) | null = 투명 글자만
};

// 응답 슬롯의 "선택지 소스" — 이 추상화가 기존 5개 questionType을 대체하고
// 유튜버/밴드/일본아이돌 등 새 팬덤을 코드 변경 없이 수용한다.
type SlotSource =
  | { kind: "upload" }                                    // 응답자 파일 첨부 (주력)
  | { kind: "youtube" }                                   // URL → 썸네일
  | { kind: "music_track"; provider: "spotify" | "itunes" } // 검색 → 커버 + 곡명
  | { kind: "options"; options: { id: string; label: string; imageUrl: string }[] }
  | { kind: "text" }                                      // 자유 텍스트 — 이미지 없이 글자만 (한 줄 평, 좋아하는 가사·대사)
  | { kind: "catalog"; scope: { category?: string; groupId?: number; fromBlank?: string } };
  // ★ fromBlank = 빈칸(variables) key 바인딩 — scope가 게시 시점이 아니라 "응답 시점"에 해석된다.
  //   총대가 빈칸에 카탈로그 그룹을 채우면 바인딩된 모든 문항의 선택지 범위가 그 그룹이 된다.
  //   문항 단위 scope만으로는 "이 그룹으로 만들기"(공식 템플릿 파라미터화)가 성립하지 않는 문제의 해법.
  //   빈칸을 자유 텍스트로 채우면(카탈로그 미등록 주제) 바인딩된 슬롯은 upload 폴백으로 동작.
  //   에디터 UX: 범위 선택지에 "빈칸의 그룹 (응답 때 정해져요)" 추가 + "모든 인물 문항에 적용" 편의 버튼.
  //   ★ 바인딩은 catalog 소스 문항에만 존재하는 속성 — youtube/music/upload/options 문항은
  //     그룹 파라미터와 무관하게 그대로 동작한다. 혼합 소스 템플릿(어떤 문항은 직캠, 어떤 문항은
  //     곡, 어떤 문항은 인물)이 기본 전제이고, 빈칸은 제목 치환 + catalog 문항 범위만 책임진다.
  // 이후 확장 소스 후보 (MVP 제외):
  // { kind: "scale"; left: string; right: string }  — 양끝 라벨 슬라이더 (공수취향표의 공↔수 게이지)
  // → TXT 공수취향표 = rows 레이아웃 + 문항=멤버 + scale/text 슬롯으로 표현 가능 (text는 MVP 승격됨)
  // catalog scope 예:
  //   { groupId: 123 }            → 특정 그룹 멤버 (기존 team_members)
  //   { category: "idol" }        → 아이돌 전체 (기존 all_idols)
  //   { category: "youtuber" }    → 유튜버끼리
  //   {}                          → 카탈로그 전체 검색
  // catalog 슬롯은 항상 "직접 업로드 + 이름 입력" 폴백을 허용 — 카탈로그에 없는 대상도 등록 없이 응답 가능.
  // ★ MVP 범위(2026-07-10): 카탈로그 = 기존 teams/members 이관분(운영자 관리 전용, UGC 등록 없음).
  //   용도는 공식 기본 취향표(9문항)의 멤버 선택. 즉석등록·승인제 등 UGC 카탈로그는 확장 단계로 이연.
  // ★ catalog 소스와 fromBlank는 UGC 에디터에 노출하지 않는다 — 공식 기본 취향표의 내부 구현이다.
  //   제작자에게 "카탈로그/범위" 개념이 보이지 않는다. UGC의 멤버 문항은 upload(응답자 짤 첨부)
  //   또는 options(제작자가 멤버 사진+이름 구성)로 만든다.
```

### 2.2 응답 데이터

```ts
type Answer =
  // sequence 블록의 응답: 순서 있는 가변 길이 목록 (문항 단위가 아니라 블록 단위)
  | { blockId: string; kind: "sequence"; items: { imageUrl?: string; entityId?: number; label: string }[] }
  | { questionId: string; kind: "empty" }   // ★ "텅" — 고르기 싫음을 명시적으로 비워 두는 응답 (현행 '선택 안 함' 텅 문화 계승).
                                            //   선택형 UI(catalog·options)에서 첫 선택지로 노출. 렌더 = 점선 셀 + "텅" 표기.
                                            //   미응답(answers에 해당 문항이 아예 없음 = 아직 안 채움)과 구분된다.
  | { questionId: string; kind: "upload"; imageUrl: string }
  | { questionId: string; kind: "youtube"; videoId: string; thumbnailUrl: string }
  | { questionId: string; kind: "music_track"; title: string; artist: string; coverUrl: string }
  | { questionId: string; kind: "options"; optionId: string; customLabel?: string }
  | { questionId: string; kind: "text"; text: string }
  // ★ customLabel: 표시 이름 꾸미기 — sequence의 items[].label은 원래 자유 텍스트라 이미 가능, catalog/options도 동일하게
  | { questionId: string; kind: "catalog"; entityId: number;
      customImageUrl?: string;    // ★ 인물(정체성)과 이미지(표현)를 분리 — 기본은 카탈로그 사진, 응답자가 자기 짤로 교체 가능
      customLabel?: string };     // ★ 표시 이름도 분리 — 기본은 카탈로그 이름, 응답 시 가볍게 수정 ("εз 소희 εз", "우리 또히" 같은 이름 꾸미기 문화). 집계·검색은 entityId 기준 유지

type ResponsePayload = {
  nickname: string;        // 다인용 행 머리에 표시
  avatarUrl?: string;      // ★ 프로필 사진 — 응답자·총대 모두 응답 시 직접 업로드/선택 (행 머리에 표시)
  answers: Answer[];
};
```

### 2.3 1인용/다인용 = 같은 문서의 두 렌더링

- **1인용**: 캔버스를 **그려진 그대로** 렌더 — 각 블록을 frame(x/y/w/h/rotation) 위치에 그린다. 자유 배치라서 별도의 그리드 규칙이 없다.
- **다인용**: **두 번째 캔버스**를 렌더 — 문항을 열로, 응답자를 행으로 하는 매트릭스 (행 머리 = 아바타 + 닉네임 — 프로필 사진은 총대·응답자 각자 직접 설정). **열 순서 = 문항의 레이어 순서**(blocks 배열 순서)이며, 1인용 캔버스에서의 위치와 무관하다. 이 순서/위치 분리가 자유 배치를 성립시키는 핵심 규칙.

다인용 매트릭스에서 문항 크기/비율이 섞일 때의 규칙:

- **행 높이는 통일, 열 폭 = 행 높이 × 문항 ratio.** 직캠(16:9)·배너(2:1) 열은 넓게, 세로(3:4·9:16) 열은 좁게 그려진다 — 실제 다인용 표들(도훈표의 넓은 직캠 열)과 같은 방식. ratio가 `free`인 문항은 1인용 frame의 가로세로비를 사용.
- 1인용 캔버스의 frame(위치·크기)은 다인용에서 무시되고 ratio·순서만 사용.
- **문항 라벨은 열 헤더 칩으로 승격** (1인용의 position 설정과 무관). `none`이면 헤더 생략. 헤더 타이포·행 머리·배경·취합 제목은 `theme.multi`(다인용 캔버스)에서 커스텀.
- **응답 라벨**(인물명·곡명)은 설정대로 셀 아래/안쪽/숨김.

`sequence`(journey) 블록의 두 렌더링 — 현행 결과물 그대로 계승:

- **1인용**: 스네이크(지그재그) 배치. 항목 = 원형 사진 + 아래 이름, 항목 사이 가는 실선, **줄 끝은 바깥쪽 곡선**으로 다음 줄과 연결. 마지막 항목 앞 `»` + 브랜드 컬러 링 + 이름 볼드("현재" 강조). 상단 제목, 우하단 서비스 워터마크. ("최애 도시 연대기" 렌더)
- **다인용**: 행 = 응답자(아바타 + 닉네임), 각자의 목록을 왼→오 화살표 체인으로. **행마다 길이가 달라도 되고**, 마지막 항목은 우측 끝에 정렬해 긴 포인트 컬러 화살표로 수렴 — 모두 같은 대상(변수)으로 끝나는 "우리는 어디를 건너 하나가 되었는가" 렌더.

기존 journey의 form(개인 응답) / combine(취합) 구조를 그대로 일반화한 것.

### 반응형 (모바일 우선 + PC 대응)

현재 앱은 `max-w-md` 고정 컬럼(모바일 프레임)인데, 개편에서는 화면별로 PC 레이아웃을 갖는다:

- **갤러리**: 모바일 2열 → PC 3~4열 그리드 + 사이드 카테고리.
- **에디터**: **웹(PC) 에디터를 먼저 완성하고 모바일 에디터는 후속 단계** (2026-07-10 — 세밀한 자유 배치 조작은 데스크톱이 먼저다). PC는 Figma식 3영역(좌측 Layers/블록 추가 | 중앙 캔버스 | 우측 Properties). 캔버스는 selection box, resize handle, snap guide, zoom, 클리핑, 표준 단축키(⌘Z/⌘⇧Z 되돌리기·다시 실행, ⌘C/⌘X/⌘V, ⌘D, ⌘S)를 제공하고, 문항 블럭을 포함한 **모든 블록이 완전 자유 배치**다. 모바일 에디터(후속)는 축소판이 아니라 패널 배치가 다른 버전: 캔버스 중심 + 하단 Add/Layers/Properties 탭/바텀시트 + stepper/nudge/정렬 버튼. 게시 플로우는 MVP부터 웹·모바일 공통.
- **응답/결과**: 단일 컬럼 유지(콘텐츠 폭이 좁은 게 자연스러움), PC에서는 중앙 정렬 + 여백.

### 다국어 (ko / en / ja)

- **UI 크롬만 번역, UGC는 번역하지 않는다.** 템플릿 문항·라벨은 제작자 언어 그대로 — 팬덤은 원래 언어 섞어 쓰는 문화(일본 팬이 한국어 양식 사용 등). 번역 대상은 내비게이션, 버튼, 안내문, 에러, 이메일.
- 구현: `next-intl` + App Router locale 라우팅(`/en/...`, `/ja/...`), 기본 ko. **응답자 플로우가 최우선 번역 대상** — 링크를 받는 쪽이 외국 팬일 수 있음.
- 카테고리는 DB에 slug(`idol`)로 저장하고 표시명은 UI에서 번역. 카탈로그 인물의 다국어 표기는 이미 설계된 `aliases`(한/영/일)가 담당 — 검색과 표시 양쪽에 사용.
- 폰트: 렌더러가 한글+라틴+가나/한자를 모두 커버해야 함(예: Pretendard JP, Noto Sans KR/JP 조합). 테마의 fontFamily 선택지는 글리프 커버리지 확인된 폰트로 제한.
- **폰트 선택지 구조 (2단계)**: ① 기본 제공 — 자체 호스팅 woff2(글리프 커버리지 검증본, 다운로드 렌더 보장) ② Google Fonts — Developer API 목록에서 `korean`/`japanese` subset으로 필터해 노출, 선택된 폰트는 self-host로 캐시(외부 요청 없이 렌더). 렌더/다운로드 직전 `document.fonts.load()`로 로드 완료를 보장해 이미지에서 폰트가 빠지는 사고 방지. 모바일 포함 전 플랫폼 동작.
- **기본 제공 폰트 선정 기준 (한국 무료 폰트)**: ① 임베딩(웹사이트·서버 내 폰트 탑재) 허용 ② 상업적 사용 허용(수익화 대비) ③ 결과물 이미지가 인쇄/광고/영상 사용 범위에 해당 — 잘난체·어그로체·에스코어드림 등 기업 배포 무료 폰트 대부분과 OFL 폰트(프리텐다드·Noto·주아체 등)가 충족한다. **조건 이행 3가지**: 서비스 내 "글꼴 라이선스" 고지 페이지(폰트별 전문/출처 — 잘난체류는 임베딩이 "라이선스 전문 포함" 조건부), 폰트 파일 다운로드 제공 금지(웹폰트 서빙만 — 재배포·판매 금지 조항), BI/CI(우리 로고)에는 미사용. woff2 변환·한글 서브셋은 "조형성을 해치지 않는 변형"이라 대체로 허용되나 폰트별 FAQ 확인, OFL은 Reserved Font Name 규칙 준수.
- **로컬(내 컴퓨터) 폰트는 지원하지 않는다**: `queryLocalFonts()`(Local Font Access API)는 Chromium 데스크톱 전용 — 모바일·Safari·Firefox 불가. 결정적으로 취향표는 **남의 기기에서 다시 렌더**되는 문서(응답자 입력 화면, 뷰어, 다운로드)라 그 기기에 없는 폰트는 깨지고, 폰트 파일을 뷰어에게 재배포하는 것은 라이선스 위반. Figma Desktop이 되는 건 네이티브 앱이라서다. 로컬 폰트를 쓰고 싶은 제작자는 **PSD 배경 이식 경로**로 해결(텍스트를 배경 이미지에 구워오면 어떤 폰트든 가능) — 이미 제작자 온보딩 기본 경로.
- 시점: 1단계 스키마에는 slug/aliases 원칙만 반영하고, 라우팅·번역 파일은 2단계(렌더러+응답 플로우)부터 — 나중에 끼우면 전 페이지를 다시 만지게 되므로 새 페이지는 처음부터 번역 키로 작성.

### 프로필 취향표 (가입 유인 + 리텐션)

로그인한 유저는 자기 취향표를 계정에 저장하고 **계속 갱신**할 수 있다. 프로필 페이지(공개 URL)에 현재 취향표를 고정 노출.

- "내 취향표" = 유저 소유의 응답 1건. 언제든 다시 열어 수정 → 프로필에는 항상 최신본.
- 갱신 시 이전 버전을 스냅샷으로 아카이브 — 팬덤은 원래 "2026 상반기", "2017.10.7. 기준"처럼 시점을 박아 주기적으로 갱신하는 문화라, **반기마다 돌아올 이유**가 자연스럽게 생긴다.
- 응답자에게도 로그인할 이유를 만들어 주는 장치 (응답 자체는 비로그인 유지, 저장·프로필화가 로그인 혜택).
- DB: `user_charts (user_id, template_id, variable_values, answers, updated_at, pinned)` + `user_chart_snapshots`. 프로필 페이지는 `pinned` 차트를 렌더러로 그대로 그림.
- **개인 결과 공유 URL**: 로그인 유저의 결과는 `user_charts`로 저장되고 그 ID가 공유 페이지 URL이 된다. 비로그인은 이미지 저장만 가능하고, 공유 시도 시 로그인 유도. **응답 초안은 localStorage에 보관했다가 OAuth 왕복이 끝나면 서버로 승격** — 로그인했더니 작성한 결과가 날아가는 경험은 금지.

### 카탈로그 상세 페이지 ([ticker]의 후계) — 확장 단계

> **2026-07-10 이연.** UGC 카탈로그 개방과 함께 확장 단계에서. MVP에서 기존 그룹의 진입점은 공식 기본 취향표의 그룹 선택이 담당한다.

검색·갤러리에서 그룹/인물을 누르면 카탈로그 상세 페이지로 이동한다 (예: `/c/riize`).

- **그룹 페이지**: 대표 이미지 · 표기(aliases) · 멤버 목록 + **공식 기본 취향표 시작**(그룹 자동 입력 — 공식 노출은 이것 하나뿐) + **이 그룹 관련 템플릿 목록**(#태그 매치 OR 제목·설명의 그룹/멤버명 매치) — "이 그룹 scope를 쓰는 템플릿"이 아니라 "라이즈 팬들이 만든 라이즈 템플릿" (2026-07-10).
- **인물 페이지**: 같은 구조 (소속 그룹 링크 + "이 인물로 시작").
- **응답 중 인물 검색에서는 페이지로 이동하지 않는다** — 탭 즉시 선택, 그룹을 탭하면 멤버 선택 드릴다운.
- 기존 `[ticker]` 하드코딩 페이지가 하던 진입점·SEO 역할을 UGC 카탈로그가 대체한다 — 코드 변경 없이 새 팬덤 페이지가 생긴다.
- **"이 그룹으로 만들기"는 공식 템플릿(아래)을 인스턴스화한다** — 새 그룹이 등록되는 순간 그 페이지에 쓸 만한 템플릿이 이미 깔려 있다 (콜드 스타트 해소).
- 하단에 표기 추가 제안(승인제) · 신고 진입점.

### 공식 템플릿 (그룹 파라미터화)

갤러리는 2층 — **공식 템플릿(소수) + 커뮤니티 템플릿(UGC)**. UGC는 대부분 그룹 전용으로 만들어지고 주제 그룹 태그로 그 팬덤에 귀속된다(라이즈 팬은 라이즈 걸 — 2026-07-10 방향 확정). **공식 = 현행 2종 이식**: ① 기본 취향표(9문항) — 유일한 그룹 파라미터 템플릿, 그룹 진입점에 노출 ② 덕질 여정 연대기 — 대상이 인물 빈칸이라 그룹 페이지에 걸지 않고 갤러리 공식으로. 그 외 공식은 만들지 않는다.

- 공식 템플릿은 ticker별로 만들지 않는다. **그룹-무관 문서 몇 개**(기본 취향표 = 구 [ticker]별 취향표의 후계 · 덕질 여정 연대기 단/다인용 · 최애 고르기 등)를 빈칸 + `catalog` scope로 파라미터화 → 어떤 카탈로그 그룹/인물이든 끼워서 쓴다.
- 비아이돌·미등록 팬덤은 공식 템플릿을 변형해 쓰는 게 아니라 **그냥 자기 해시태그로 자기 템플릿을 만든다** (2026-07-10). upload 폴백은 응답 단계의 규칙일 뿐, 제작 진입 경로가 아니다.
- `templates.is_official = true`, owner null. 그룹별 수동 시딩(N그룹 × M템플릿)은 유지보수 폭탄 — 금지.

## 3. DB 스키마

기존 `teams`/`members` → 카테고리를 가진 **카탈로그**로 일반화. 기존 `templates`/`template_questions`/`shared_responses`는 새 구조로 대체.

```sql
-- 인물/작품 카탈로그 (기존 teams/members 일반화)
create table catalog_groups (
  id bigserial primary key,
  name text not null,
  category text not null,          -- 'idol' | 'actor' | 'youtuber' | 'band' | 'anime' | ...
  image_url text,
  aliases text[] default '{}',     -- 한/영/일 표기, 활동명. 검색 품질의 핵심
  created_by uuid references auth.users(id),
  status text default 'pending'    -- pending | active | merged | hidden (★승인제: active만 전체 노출)
);

create table catalog_entities (
  id bigserial primary key,
  group_id bigint references catalog_groups(id),  -- null = 솔로/무소속
  name text not null,
  category text not null,
  image_url text,                  -- 유저 업로드 (UGC)
  aliases text[] default '{}',
  created_by uuid references auth.users(id),
  status text default 'pending'    -- pending | active | merged | hidden
);
-- 검색: pg_trgm 인덱스 on name + aliases (한국어는 ilike + trgm 조합)

create table templates (
  id bigserial primary key,
  owner uuid references auth.users(id),            -- null = official
  title text not null,
  description text,
  tags text[] default '{}',                         -- ★ 자유 해시태그 (2026-07-10, 고정 카테고리 대체) — 팬덤 태그(#라이즈)가 분류·모아보기의 기준
  visibility text not null default 'private',       -- public | unlisted | private
  document jsonb not null,                          -- TemplateDocument
  thumbnail_url text,
  example_response jsonb,          -- 제작자 예시 응답(ResponsePayload, 선택) — 썸네일·상세 미리보기 소스. 게시 플로우에서 응답 플로우를 재사용해 작성 (셀프 QA 겸용)
  is_official boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 다인용 세션 (1인용도 mode='single' 세션으로 통일)
-- 총대 응답도 같은 파이프라인: 링크 공유 시트·대시보드의 "내 응답 작성" CTA → session_responses에 동일 저장
create table sessions (
  id text primary key,                              -- 짧은 코드 (링크용)
  template_id bigint not null references templates(id),
  host_id uuid references auth.users(id),           -- 다인용은 필수, 1인용 익명은 null
  mode text not null,                               -- 'single' | 'multi'
  variable_values jsonb default '{}',               -- 템플릿 variables 채운 값
  status text not null default 'collecting',        -- collecting | closed
  created_at timestamptz default now()
);

create table session_responses (
  id bigserial primary key,
  session_id text not null references sessions(id) on delete cascade,
  nickname text not null,
  avatar_url text,
  answers jsonb not null,                           -- Answer[]
  created_at timestamptz default now()
);

-- 신고 (통지-삭제 대응) — 템플릿 · 카탈로그 인물/그룹 · 공유 결과 공통
create table reports (
  id bigserial primary key,
  target_type text not null,        -- 'template' | 'catalog_group' | 'catalog_entity' | 'chart'
  target_id text not null,
  reason text not null,             -- 'rights'(저작권·초상권) | 'wrong_info' | 'duplicate' | 'offensive' | 'spam' | 'other'
  detail text,
  reporter uuid references auth.users(id),          -- null = 비로그인 신고 (신고는 로그인 불필요)
  status text default 'open',       -- open | resolved | dismissed
  created_at timestamptz default now()
);
```

### RLS 요점 (현행 스키마의 구멍 수정 포함)

- `templates`: SELECT는 `visibility in ('public','unlisted') or owner = auth.uid()`. 갤러리 목록 쿼리에서만 `visibility = 'public'`으로 필터(unlisted는 id를 알아야 접근). INSERT/UPDATE/DELETE는 owner만.
- `session_responses`: **INSERT는 세션이 `collecting`일 때만 anon 허용. SELECT/UPDATE/DELETE는 세션 host만.** (현행 `shared_responses`는 public read/insert로 전부 열려 있음 — 새 구조에서는 응답자끼리도 서로 응답을 못 본다.)
- `catalog_*`: (★MVP: 운영자 관리 전용 — 기존 teams/members 이관분만, UGC 등록 없음. 아래 승인제 정책은 확장 단계 개방 시 적용) **승인제.** 전체 검색·탐색에는 `status = 'active'`(승인됨)만 노출. 등록은 항상 `pending`으로 생성되고, **등록자는 승인 전에도 자기 응답에서 바로 사용 가능**(로그인 유저는 `created_by = auth.uid()` 조건, 비로그인 응답자의 즉석 등록은 해당 응답에 귀속) — 응답 흐름이 승인을 기다리며 끊기지 않게. 어드민 = **승인 + 병합/숨김 도구** (중복 등록 대비 merge도 필요).
- `reports`: INSERT는 누구나(비로그인 포함 — 신고에 로그인 장벽을 두지 않는다). SELECT/UPDATE는 어드민만. 어드민 신고 큐에서 대상 숨김·삭제 또는 기각 처리.

### 카탈로그·이미지 법적 태세 (결정: 2026-07-10)

- **이름·그룹명 텍스트는 낮은 리스크** — 사실 정보의 지시적 사용. 출처 표시(상표적 사용)가 아니고, 부정경쟁방지법 제2조 제1호 타목(퍼블리시티)의 "영업을 위한 무단 사용 + 경제적 이익 침해" 요건에도 식별용 카탈로그는 해당하기 어렵다.
- **인물 사진은 유지하되 반드시 UGC 구조** — 서비스가 크롤링·직접 제공하면 면책 없음. 유저 업로드 + 통지-삭제(저작권법 제102·103조 OSP 면책 라인). 약관에 침해 금지·업로더 책임 명시, 등록 시트에 "사용할 권리가 있는 이미지만" 안내 한 줄, 권리자 요청 시 지체 없이 삭제.
- **승인 심사의 명분은 중복·품질·표기 통일** — 권리관계를 보증하는 절차가 아님을 약관에 명시(인지 책임 논거 차단). 명백한 침해물(워터마크 박힌 공식 화보 등)만 반려.
- **마케팅에 연예인 이름·사진 사용 금지** — 서비스 홍보물에 특정 연예인을 세우면 타목 정면 위반 + 혼동 초래(가·나목)까지 걸린다.
- 수익화 시점에 법률 자문("경제적 이익" 요건이 뚜렷해짐 — §8 수익화 질문과 연동).

## 4. 분류 — 해시태그 (2026-07-10 재결정)

~~고정 카테고리(아이돌/배우/유튜버/만화…)~~ → **자유 해시태그로 통일.** 팬덤은 자기들끼리 자기 태그로 만든다 (#라이즈 #하이큐 #침착맨 #연말결산).

- `templates.tags text[]` — 게시 시 입력, 기존 태그 자동완성으로 표기 수렴 유도.
- 갤러리 필터 = 인기 태그 칩(동적), 검색 = 태그 + 제목.
- **태그가 기존 제공 그룹의 aliases와 매치되면** 그 태그 모아보기 상단에 공식 기본 취향표 CTA — 그룹 진입점 역할을 태그 모아보기가 한다.
- 그룹 모아보기의 수집 기준은 태그만이 아니다 — **#태그 매치 OR 제목·설명에 그룹명/멤버명(aliases 포함) 매치** (pg_trgm 검색 재사용). "라이즈 첫직캠 표"처럼 태그를 안 달아도 잡힌다.
- 비아이돌 팬덤(유튜버·만화 등)은 아이돌 공식 템플릿을 가져다 변형하는 게 아니라 **그냥 자기 태그로 자기 템플릿을 만든다.**

## 5. 스키마 검증 — 실제 사례 매핑

| 사례 | 스키마 표현 |
|---|---|
| #SANGWON 다인용 표 (행=응답자, 열=문항, 찢어진 종이 헤더) | `question` 블록들 + 다인용 캔버스 렌더, `image` 장식 블록, 배경 이미지 |
| "2026 상반기 ___ 취향표" 3×3 1인용, 라벨 모서리, SWSWXXSW 워터마크 | `variables`(빈칸), `labelStyle: inside_corner`, `credit` |
| 이름 뺀 빈 틀 배포 ("장르, 멤버 상관없이 자유롭게") | 템플릿이 대상에 안 묶임 — `variables`로 해결, 변형판 재배포 불필요 |
| 도훈 표 (별/날개 장식, 10문항 대형 다인용) | `image` 장식 블록 + multi 렌더 |
| CP표 (2열 그리드, 빈칸 허용, 만화 캐릭터 혼용) | `question` 블록 자유 배치(에디터의 그리드 정렬 도구로 2열 배열), upload 소스, 미응답 칸 허용 |
| journey — "나의 덕질 여정/일대기", "최애 도시 연대기" (스네이크 타임라인, 원형 항목+이름, 마지막 항목 링 강조) | **`sequence` 블록 (MVP 포함, 공식 템플릿 전용)** — 가변 길이 순서 목록이라 question 블록으로는 표현 불가. official 템플릿으로 이식, **1차 검증 기준** |
| 현행 다인용 결과 (Stray Kids 표 — 문항 칩 헤더, 응답자 아바타+이름 칩) | multi 매트릭스 렌더 그대로 — 현행 디자인이 곧 새 렌더러의 레퍼런스 |
| "~~한다면 누구와?" · 첫인상표 (행 라벨 × 열 라벨, 셀에 인물) | MVP 제외, 이후 `table` 블록 — 문항 목록과 다른 2차원 표 패러다임 |
| RPS 취향표 — NCT·RIIZE·동방신기 커플링표 (비대칭 N×N, 행=공/열=수, 축약명 자동 조합 "톤넨", 범례 색칠, 대각선 ♡) | MVP 제외, 이후 `pair_matrix` 블록(= table의 특수형) — 구조화된 표라 확장 1순위 |
| TXT 공수취향표 (멤버별 공↔수 슬라이더 + 한 줄 코멘트) | MVP 제외, 이후 `scale`·`text` 슬롯 소스 + rows 레이아웃으로 표현 |
| IFboard 티어표/2축 보드 | MVP 제외, 이후 `tier_board` 블록 타입으로 확장 |

## 6. 로드맵

1. **스키마 확정** — TemplateDocument Zod 스키마 + DB 마이그레이션. journey와 위 사례들을 종이 위에서 스키마로 표현해 검증.
2. **렌더러 + 응답 플로우** — 문서 렌더러(에디터/응답/다운로드 공용), 링크 응답 화면, 이미지 다운로드. 일반 취향표·journey를 official 템플릿으로 이식.
3. **다인용 세션** — 카카오/구글 로그인(Supabase Auth), 세션 생성·수집·취합·총대 편집.
4. **에디터** — Figma 문법의 자유 배치 에디터 MVP (**웹 먼저, 모바일 후속** — 2026-07-10). 문항 블럭을 도형처럼 얹는다: 블록 팔레트 3종(문항 블럭·글·이미지), 자유 배치(드래그·리사이즈·회전·스냅 가이드·정렬 도구·그리드 정렬), 문항별 꾸미기(소스·사진 비율·라운드·테두리·채우기), 배경(자유 컬러 피커·그라데이션·이미지 업로드 = PSD 이식), 라벨 컴포넌트 속성(보이기 토글·text property·위치/스타일 variant·테마 변수 바인딩), 모든 텍스트 요소의 폰트 선택(큐레이션 웹폰트), 판 크기(프리셋 1:1·4:5·5:4·9:16·16:9 + 자유 W×H ≤2000px + 자동, 캔버스 클리핑), 크레딧. **다인용 캔버스**: 두 번째 캔버스로 전환해 배경·취합 제목·헤더·응답자 행을 커스텀. **캔버스 직접 선택**: 요소를 클릭하면 그 요소의 속성 패널이 열린다. **레이어 패널**: 선택, 숨김, 위/아래 이동(= 응답·취합 순서), 삭제. **표준 단축키**: ⌘Z/⌘⇧Z 되돌리기·다시 실행, ⌘C/⌘X/⌘V(투명 PNG 붙여넣기 = 이미지 블록), ⌘D, ⌘A, ⌘S, 방향키 이동. 공개 범위 설정 + 갤러리(태그, 검색, 참여 수). 게시 플로우는 웹·모바일 공통.
5. **정리** — `[ticker]` 라우트, 기존 팀 등록 어드민, team API 제거. 신고 큐(템플릿·공유 결과).
6. **확장** — 프로필 취향표(저장·갱신·스냅샷·공개 프로필), **UGC 카탈로그 개방**(즉석등록·승인제·병합·카탈로그 상세 페이지·카테고리 일반화 — §3에 설계해 둔 그대로), `table`·`pair_matrix` 블록(2차원 표 · RPS 조합표), 이후 `tier_board`.

에디터를 뒤에 두는 이유: 스키마·렌더러 검증 전에 에디터를 만들면 스키마 변경마다 에디터를 다시 짜게 됨. 특히 Figma식 조작감은 구현 범위가 커질 수 있으므로, 먼저 TemplateDocument와 렌더러를 확정하고 그 위에 선택/레이어/속성 패널을 얹는다. 2단계만 끝나도 현재 핵심 사용성(official 템플릿 + 링크 응답 + 다인용)이 새 구조 위에서 전부 돌아간다.

## 7. 저예산 마케팅 플랜 (예산 ~0원, 1인 운영)

핵심 전제: 이 서비스의 광고는 **유저가 트위터에 올리는 결과물 이미지 그 자체**다. 별도 채널을 만드는 게 아니라, 이미 돌고 있는 취향표 유통망에 올라탄다.

1. **바이럴 루프 완성 (최우선, 개발 항목)** — 다운로드 이미지에 제작자 크레딧 + 짧은 서비스 URL, 공유 페이지에 "이 양식으로 나도 만들기" 버튼. PostHog로 공유→방문→생성 전환율 추적. *이것만 제대로 되면 나머지는 증폭기.*
2. **템플릿 제작자 영입 (가장 레버리지 큼, DM 몇 통)** — 지금 빈 틀 PSD를 배포하는 제작자들이 대상. 제작자 1명 = 그 팬덤 전체의 유통망, 초기 10명 목표.
   - **어필 = 고통 제거 + 보상 증폭**: ① 변형판 요청 노가다 소멸(변수로 모든 멤버 자동 대응) ② 크레딧 도용/크롭 원천 차단(다운로드 이미지에 구조적으로 박힘) ③ 사용·공유 수 통계로 도달 가시화 ④ 갤러리에 남아 시즌마다 재유통 ⑤ 템플릿 페이지 → 제작자 트위터 팔로워 유입.
   - **피칭**: "만들어주세요"(노동 요청) 금지. 초기 10명은 "이미 배포하신 그 양식, 웹 버전으로 이식해 드릴게요 — 확인만 해주세요"(허락 요청) + 원조 제작자 뱃지.
   - **포토샵파 대응**: 에디터가 포토샵을 대체할 필요 없음 — 배경 이미지 업로드로 "디자인은 포토샵에서, 슬롯 정의만 에디터에서" 경로 제공. 이게 제작자 온보딩의 기본 경로.
3. **시즌 모멘트 운영** — 팬덤은 반기/연말/컴백 주기로 취향표를 갱신한다. "2026 하반기 취향표" official 템플릿을 시즌 시작에 맞춰 드롭 + 해시태그. 연말결산 시즌이 최대 성수기. 달력만 있으면 됨.
4. **30초 튜토리얼 영상** — 화면 녹화로 "링크 하나로 취향표 모으기" 시연. 랜딩 페이지 + 고정 트윗. IFboard처럼 유튜브 임베드까지만, 편집 도구는 무료.
5. **서비스 트위터 계정** — 유저가 올린 표를 (동의 받아) RT/인용하는 큐레이션 계정. 팔로우할 이유 = 예쁜 템플릿 소식. 하루 10분.

**UX 라이팅 원칙** — 응답자 플로우는 팬덤 모국어로: "총대", "모집 중", "마감"처럼 실제 쓰는 단어 사용, 버튼은 동사로 짧게("응답 남기기", "표 완성하기"), 로그인 요구 화면에는 항상 이유를 한 줄로("내 취향표를 프로필에 저장하려면"). **개발자 용어 노출 금지**: 변수→"빈칸", 카탈로그→"인물 검색", 세션→화면에서는 표 이름으로. 에디터/응답 UI가 나오면 카피 리뷰를 별도로 돌린다.

## 8. 열린 질문

- **Spotify 약관**: 앨범 아트를 다운로드 이미지에 굽는 것이 개발자 약관에 저촉될 수 있음. 빌드 전 확인, 대안은 iTunes Search API(키 불필요). 그래서 소스를 `music_track` + provider로 추상화해 둠.
- ~~카탈로그 개방 수준~~ → ~~승인제로 결정 (2026-07-09)~~ → **UGC 카탈로그 자체를 확장 단계로 이연 (2026-07-10 재결정).** MVP의 인물 데이터는 **기존 teams/members 이관분(운영자 관리 전용)**만 쓰고, 용도는 공식 기본 취향표(현행 9문항: 최애·차애·친구·애인·결혼·이혼·성격·육아·이상형)의 멤버 선택뿐이다. UGC는 그룹 전용 템플릿을 upload·options·text 등으로 만든다(인물 폴백 = 업로드 + 이름 입력). 즉석등록·승인제·카탈로그 상세 페이지·카테고리 일반화는 확장 단계에서 앞서 설계한 승인제 그대로 개방. **신고는 유지** — MVP 대상은 템플릿·공유 결과(비로그인 가능, 통지-삭제).
- **기존 데이터 마이그레이션**: 기존 templates/shared_responses 사용자 데이터를 옮길지, 개편 시점에 접을지.
- **수익화 형태**: 갤러리 광고(IFboard 방식) vs 프리미엄 템플릿/제작자 기능. 개편 후 트래픽 보고 결정. 프리미엄 후보 1호: **서비스 워터마크 숨기기** — 우측 하단 덕틸리티 로고는 제작자 크레딧과 별개로 기본 항상 표시(성장 루프의 일부)이고, 숨김 옵션을 유료로 판다 (2026-07-11).

## 9. 에디터 UX 방향 — Figma 문법의 자유 배치 (2026-07-10 방향 전환)

상세 기준은 `docs/EDITOR.md`, 동작 레퍼런스는 `docs/editor-mockup.html`(인터랙티브 프로토타입)을 따른다. 핵심은 다음과 같다.

- **문항 블럭 = 도형이다.** 블럭을 추가하고, 배치는 제작자가 알아서 하고, 블럭을 클릭해 설정한다. "문항 그리드" 구조 편집은 폐기 — 그리드는 다중 선택 정렬 도구(열·간격)일 뿐이고, 정렬 후에도 블록은 묶이지 않는다.
- **자유 배치가 취합을 깨지 않는 근거**: 레이어 순서 = 응답 순서 = 다인용 취합 순서. 위치는 응답·취합에 쓰이지 않는다.
- 중앙 캔버스가 작업의 중심이다. 최종 다운로드 이미지의 논리 캔버스를 보며 직접 선택·수정하고, 캔버스는 프레임처럼 콘텐츠를 클리핑한다(선택 UI는 클리핑되지 않는 오버레이).
- 좌측: 캔버스 전환(1인용/다인용) + Layers(모든 블록이 형제) + 블록 추가 3종(문항 블럭·글·이미지 — 덕질 여정은 공식 전용이라 제외, 스티커 라이브러리는 미제공하고 투명 PNG 업로드/붙여넣기로 대체).
- 우측 Properties는 선택 대상에 따라 바뀐다. 라벨(문항 이름·항목 이름)은 Figma 컴포넌트 속성처럼: boolean 토글 + text property(입력 즉시 반영) + variant 드롭다운(위치·스타일) + 테마 변수(◇) 바인딩. 폰트 선택은 모든 텍스트 요소에 제공.
- Figma처럼 selection box, resize handle, snap guide, zoom, 표준 단축키(⌘Z/⌘⇧Z·⌘C/⌘X/⌘V·⌘D·⌘A·⌘S·방향키)를 제공한다.
- **다인용도 캔버스다.** 취합 이미지는 자동 생성 결과물이 아니라 두 번째 캔버스(페이지)로 직접 커스텀하고, 안 만지면 1인용 테마를 상속한다.
- **웹 에디터를 먼저 완성하고 모바일 에디터는 후속 단계다.** 게시 플로우는 MVP부터 공통. 모바일(후속)은 축소판이 아니라 캔버스 + 하단 Add/Layers/Properties 탭 + 바텀시트 구조.
