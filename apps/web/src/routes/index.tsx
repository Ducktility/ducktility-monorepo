import { Link, createFileRoute } from "@tanstack/react-router";
import { Chip } from "#/features/ui/ds";
import { AppFooter, AppHeader, PAGE_BODY } from "#/features/ui/shell";

export const Route = createFileRoute("/")({ component: Home });

const tags = [
  "전체",
  "#라이즈",
  "#스트레이키즈",
  "#하이큐",
  "#침착맨",
  "#연말결산",
];

const templates = [
  {
    id: "official-basic",
    title: "덕틸리티 취향표",
    by: "@ducktility",
    count: "1,247",
    badge: "official",
    cells: ["g1", "g2", "g3", "g4", "g5", "g6", "g2", "g1", "g4"],
  },
  {
    id: "journey",
    title: "우리는 어디를 건너 하나가 되었는가",
    by: "official",
    count: "8,932",
    badge: "journey",
    cells: ["g6", "g5", "g6", "g5", "g6", "g5", "g6", "g5", "g6"],
  },
  {
    id: "cp",
    title: "최애 CP 외견 고찰표",
    by: "@yozora_39",
    count: "402",
    cells: ["g3", "g1", "g2", "g4"],
  },
  {
    id: "band",
    title: "밴드 라이브 취향표",
    by: "@ampsound_",
    count: "96",
    cells: ["g5", "g3", "g6", "g2"],
  },
  {
    id: "riize-fancam",
    title: "라이즈 첫직캠 표",
    by: "@shot_day",
    count: "240",
    cells: ["g2", "g1", "g4", "g5", "g3", "g6"],
  },
  {
    id: "yearend",
    title: "연말 노래 결산표",
    by: "@trackloop",
    count: "188",
    cells: ["g4", "g6", "g1", "g3"],
  },
];

const quickStats = [
  { label: "공개 템플릿", value: "128" },
  { label: "오늘 참여", value: "2.4k" },
  { label: "제작자", value: "37" },
];

function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-white text-ink">
      <AppHeader />

      <section className={PAGE_BODY}>
        <div className="grid gap-5 lg:grid-cols-[1fr_280px] lg:items-end">
          <div className="min-w-0">
            <h1 className="mt-3 text-heading2 lg:text-heading1">인기 템플릿</h1>
            <p className="mt-1 max-w-2xl text-body3 text-muted">
              마음에 드는 템플릿을 혼자 채우거나, 링크로 여러 명의 응답을 모아
              보세요.
            </p>
          </div>
          <div className="grid grid-cols-3 rounded-card border border-line bg-grey-25 p-2">
            {quickStats.map((item) => (
              <div key={item.label} className="px-2 py-2 text-center">
                <div className="text-title2">{item.value}</div>
                <div className="mt-0.5 truncate text-caption2 text-sub">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {tags.map((tag, index) => (
            <Chip key={tag} selected={index === 0}>
              {tag}
            </Chip>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-x-4 lg:grid-cols-4">
          {templates.map((template) => (
            <Link
              key={template.title}
              to="/t/$id"
              params={{ id: template.id }}
              className="group pressable block min-w-0"
              aria-label={`${template.title} 템플릿 상세 보기`}
            >
              <TemplateThumb
                cells={template.cells}
                badge={template.badge}
                title={template.title}
              />
              <div className="mt-2 min-w-0">
                <div className="truncate text-title4 md:text-title3">
                  {template.title}
                </div>
                <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-caption2 text-sub">
                  <span className="truncate">{template.by}</span>
                  <span>·</span>
                  <span className="truncate">
                    <span className="font-semibold">{template.count}</span> 참여
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <AppFooter />
    </main>
  );
}

function TemplateThumb({
  cells,
  badge,
  title,
}: {
  cells: Array<string>;
  badge?: string;
  title: string;
}) {
  const gridClass = cells.length > 4 ? "grid-cols-3" : "grid-cols-2";

  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-thumb border border-line bg-paper p-2 transition group-hover:-translate-y-0.5 group-hover:border-grey-200">
      {badge ? (
        <span className="absolute left-3 top-3 z-10 rounded-full bg-white/95 px-2.5 py-1 text-caption3 text-brand">
          {badge}
        </span>
      ) : null}
      <div className={`grid h-full ${gridClass} gap-1.5`}>
        {cells.map((color, index) => (
          <span
            key={`${color}-${index}`}
            className={[
              "rounded-lg border border-white/70",
              color === "g1" && "bg-[#ffd6e7]",
              color === "g2" && "bg-[#dbeafe]",
              color === "g3" && "bg-[#dcfce7]",
              color === "g4" && "bg-[#fde68a]",
              color === "g5" && "bg-[#e9d5ff]",
              color === "g6" && "bg-[#fecaca]",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-2 bottom-2 rounded-b-xl bg-gradient-to-t from-black/55 to-transparent px-2 pb-2 pt-8">
        <div className="truncate text-caption1 text-white">{title}</div>
      </div>
    </div>
  );
}
