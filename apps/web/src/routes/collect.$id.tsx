import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Copy, PenLine } from "lucide-react";
import { useState } from "react";
import {
  ThumbGrid,
  genCode,
  getTemplate,
  getUser,
  saveSession,
} from "#/features/mock/mock";
import type { MockSession } from "#/features/mock/mock";
import { CtaButton, InputField, SnsIcon, ctaClass } from "#/features/ui/ds";
import {
  AppHeader,
  BackButton,
  Card,
  Page,
  PageTitle,
  SectionLabel,
} from "#/features/ui/shell";

const JOURNEY_TITLE_COLORS = [
  "#ff6467",
  "#fb923c",
  "#facc15",
  "#62c370",
  "#4a90f5",
  "#9b59b6",
  "#f15bb5",
  "#a8a8a8",
];

export const Route = createFileRoute("/collect/$id")({
  validateSearch: (s: Record<string, unknown>) => ({
    solo: s.solo === true || s.solo === "true" ? true : undefined,
  }),
  component: CollectStart,
});

function CollectStart() {
  const { id } = Route.useParams();
  const { solo } = Route.useSearch();
  const navigate = useNavigate();
  const template = getTemplate(id);
  const [name, setName] = useState("");
  const [journeyTitle, setJourneyTitle] = useState("");
  const [journeyTitleAccent, setJourneyTitleAccent] = useState("하나");
  const [journeyTitleColor, setJourneyTitleColor] = useState(
    JOURNEY_TITLE_COLORS[1],
  );
  const [deadline, setDeadline] = useState("none");
  const [session, setSession] = useState<MockSession | null>(null);
  const [copied, setCopied] = useState(false);
  const user = getUser();

  if (!template) return null;

  const isJourney = template.kind === "journey";
  const filledTitle = isJourney
    ? journeyTitle.trim() || template.title
    : template.blank
      ? template.title.replace("___", name.trim() || "___")
      : template.title;

  const start = () => {
    const created: MockSession = {
      code: genCode(),
      templateId: template.id,
      title: filledTitle,
      titleAccent: isJourney
        ? {
            text: journeyTitleAccent.trim(),
            color: journeyTitleColor,
          }
        : undefined,
      mode: solo ? "single" : "multi",
      closed: false,
      createdAt: Date.now(),
      responses: [],
    };
    saveSession(created);
    if (solo) {
      navigate({ to: "/r/$code", params: { code: created.code } });
      return;
    }
    setSession(created);
  };

  const shareUrl = session ? `duck.st/s/${session.code}` : "";

  return (
    <Page
      header={
        <AppHeader
          back={<BackButton to="/t/$id" params={{ id: template.id }} />}
          title={solo ? "혼자 만들기" : "다인용 링크 만들기"}
          right={
            <span className="ml-auto rounded-full bg-brand-50 px-3 py-1 text-caption1 text-brand">
              {solo ? "로그인 불필요" : user ? `@${user.handle}` : "총대"}
            </span>
          }
        />
      }
      aside={
        <Card>
          <SectionLabel>사용할 템플릿</SectionLabel>
          <div className="mt-3">
            <ThumbGrid cells={template.cells.slice(0, 6)} />
          </div>
          <div className="mt-3 truncate text-title3">{template.title}</div>
          <div className="text-caption2 text-sub">
            {template.by} · {template.questions.length}문항
          </div>
        </Card>
      }
    >
      <PageTitle
        title={solo ? "혼자 만들기" : "다인용 링크 만들기"}
        desc={
          solo
            ? "빈칸을 채우면 내 표가 돼요 — 완성하면 바로 이미지로 저장할 수 있어요."
            : "빈칸을 채워 세션을 만들면 짧은 응답 링크가 나와요."
        }
      />

      <div className="mt-5 max-w-xl">
        {solo ? (
          <div className="rounded-card bg-paper p-4 text-body4 text-grey-600">
            로그인 없이 바로 시작해요 — 완성하면 이미지로 저장할 수 있고,
            로그인하면 공유 링크와 프로필 저장까지
          </div>
        ) : !user ? (
          <div className="rounded-card border border-brand-100 bg-brand-50 p-4">
            <div className="text-title4 text-brand-600">
              다인용 응답의 총대가 되려면 로그인이 필요해요
            </div>
            <p className="mt-1 text-xs font-semibold leading-5 text-muted">
              로그인하면 링크와 응답 현황을 저장된 취향표에서 다시 확인할 수
              있어요
            </p>
            <Link to="/login" className={`mt-3 ${ctaClass("active")}`}>
              3초 만에 로그인
            </Link>
          </div>
        ) : null}

        {template.blank ? (
          <>
            <div className="mt-5 text-caption1 tracking-wide text-sub">
              빈칸 채우기 — {template.blank}
            </div>
            <InputField
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="하늘"
              className="mt-2"
            />
            <div className="mt-4 text-caption1 tracking-wide text-sub">
              제목 미리보기
            </div>
            <div className="mt-2 rounded-card border border-hl-200 bg-hl-50 px-4 py-3 text-center text-title3">
              {template.title.split("___")[0]}
              <u className="font-bold text-hl-600 decoration-hl-600">
                {name.trim() || "___"}
              </u>
              {template.title.split("___")[1]}
            </div>
          </>
        ) : null}

        {isJourney ? (
          <>
            <div className="mt-5 text-title1 text-grey-700">제목 설정</div>
            <InputField
              value={journeyTitle}
              onChange={(e) => setJourneyTitle(e.target.value)}
              placeholder={template.title}
              className="mt-2"
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <InputField
                value={journeyTitleAccent}
                onChange={(e) => setJourneyTitleAccent(e.target.value)}
                placeholder="강조할 단어"
              />
              <div className="flex flex-wrap gap-2">
                {JOURNEY_TITLE_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setJourneyTitleColor(color)}
                    className={`size-10 rounded-full ${
                      journeyTitleColor === color
                        ? "ring-2 ring-grey-700 ring-offset-2"
                        : ""
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`${color} 색상 선택`}
                  />
                ))}
              </div>
            </div>
            <div className="mt-4 rounded-card bg-paper px-4 py-4 text-center text-title2 text-muted">
              <JourneyTitlePreview
                title={filledTitle}
                accent={journeyTitleAccent}
                color={journeyTitleColor}
              />
            </div>
          </>
        ) : null}

        {!solo ? (
          <>
            <div className="mt-4 text-caption1 tracking-wide text-sub">
              모집 마감
            </div>
            <select
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="mt-2 w-full appearance-none rounded-btn bg-paper px-4 py-3 text-body3 outline-none"
            >
              <option value="none">마감 없음 · 내가 직접 마감할게요</option>
              <option value="1d">24시간 뒤 자동 마감</option>
              <option value="3d">3일 뒤 자동 마감</option>
              <option value="7d">일주일 뒤 자동 마감</option>
            </select>
          </>
        ) : null}

        <CtaButton onClick={start} className="mt-6">
          {solo ? "시작하기" : "다인용 링크 만들기"}
        </CtaButton>
      </div>

      {session ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-[rgba(15,20,30,0.45)] md:items-center">
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 md:rounded-3xl">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line md:hidden" />
            <div className="text-center">
              <div className="text-title1">링크가 만들어졌어요 🎉</div>
              <p className="mt-1 text-sm font-medium text-muted">
                받은 사람은 로그인 없이 바로 응답할 수 있어요
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard
                  ?.writeText(`https://${shareUrl}`)
                  .catch(() => {});
                setCopied(true);
              }}
              className="mt-4 flex w-full items-center justify-between rounded-btn border border-dashed border-grey-200 bg-white px-4 py-3 text-title3"
            >
              {shareUrl}
              <span className="inline-flex items-center gap-1 text-caption1 text-brand">
                {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                {copied ? "복사됨" : "복사"}
              </span>
            </button>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${session.title} 채워 줘 🙏 https://${shareUrl}`)}`}
              target="_blank"
              rel="noreferrer"
              className={`mt-2 ${ctaClass("active")}`}
            >
              <SnsIcon provider="x" />에 공유하기
            </a>
            <Link
              to="/r/$code"
              params={{ code: session.code }}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-btn border border-line py-3 text-title3 text-grey-600"
            >
              <PenLine size={15} />내 응답 먼저 채우기
            </Link>
            <Link
              to="/s/$code"
              params={{ code: session.code }}
              className="mt-2 inline-flex w-full justify-center rounded-btn bg-paper py-3 text-title3 text-grey-600"
            >
              취합 대시보드 보기
            </Link>
            <div className="mt-3 text-center text-caption2 text-sub">
              공유 문구가 자동으로 채워져요 — "{session.title} 채워 줘 🙏{" "}
              {shareUrl}"
            </div>
          </div>
        </div>
      ) : null}
    </Page>
  );
}

function JourneyTitlePreview({
  title,
  accent,
  color,
}: {
  title: string;
  accent: string;
  color: string;
}) {
  const word = accent.trim();
  if (!word || !title.includes(word)) return <>{title}</>;
  const [before, ...rest] = title.split(word);
  return (
    <>
      {before}
      <span style={{ color }}>{word}</span>
      {rest.join(word)}
    </>
  );
}
