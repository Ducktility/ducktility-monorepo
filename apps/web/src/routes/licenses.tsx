import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

export const Route = createFileRoute("/licenses")({ component: Licenses });

const fontGroups = [
  {
    title: "에디터 기본 웹폰트",
    items: [
      {
        name: "Pretendard",
        owner: "orioncactus / Pretendard authors",
        license:
          "SIL Open Font License. 글꼴 단독 판매를 제외한 모든 상업적 행위 및 수정, 재배포 가능",
        source: "https://github.com/orioncactus/pretendard/blob/main/LICENSE",
        note: "에디터 기본 글꼴로 사용합니다.",
      },
      {
        name: "Noto Serif KR",
        owner: "Google Fonts",
        license: "SIL Open Font License 1.1",
        source: "https://fonts.google.com/noto/specimen/Noto+Serif+KR",
      },
      {
        name: "Gowun Dodum",
        owner: "Google Fonts",
        license: "SIL Open Font License 1.1",
        source: "https://fonts.google.com/specimen/Gowun+Dodum",
      },
      {
        name: "Black Han Sans",
        owner: "Google Fonts",
        license: "SIL Open Font License 1.1",
        source: "https://fonts.google.com/specimen/Black+Han+Sans",
      },
      {
        name: "Gaegu",
        owner: "Google Fonts",
        license: "SIL Open Font License 1.1",
        source: "https://fonts.google.com/specimen/Gaegu",
      },
      {
        name: "Nanum Pen Script",
        owner: "Google Fonts",
        license: "SIL Open Font License 1.1",
        source: "https://fonts.google.com/specimen/Nanum+Pen+Script",
      },
    ],
  },
  {
    title: "추가 후보 폰트",
    items: [
      {
        name: "여기어때 잘난체",
        owner: "(주)여기어때컴퍼니",
        license:
          "상업적 사용 가능, 폰트 자체 유료 판매 및 임의 수정/개작 재배포 금지",
        source: "https://noonnu.cc/font_page/115",
        note: "출처 표기 또는 저작권 안내 포함을 권장합니다.",
      },
      {
        name: "어그로체",
        owner: "(주)샌드박스네트워크",
        license: "개인/기업 영리 및 비영리 사용 가능",
        source: "https://noonnu.cc/font_page/741",
      },
      {
        name: "카페24 써라운드 / 써라운드에어 / 동동",
        owner: "카페24(주)",
        license: "상업적 사용 및 웹폰트/임베딩 가능, 폰트 자체 유료 판매 금지",
        source: "https://noonnu.cc",
        note: "수정 폰트에는 OFL 적용이 필요합니다.",
      },
      {
        name: "에이투지체",
        owner: "A2Z authors",
        license: "상업적 사용 가능, 폰트 자체 유료 판매 금지",
        source: "https://noonnu.cc",
      },
      {
        name: "이사만루체",
        owner: "(주)공게임즈",
        license: "상업적 사용 가능, 임의 수정 후 유료 판매 금지",
        source: "https://noonnu.cc",
      },
      {
        name: "학교안심 둥근미소",
        owner: "학교안심폰트 authors",
        license: "SIL Open Font License 계열",
        source: "https://noonnu.cc",
      },
      {
        name: "페이퍼로지",
        owner: "Paperlogy authors",
        license: "SIL Open Font License 계열, 상업적 사용 가능",
        source: "https://noonnu.cc",
      },
      {
        name: "Gmarket Sans",
        owner: "G마켓",
        license: "사용, 수정, 재배포 가능",
        source: "https://noonnu.cc/font_page/366",
      },
      {
        name: "S-Core Dream",
        owner: "S-Core",
        license: "무료 사용 및 재배포 가능, 수정/판매 금지",
        source: "https://noonnu.cc/font_page/148",
        note: "저작권 안내 포함 또는 출처 표기를 권장합니다.",
      },
      {
        name: "마비옛체",
        owner: "(주)넥슨코리아",
        license: "무료 사용 가능, 수정/편집 금지, 임베디드 사용 조건부 허용",
        source: "https://noonnu.cc/font_page/1116",
        note: "저작권 안내 포함 및 출처 표기를 권장합니다.",
      },
      {
        name: "그리운 코코초이툰",
        owner: "Griun font authors",
        license: "자유 사용 가능, 폰트 파일 개작/수정/판매 금지",
        source: "https://noonnu.cc",
      },
      {
        name: "강원교육새음체",
        owner: "강원특별자치도교육청",
        license: "상업적 사용 가능, 폰트 자체 유료 양도/판매 금지",
        source: "https://noonnu.cc",
      },
      {
        name: "둥근모꼴+ Fixedsys",
        owner: "둥근모꼴 / Fixedsys Excelsior authors",
        license: "Public domain 계열",
        source: "https://noonnu.cc/font_page/68",
      },
      {
        name: "PF스타더스트",
        owner: "피나타",
        license:
          "상업적 사용 가능, 제작자 허락 없는 수정/재배포/유료 판매 금지",
        source: "https://noonnu.cc/font_page/386",
      },
      {
        name: "도스고딕 / 도스이야기",
        owner: "leedheo / hurss fonts",
        license: "MIT",
        source: "https://github.com/hurss/fonts",
        note: "사용 결과물에 출처 표기를 권장합니다.",
      },
      {
        name: "움돋체 / 림굴체",
        owner: "Monad ABXY, The Gulim and Dotum Project Authors",
        license: "SIL Open Font License 1.1",
        source: "https://github.com/googlefonts/gulim",
      },
    ],
  },
  {
    title: "사용 제한 또는 추가 확인 필요",
    items: [
      {
        name: "롯데리아 촵땡겨체 / 딱붙어체",
        owner: "롯데GRS",
        license:
          "상업적 사용 가능 범위가 있으나 BI/CI, 회사명, 브랜드명, 상품명, 로고, 슬로건, 캐치프레이즈 사용 금지",
        source: "https://noonnu.cc",
        note: "사용자 생성 템플릿에서는 브랜드/상품명 용도로 쓰일 수 있어 기본 제공을 제한합니다.",
      },
      {
        name: "온글잎 박다현체",
        owner: "(주)보이저엑스 및 손글씨 제공자",
        license:
          "현재 보유한 고지문만으로는 상업적 사용/웹폰트 임베딩 범위 확인 필요",
        source: "https://noonnu.cc",
        note: "라이선스 전문 확인 전까지 공개 서비스 제공을 보류합니다.",
      },
    ],
  },
];

