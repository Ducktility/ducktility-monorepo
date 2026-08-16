import { Link, createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CtaButton, SnsIcon } from "#/features/ui/ds";
import {
  JourneyCombineCanvas,
  JourneyResultCanvas,
} from "#/features/mock/journey";
import { getSessionAsync, getTemplate, getUser } from "#/features/mock/mock";
import type { MockSession } from "#/features/mock/mock";
import {
  TemplateCanvas,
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

export const Route = createFileRoute("/result/$code")({ component: Result });

function Result() {
  const { code } = Route.useParams();
  const [session, setSession] = useState<MockSession | null | undefined>(
    undefined,
  );
  const [editorDoc, setEditorDoc] = useState<EditorDoc | null>(null);
  const [saved, setSaved] = useState(false);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const exportRef = useRef<HTMLDivElement | null>(null);
  const user = getUser();

  useEffect(() => {
    void getSessionAsync(code).then(setSession);
    setEditorDoc(loadEditorDoc());
  }, [code]);

  if (session === undefined) return null;
  if (session === null) {
    return (
      <Page>
        <div className="py-20 text-center">
          <div className="text-title1">결과를 찾을 수 없어요</div>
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

  const solo = session.mode === "single";
  const responseTemplate = templateFromEditorDoc(editorDoc, template);
  const latestResponse = session.responses[session.responses.length - 1];
  const resultAnswers = latestResponse?.answers ?? {};
  const journeyData = latestResponse?.journey ?? null;
  const journeyResponses = session.responses.filter(
    (response) => response.journey,
  );
  const isJourney = template.kind === "journey" && solo && journeyData;
  const isJourneyMulti =
    template.kind === "journey" && !solo && journeyResponses.length;
  const isTemplateMulti = template.kind !== "journey" && !solo;
  const exportWidth = isJourneyMulti
    ? 960
    : isTemplateMulti
      ? editorDoc?.multi?.w || 1280
      : editorDoc?.w || 720;
  const exportHeight = editorDoc?.h || 960;

  const saveImage = async () => {
    const target = exportRef.current || canvasRef.current;
    if (!target) return;
    const { toPng } = await import("html-to-image");
    const targetWidth = target.scrollWidth || exportWidth;
    const targetHeight = target.scrollHeight || exportHeight;
    const dataUrl = await toPng(target, {
      cacheBust: true,
      width: targetWidth,
      height: targetHeight,
      canvasWidth: targetWidth * 3,
      canvasHeight: targetHeight * 3,
      pixelRatio: 3,
      style: {
        width: `${targetWidth}px`,
        height: `${targetHeight}px`,
      },
    });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${session.title || "ducktility-result"}.png`;
    a.click();
    setSaved(true);
  };

  return (
    <Page
      header={
        <AppHeader
          back={
            <BackButton
              to={solo ? "/" : "/s/$code"}
              params={{ code: session.code }}
            />
          }
          title={solo ? "완성" : "취합 완성"}
        />
      }
      aside={
        <Card className="flex flex-col gap-2">
          <SectionLabel>내보내기</SectionLabel>
          <CtaButton onClick={saveImage}>
            <Download size={16} />
            {saved ? "저장했어요" : "이미지 저장"}
          </CtaButton>

          {!user ? (
            <div className="mt-1 rounded-btn border border-brand-100 bg-brand-50 p-3.5">
              <div className="text-title4 text-brand-600">
                내 결과를 공유하거나, 프로필에 저장하고 싶다면 로그인이 필요해요
              </div>
              <p className="mt-1 text-body4 text-muted">
                지금 만든 결과는 그대로 두고 로그인 후 저장할 수 있어요
              </p>
              <Link
                to="/login"
                className="pressable-btn mt-3 inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-btn bg-kakao px-4 text-title2 text-grey-900"
              >
                <SnsIcon provider="kakao" />
                로그인하고 저장하기
              </Link>
            </div>
          ) : (
            <div className="grid gap-2">
              <Link
                to="/share/$id"
                params={{ id: session.code }}
                className="inline-flex w-full justify-center rounded-btn bg-paper py-3 text-title3 text-grey-600"
              >
                공유 링크 만들기
              </Link>
              <button
                type="button"
                className="pressable inline-flex w-full justify-center rounded-btn bg-paper py-3 text-title3 text-grey-600"
              >
                대표 취향표로 설정
              </button>
            </div>
          )}

          <Link
            to="/t/$id"
            params={{ id: template.id }}
            className="inline-flex w-full justify-center rounded-btn border border-line py-3 text-title3 text-grey-600"
          >
            이 양식으로 나도 만들기
          </Link>
        </Card>
      }
    >
      <div
        className={`mx-auto w-full ${
          isJourneyMulti || isTemplateMulti ? "max-w-5xl" : "max-w-md"
        }`}
      >
        <div ref={canvasRef}>
          {isJourneyMulti ? (
            <JourneyCombineCanvas
              title={session.title}
              titleAccent={session.titleAccent}
              users={journeyResponses.map((response) => ({
                name: response.name,
                profileImage: response.avatar,
                journey: response.journey!,
              }))}
            />
          ) : isJourney ? (
            <JourneyResultCanvas data={journeyData} title="나의 덕질 여정" />
          ) : isTemplateMulti ? (
            <div>
              <TemplateMultiCanvas
                doc={editorDoc}
                template={responseTemplate}
                responses={session.responses}
                renderScale={1}
                fitToWidth
              />
            </div>
          ) : (
            <TemplateCanvas
              doc={editorDoc}
              template={responseTemplate}
              answers={resultAnswers}
            />
          )}
        </div>
        <div
          aria-hidden
          className="pointer-events-none fixed -left-[10000px] top-0 bg-white"
          style={{
            width: isTemplateMulti ? "max-content" : exportWidth,
            height: isJourneyMulti || isTemplateMulti ? "auto" : exportHeight,
          }}
        >
          <div
            ref={exportRef}
            style={{
              width: isTemplateMulti ? "max-content" : exportWidth,
              height: isJourneyMulti || isTemplateMulti ? "auto" : exportHeight,
            }}
          >
            {isJourneyMulti ? (
              <JourneyCombineCanvas
                title={session.title}
                titleAccent={session.titleAccent}
                users={journeyResponses.map((response) => ({
                  name: response.name,
                  profileImage: response.avatar,
                  journey: response.journey!,
                }))}
              />
            ) : isJourney ? (
              <JourneyResultCanvas data={journeyData} title="나의 덕질 여정" />
            ) : isTemplateMulti ? (
              <TemplateMultiCanvas
                doc={editorDoc}
                template={responseTemplate}
                responses={session.responses}
                renderScale={1}
              />
            ) : (
              <TemplateCanvas
                doc={editorDoc}
                template={responseTemplate}
                answers={resultAnswers}
                renderScale={1}
              />
            )}
          </div>
        </div>
      </div>
    </Page>
  );
}
