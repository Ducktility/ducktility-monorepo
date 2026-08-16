import { Link, createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Copy, Lock, PenLine } from "lucide-react";
import { useEffect, useState } from "react";
import { CtaButton, ctaClass } from "#/features/ui/ds";
import { JourneyCombineCanvas } from "#/features/mock/journey";
import {
  DEFAULT_AVATAR,
  GRADS,
  getSessionAsync,
  getTemplate,
  saveSessionAsync,
} from "#/features/mock/mock";
import type {
  MockAnswer,
  MockResponse,
  MockSession,
} from "#/features/mock/mock";
import {
  TemplateMultiCanvas,
  loadEditorDoc,
  templateFromEditorDoc,
  type EditorDoc,
} from "#/features/mock/templateCanvas";
import {
  AppHeader,
  BackButton,
  Card,
  Page,
  SectionLabel,
} from "#/features/ui/shell";

export const Route = createFileRoute("/s/$code")({ component: Dashboard });

const timeAgo = (at: number) => {
  const m = Math.max(1, Math.round((Date.now() - at) / 60000));
  if (m < 60) return `${m}분 전`;
  if (m < 1440) return `${Math.round(m / 60)}시간 전`;
  return `${Math.round(m / 1440)}일 전`;
};

function Dashboard() {
  const { code } = Route.useParams();
  const [session, setSession] = useState<MockSession | null | undefined>(
    undefined,
  );
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState<{
    responder: string;
    qn: number;
  } | null>(null);
  const [editorDoc, setEditorDoc] = useState<EditorDoc | null>(null);

  useEffect(() => {
    void getSessionAsync(code).then(setSession);
    setEditorDoc(loadEditorDoc());
  }, [code]);

  if (session === undefined) return null;
  if (session === null) {
    return (
      <Page>
        <div className="py-20 text-center">
          <div className="text-title1">세션을 찾을 수 없어요</div>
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

  const template = getTemplate(session.templateId);
  if (!template) return null;

  const mine = session.responses.find((r) => r.name === "나");
  const responseTemplate = templateFromEditorDoc(editorDoc, template);
  const responders: Array<MockResponse> = session.responses;

  const toggleClose = async () => {
    const updated = { ...session, closed: !session.closed };
    await saveSessionAsync(updated);
    setSession(updated);
  };

  if (template.kind === "journey") {
    const journeyResponders = session.responses.filter((r) => r.journey);
    return (
      <Page
        header={
          <AppHeader
            back={<BackButton to="/me" />}
            title={session.title}
            right={
              <span
                className={`ml-auto rounded-full px-3 py-1 text-caption1 ${
                  session.closed ? "bg-paper text-sub" : "bg-ok-50 text-ok"
                }`}
              >
                {session.closed ? "마감" : "모집 중"}
              </span>
            }
          />
        }
        aside={
          <Card className="flex flex-col gap-3">
            <SectionLabel>여정 취합</SectionLabel>
            <div className="text-heading2">응답 {journeyResponders.length}</div>
            <Link
              to="/result/$code"
              params={{ code: session.code }}
              className={ctaClass()}
            >
              취합해서 다운로드
            </Link>
            <Link
              to="/r/$code"
              params={{ code: session.code }}
              className="inline-flex w-full justify-center rounded-btn bg-paper py-3 text-title3 text-grey-600"
            >
              내 여정 입력하기
            </Link>
          </Card>
        }
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="text-title1">
              여정 응답 {journeyResponders.length}
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard
                  ?.writeText(`https://duck.st/s/${session.code}`)
                  .catch(() => {});
                setCopied(true);
              }}
              className="ml-auto inline-flex items-center gap-1 rounded-btn bg-paper px-3 py-2 text-caption1 text-grey-600"
            >
              {copied ? <CheckCircle2 size={13} /> : <Copy size={13} />}
              {copied ? "복사됨" : "링크 복사"}
            </button>
            <button
              type="button"
              onClick={toggleClose}
              className="inline-flex items-center gap-1 rounded-btn bg-paper px-3 py-2 text-caption1 text-grey-600"
            >
              <Lock size={13} />
              {session.closed ? "다시 열기" : "마감하기"}
            </button>
          </div>

          {journeyResponders.length ? (
            <div className="mt-4">
              <JourneyCombineCanvas
                title={session.title}
                titleAccent={session.titleAccent}
                users={journeyResponders.map((response) => ({
                  name: response.name,
                  profileImage: response.avatar,
                  journey: response.journey!,
                }))}
              />
            </div>
          ) : (
            <div className="mt-4 rounded-card border border-dashed border-line p-8 text-center">
              <div className="text-title3 text-sub">
                아직 모인 여정 응답이 없어요
              </div>
              <p className="mt-1 text-body4 text-sub">
                다인용 링크를 공유하면 응답이 여기에 쌓입니다.
              </p>
            </div>
          )}
        </div>
      </Page>
    );
  }

  return (
    <Page
      header={
        <AppHeader
          back={<BackButton to="/me" />}
          title={session.title}
          right={
            <span
              className={`ml-auto rounded-full px-3 py-1 text-caption1 ${
                session.closed ? "bg-paper text-sub" : "bg-ok-50 text-ok"
              }`}
            >
              {session.closed ? "마감" : "모집 중"}
            </span>
          }
        />
      }
      aside={
        <Card className="flex flex-col gap-3">
          <SectionLabel>취합</SectionLabel>
          <div className="text-heading2">응답 {responders.length}</div>
          <Link
            to="/result/$code"
            params={{ code: session.code }}
            className={`${ctaClass()}`}
          >
            취합해서 다운로드
          </Link>
          <div className="text-center text-caption2 text-sub">
            응답 열람·수정은 총대만 가능해요 (RLS)
          </div>
        </Card>
      }
    >
      <div>
        <div className="flex items-center gap-2">
          <span className="text-title1">응답 {responders.length}</span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard
                ?.writeText(`https://duck.st/s/${session.code}`)
                .catch(() => {});
              setCopied(true);
            }}
            className="ml-auto inline-flex items-center gap-1 rounded-btn bg-paper px-3 py-2 text-caption1 text-grey-600"
          >
            {copied ? <CheckCircle2 size={13} /> : <Copy size={13} />}
            {copied ? "복사됨" : "링크 복사"}
          </button>
          <button
            type="button"
            onClick={toggleClose}
            className="inline-flex items-center gap-1 rounded-btn bg-paper px-3 py-2 text-caption1 text-grey-600"
          >
            <Lock size={13} />
            {session.closed ? "다시 열기" : "마감하기"}
          </button>
        </div>

        <div className="mt-3 flex flex-col gap-1.5 rounded-card border border-line p-3">
          {!mine ? (
            <Link
              to="/r/$code"
              params={{ code: session.code }}
              className="flex items-center gap-2.5 rounded-btn border-[1.5px] border-dashed border-grey-200 px-3 py-2.5"
            >
              <span
                className="flex size-8 items-center justify-center rounded-full text-caption1 text-white"
                style={{
                  backgroundColor: "#e9ecef",
                  backgroundImage: `url(${DEFAULT_AVATAR})`,
                  backgroundPosition: "center",
                  backgroundSize: "cover",
                }}
              />
              <span className="text-title4">내 응답</span>
              <span className="ml-auto inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-caption1 text-white">
                <PenLine size={12} />
                작성하기
              </span>
            </Link>
          ) : null}
          {responders.map((r, i) => (
            <div
              key={`${r.name}-${i}`}
              className="flex items-center gap-2.5 px-1 py-1.5"
            >
              <span
                className="flex size-8 items-center justify-center rounded-full text-caption1 text-white"
                style={{
                  backgroundColor: "#e9ecef",
                  backgroundImage: `url(${r.avatar || DEFAULT_AVATAR})`,
                  backgroundPosition: "center",
                  backgroundSize: "cover",
                }}
              />
              <span className="text-title4">{r.name}</span>
              <span className="ml-auto text-caption2 text-sub">
                {timeAgo(r.at)}
              </span>
              <span className="text-caption1 text-brand">수정 ›</span>
            </div>
          ))}
        </div>

        {responders.length ? (
          <>
            <div className="mt-5 text-caption1 tracking-wide text-sub">
              취합 미리보기
            </div>
            <div className="mt-2">
              <TemplateMultiCanvas
                doc={editorDoc}
                template={responseTemplate}
                responses={responders}
                renderScale={1}
                fitToWidth
              />
            </div>
          </>
        ) : (
          <div className="mt-5 rounded-card border border-dashed border-line p-8 text-center">
            <div className="text-title3 text-sub">아직 모인 응답이 없어요</div>
            <p className="mt-1 text-body4 text-sub">
              다인용 링크를 공유하면 응답이 여기에 쌓입니다.
            </p>
          </div>
        )}
      </div>

      {editing ? (
        <EditSheet
          session={session}
          responder={editing.responder}
          qn={editing.qn}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </Page>
  );
}

