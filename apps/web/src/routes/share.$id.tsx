import { Link, createFileRoute } from "@tanstack/react-router";
import { Flag } from "lucide-react";
import { useEffect, useState } from "react";
import { ctaClass } from "#/features/ui/ds";
import {
  AnswerGrid,
  Credit,
  GRADS,
  getSessionAsync,
  getTemplate,
} from "#/features/mock/mock";
import type { MockSession } from "#/features/mock/mock";
import { AppHeader, Card, Page, SectionLabel } from "#/features/ui/shell";

export const Route = createFileRoute("/share/$id")({ component: SharePage });

function SharePage() {
  const { id } = Route.useParams();
  const [session, setSession] = useState<MockSession | null | undefined>(
    undefined,
  );

  useEffect(() => {
    void getSessionAsync(id).then(setSession);
  }, [id]);

  if (session === undefined) return null;

  const template = session
    ? getTemplate(session.templateId)
    : getTemplate("official-basic");
  if (!template) return null;
  const mine = session?.responses[session.responses.length - 1];

  return (
    <Page
      header={<AppHeader />}
      aside={
        <Card className="flex flex-col gap-2">
          <SectionLabel>이 표가 마음에 든다면</SectionLabel>
          <Link to="/t/$id" params={{ id: template.id }} className={ctaClass()}>
            ＋ 이 양식으로 나도 만들기
          </Link>
          <Link
            to="/"
            className="inline-flex w-full justify-center rounded-btn bg-paper py-3 text-title3 text-grey-600"
          >
            템플릿 구경하기
          </Link>
          <div className="mt-1 flex items-center justify-center gap-1 text-caption2 text-sub">
            <Flag size={11} />
            문제가 있는 콘텐츠 신고
          </div>
        </Card>
      }
    >
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center gap-2.5">
          <span
            className="flex size-9 items-center justify-center rounded-full text-title3 text-white"
            style={{ background: GRADS.g2 }}
          >
            나
          </span>
          <div>
            <div className="text-title3">@nabi_04 님의 취향표</div>
            <div className="text-caption2 text-sub">
              {new Date(session?.createdAt ?? Date.now()).toLocaleDateString(
                "ko-KR",
              )}{" "}
              기준
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-card border border-hl-200 bg-hl-50 p-4 shadow-[0_4px_14px_rgba(0,0,0,0.08)]">
          <div className="mb-3 text-title3">
            {session?.title ?? template.title}
          </div>
          {mine ? (
            <AnswerGrid template={template} answers={mine.answers} />
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {template.cells.map((g, i) => (
                <span
                  key={i}
                  className="rounded-lg"
                  style={{ aspectRatio: "1/1", background: GRADS[g] }}
                />
              ))}
            </div>
          )}
          <div className="mt-3">
            <Credit by={template.by} />
          </div>
        </div>
      </div>
    </Page>
  );
}