const runtimeLicenses = [
  ["React", "MIT", "https://react.dev/"],
  ["React DOM", "MIT", "https://react.dev/"],
  ["TanStack Router", "MIT", "https://tanstack.com/router"],
  ["TanStack Start", "MIT", "https://tanstack.com/start"],
  ["TanStack Devtools", "MIT", "https://tanstack.com/devtools"],
  ["Tailwind CSS", "MIT", "https://tailwindcss.com"],
  ["html-to-image", "MIT", "https://github.com/bubkoo/html-to-image"],
  ["lucide-react / lucide-static", "ISC", "https://lucide.dev"],
];

const devLicenses = [
  ["Vite", "MIT", "https://vite.dev"],
  ["Vitest", "MIT", "https://vitest.dev"],
  ["TypeScript", "Apache-2.0", "https://www.typescriptlang.org/"],
  [
    "@vitejs/plugin-react",
    "MIT",
    "https://github.com/vitejs/vite-plugin-react",
  ],
  ["Testing Library", "MIT", "https://testing-library.com/"],
  ["jsdom", "MIT", "https://github.com/jsdom/jsdom"],
  [
    "DefinitelyTyped type packages",
    "MIT",
    "https://github.com/DefinitelyTyped/DefinitelyTyped",
  ],
];