function EditSheet({
  session,
  responder,
  qn,
  onClose,
}: {
  session: MockSession;
  responder: string;
  qn: number;
  onClose: () => void;
}) {
  const template = getTemplate(session.templateId);
  const q = template?.questions.find((item) => item.n === qn);
  if (!q) return null;
  const stored = session.responses.find((r) => r.name === responder);
  const answer: MockAnswer | undefined = stored?.answers[qn];

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[rgba(15,20,30,0.45)] md:items-center"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 md:rounded-3xl">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line md:hidden" />
        <div className="flex items-center gap-2">
          <span className="text-caption1 text-brand">Q{q.n}</span>
          <span className="text-title1">{q.label}</span>
          <span className="ml-auto rounded-full bg-paper px-2.5 py-0.5 text-caption1 text-muted">
            {responder}의 응답
          </span>
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-btn border border-brand bg-brand-50 p-2.5">
          <span
            className="size-10 shrink-0 rounded-lg"
            style={
              answer?.kind === "img"
                ? { background: `url(${answer.v}) center/cover` }
                : {
                    background:
                      GRADS[(answer?.kind === "label" && answer.g) || "g6"],
                  }
            }
          />
          <div className="min-w-0">
            <div className="truncate text-title3">
              {answer?.kind === "label" && answer.v
                ? answer.v
                : answer?.kind === "empty"
                  ? "텅 (선택 안 함)"
                  : "첨부된 응답"}
            </div>
            <div className="text-caption2 text-sub">
              {responder}가 고른 응답
            </div>
          </div>
        </div>
        <button
          type="button"
          className="mt-3 w-full rounded-btn bg-paper py-2.5 text-title3 text-grey-600"
        >
          다른 응답으로 바꾸기 (목업)
        </button>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            className="flex-1 rounded-btn bg-paper py-2.5 text-title3 text-grey-600"
          >
            칸 비우기
          </button>
          <button
            type="button"
            className="flex-1 rounded-btn bg-paper py-2.5 text-title3 text-destructive"
          >
            응답 삭제
          </button>
        </div>
        <CtaButton variant="active" onClick={onClose} className="mt-3">
          닫기
        </CtaButton>
      </div>
    </div>
  );
}
