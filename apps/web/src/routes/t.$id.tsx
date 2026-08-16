import { Link, createFileRoute } from "@tanstack/react-router";
import { Flag } from "lucide-react";
import { useState } from "react";
import { Cell, Credit, getTemplate } from "#/features/mock/mock";
import { JourneyResultCanvas } from "#/features/mock/journey";
import { CtaButton, ctaClass } from "#/features/ui/ds";
import {
  AppHeader,
  BackButton,
  Card,
  Page,
  SectionLabel,
} from "#/features/ui/shell";

export const Route = createFileRoute("/t/$id")({ component: TemplateDetail });

const REPORT_REASONS = [
  "저작권·초상권 침해",
  "잘못된 정보 · 중복 등록",
  "불쾌한 콘텐츠",
  "스팸 · 도배",
];

function TemplateDetail() {
  const { id } = Route.useParams();
  const template = getTemplate(id);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState(0);
  const [reported, setReported] = useState(false);
  const [expanded, setExpanded] = useState(false);

  if (!template) {
    return (
      <Page header={<AppHeader back={<BackButton to="/" />} />}>
        <div className="py-20 text-center">
          <div className="text-title1">템플릿을 찾을 수 없어요</div>
          <Link
            to="/"
            className="mt-4 inline-flex rounded-btn bg-brand px-4 py-2.5 text-title3 text-white"
          >
            갤러리로 가기
          </Link>
        </div>
      </Page>
    );
  }

  const shownQuestions = expanded
    ? template.questions
    : template.questions.slice(0, 3);

  return (
    <Page
      header={
        <AppHeader
          back={<BackButton to="/" />}
          title={template.title}
          right={
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              aria-label="신고"
              className="ml-auto inline-flex size-9 items-center justify-center rounded-full bg-brand-50 text-brand"
            >
              <Flag size={16} />
            </button>
          }
        />
      }
      aside={
        <Card className="flex flex-col gap-2">
          <Link
            to="/collect/$id"
            params={{ id: template.id }}
            search={{ solo: true }}
            className={ctaClass()}
          >
            혼자 만들기
          </Link>
          <Link
            to="/collect/$id"
            params={{ id: template.id }}
            search={{ solo: undefined }}
            className="inline-flex justify-center rounded-btn bg-paper py-3 text-title3 text-grey-600 hover:bg-line"
          >
            다인용 링크 만들기
          </Link>
          <div className="mt-1 text-center text-caption2 text-sub">
            혼자 만들기는 로그인 없이 바로 시작해요
            <br />
            다운로드 이미지에 제작자 크레딧이 포함돼요
          </div>
        </Card>
      }
    >
      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        {template.kind === "journey" ? (
          <JourneyResultCanvas
            title={template.title}
            data={{
              items: [
                { name: "처음", imageUrl: "/gray-logo.png" },
                { name: "중간", imageUrl: "/gray-logo.png" },
              ],
              destination: { name: "지금", imageUrl: "/gray-logo.png" },
            }}
          />
        ) : (
          <div
            className={`grid gap-1.5 ${template.cells.length > 4 ? "grid-cols-3" : "grid-cols-2"}`}
          >
            {template.cells.map((g, i) => (
              <Cell key={i} g={g} label={template.questions[i]?.label} />
            ))}
          </div>
        )}

        <div className="min-w-0">
          <h1 className="text-heading2">{template.title}</h1>
          <p className="mt-1.5 text-sm font-medium leading-6 text-muted">
            {template.desc}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {template.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-paper px-3 py-1 text-caption1 text-grey-600"
              >
                #{tag}
              </span>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-card border border-line p-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-[#f9a8d4] to-[#f472b6] text-title3 text-white">
              {template.by.replace("@", "").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-title3">{template.by}</div>
              <div className="text-caption2 text-sub">
                {template.count} · 트위터 ↗
              </div>
            </div>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-caption1 text-brand">
              전체 공개
            </span>
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <SectionLabel>
              {template.kind === "journey"
                ? "입력 구성"
                : `문항 구성 — ${template.questions.length}개`}
            </SectionLabel>
            <div className="mt-2 flex flex-col gap-1.5">
              {template.kind === "journey" ? (
                <>
                  <div className="text-title3 text-grey-700">
                    거쳐 간 최애 목록
                  </div>
                  <div className="text-title3 text-grey-700">
                    현재 최애 도착지
                  </div>
                </>
              ) : (
                shownQuestions.map((q) => (
                  <div
                    key={q.n}
                    className="flex items-center gap-2 text-title3"
                  >
                    <span className="text-caption1 text-brand">Q{q.n}</span>
                    <span>{q.label}</span>
                    <span className="ml-auto rounded-full bg-paper px-2.5 py-0.5 text-caption1 text-muted">
                      {q.src === "upload"
                        ? "업로드"
                        : q.src === "options"
                          ? "선택지"
                          : q.src === "music"
                            ? "음악"
                            : q.src === "youtube"
                              ? "유튜브"
                              : "텍스트"}{" "}
                      · {q.ratio}
                    </span>
                  </div>
                ))
              )}
              {template.kind !== "journey" &&
              template.questions.length > 3 &&
              !expanded ? (
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="self-start text-title3 text-sub hover:text-grey-600"
                >
                  …{template.questions.length - 3}개 더 보기
                </button>
              ) : null}
            </div>
          </div>

          <div className="mt-5">
            <Credit by={template.by} />
          </div>
        </div>
      </div>

      {reportOpen ? (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[rgba(15,20,30,0.45)] md:items-center"
          onClick={(e) => e.target === e.currentTarget && setReportOpen(false)}
        >
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 md:rounded-3xl">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line md:hidden" />
            {reported ? (
              <div className="py-6 text-center">
                <div className="text-title1">신고를 접수했어요</div>
                <p className="mt-1 text-sm font-medium text-muted">
                  검토 후 숨김·삭제로 처리돼요
                </p>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="mt-5 w-full rounded-btn bg-paper py-3 text-title3 text-grey-600"
                >
                  닫기
                </button>
              </div>
            ) : (
              <>
                <div className="text-title1">이 콘텐츠를 신고할게요</div>
                <div className="mt-3 flex flex-col gap-2">
                  {REPORT_REASONS.map((r, i) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setReason(i)}
                      className={`flex items-center gap-2.5 rounded-btn border px-3.5 py-3 text-left text-title3 ${
                        reason === i
                          ? "border-brand bg-brand-50 text-brand-600"
                          : "border-line text-grey-600"
                      }`}
                    >
                      <span
                        className={`size-4 rounded-full border-[5px] ${reason === i ? "border-brand" : "border-grey-200"}`}
                      />
                      {r}
                    </button>
                  ))}
                </div>
                <input
                  placeholder="자세한 내용 (선택)"
                  className="mt-3 w-full rounded-btn bg-paper px-3.5 py-3 text-body3 outline-none focus:ring-2 focus:ring-brand"
                />
                <CtaButton onClick={() => setReported(true)} className="mt-3">
                  신고 보내기
                </CtaButton>
                <div className="mt-2 text-center text-caption2 text-sub">
                  로그인 없이도 신고할 수 있어요 · 검토 후 숨김·삭제로 처리돼요
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </Page>
  );
}