function Licenses() {
  return (
    <main className="min-h-screen bg-white text-ink">
      <header className="sticky top-0 z-10 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-4">
          <Link
            to="/"
            className="pressable inline-flex size-10 items-center justify-center rounded-full bg-paper text-grey-600 hover:bg-line"
            aria-label="홈으로 돌아가기"
          >
            <ChevronLeft size={18} />
          </Link>
          <img src="/logo_with_typo.svg" alt="ducktility" className="h-7" />
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">
        <div className="border-b border-line pb-8">
          <div className="max-w-3xl">
            <p className="text-caption1 text-sub">법적 고지</p>
            <h1 className="mt-3 text-heading2">폰트 및 오픈소스 라이선스</h1>
            <p className="mt-3 text-body2 text-muted">
              덕틸리티 웹 앱에서 사용하는 오픈소스 패키지와 에디터 폰트의
              라이선스 정보를 정리했습니다. 각 폰트의 원문 라이선스가 우선하며,
              사용자 생성 콘텐츠에는 폰트별 제한 사항이 함께 적용될 수 있습니다.
            </p>
          </div>
        </div>

        <section id="fonts" className="mt-10 scroll-mt-20">
          <SectionTitle
            title="폰트 라이선스"
            description="에디터에 적용된 웹폰트와 후보 폰트의 사용 조건입니다."
          />
          <div className="mt-6 space-y-10">
            {fontGroups.map((group) => (
              <section key={group.title}>
                <h3 className="text-title2">{group.title}</h3>
                <div className="mt-3 border-t border-line">
                  {group.items.map((item) => (
                    <LicenseRow key={item.name} {...item} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>

        <section id="opensource" className="mt-14 scroll-mt-20">
          <SectionTitle
            title="오픈소스 라이선스"
            description="apps/web의 직접 의존성 기준입니다. 하위 의존성의 라이선스는 각 패키지 고지를 따릅니다."
          />
          <div className="mt-6 grid gap-8 lg:grid-cols-2">
            <PackagePanel title="런타임 패키지" packages={runtimeLicenses} />
            <PackagePanel title="개발 도구" packages={devLicenses} />
          </div>
        </section>
      </section>
    </main>
  );
}

function SectionTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="border-b border-line pb-3">
      <h2 className="text-heading4">{title}</h2>
      <p className="mt-1 text-body3 text-muted">{description}</p>
    </div>
  );
}

function LicenseRow({
  name,
  owner,
  license,
  source,
  note,
}: {
  name: string;
  owner: string;
  license: string;
  source: string;
  note?: string;
}) {
  return (
    <article className="border-b border-line py-4">
      <div className="grid gap-3 md:grid-cols-[180px_1fr_auto] md:items-start">
        <div>
          <h4 className="text-title3">{name}</h4>
          <p className="mt-1 text-caption2 text-sub">{owner}</p>
        </div>
        <div>
          <p className="text-body3 text-grey-600">{license}</p>
          {note ? <p className="mt-1 text-body4 text-muted">{note}</p> : null}
        </div>
        <a
          href={source}
          target="_blank"
          rel="noreferrer"
          className="pressable justify-self-start rounded-full bg-paper px-3 py-1.5 text-caption1 text-grey-600 hover:bg-line hover:text-ink md:justify-self-end"
        >
          원문
        </a>
      </div>
    </article>
  );
}

function PackagePanel({
  title,
  packages,
}: {
  title: string;
  packages: Array<Array<string>>;
}) {
  return (
    <section>
      <h3 className="text-title2">{title}</h3>
      <div className="mt-3 border-t border-line">
        {packages.map(([name, license, source]) => (
          <a
            key={name}
            href={source}
            target="_blank"
            rel="noreferrer"
            className="pressable flex items-center gap-3 border-b border-line py-3 text-body3 hover:text-brand"
          >
            <span className="min-w-0 flex-1 truncate text-title3">{name}</span>
            <span className="shrink-0 rounded-full bg-paper px-2.5 py-1 text-caption1 text-grey-600">
              {license}
            </span>
            <span className="shrink-0 text-caption1 text-sub">원문</span>
          </a>
        ))}
      </div>
    </section>
  );
}
