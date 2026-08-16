import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Camera, CheckCircle2, Plus, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_AVATAR,
  GRADS,
  ThumbGrid,
  getSessionAsync,
  getTemplate,
  saveSessionAsync,
} from "#/features/mock/mock";
import type {
  MockAnswer,
  MockSession,
  MockTemplate,
} from "#/features/mock/mock";
import { CtaButton } from "#/features/ui/ds";
import { JourneyForm, type JourneyItem } from "#/features/mock/journey";
import { TemplateCanvas as EditorTemplateCanvas } from "#/features/mock/templateCanvas";
import {
  AppHeader,
  BackButton,
  Card,
  Page,
  SectionLabel,
} from "#/features/ui/shell";

export const Route = createFileRoute("/r/$code")({ component: Respond });

type ItunesTrack = {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  artworkUrl100?: string;
};

type EditorQuestionBlock = {
  type?: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  order?: number;
  source?: MockTemplate["questions"][number]["src"];
  ratio?: string;
  fill?: string;
  radius?: number;
  border?: { on?: boolean; color?: string; width?: number };
  label?: {
    on?: boolean;
    text?: string;
    pos?: string;
    size?: number;
    color?: string;
    gap?: number;
  };
  options?: Array<{ label?: string; img?: string | null }>;
};

type EditorDoc = {
  w?: number;
  h?: number;
  bg?: string;
  bgType?: "solid" | "gradient" | "image";
  bgGrad?: { from?: string; to?: string; angle?: number };
  bgImg?: string | null;
  title?: string;
  blocks?: Array<
    | EditorQuestionBlock
    | {
        type?: string;
        x?: number;
        y?: number;
        w?: number;
        h?: number;
        text?: string;
        tsize?: number;
        tweight?: number;
        tcolor?: string;
        talign?: "left" | "center" | "right";
      }
  >;
};

function youtubeThumbnail(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;
  const direct = raw.match(/^[a-zA-Z0-9_-]{11}$/)?.[0];
  if (direct) return `https://img.youtube.com/vi/${direct}/hqdefault.jpg`;

  try {
    const url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    const host = url.hostname.replace(/^www\./, "");
    const id =
      host === "youtu.be"
        ? url.pathname.split("/").filter(Boolean)[0]
        : url.searchParams.get("v") ||
          url.pathname.match(/\/(?:shorts|embed)\/([^/?#]+)/)?.[1];
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
  } catch {
    return null;
  }
}

function optionLabel(
  option: NonNullable<MockTemplate["questions"][number]["options"]>[number],
) {
  return typeof option === "string" ? option : option.label;
}

function optionImage(
  option: NonNullable<MockTemplate["questions"][number]["options"]>[number],
) {
  return typeof option === "string" ? null : option.img;
}

function loadEditorDoc(): EditorDoc | null {
  try {
    const parsed = JSON.parse(
      localStorage.getItem("ducktility-editor-mock-v4") || "null",
    ) as EditorDoc | null;
    return parsed?.blocks?.length ? parsed : null;
  } catch {
    return null;
  }
}

function templateFromEditorDoc(
  doc: EditorDoc | null,
  fallback: MockTemplate,
): MockTemplate {
  const questionBlocks = (doc?.blocks || []).filter(
    (block): block is EditorQuestionBlock => block.type === "question",
  );
  if (!questionBlocks.length) return fallback;

  const questions = questionBlocks.map((block, i) => ({
    n: block.order ?? i + 1,
    label: block.label?.text || fallback.questions[i]?.label || `Q${i + 1}`,
    src: block.source || fallback.questions[i]?.src || "upload",
    ratio: block.ratio || fallback.questions[i]?.ratio || "1:1",
    options: block.options?.map((option) => ({
      label: option.label || "",
      img: option.img,
    })),
  }));

  return { ...fallback, title: doc?.title || fallback.title, questions };
}

function Respond() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<MockSession | null | undefined>(
    undefined,
  );
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, MockAnswer>>({});
  const [journeyItems, setJourneyItems] = useState<Array<JourneyItem>>([
    { id: "1", name: "", imageUrl: null },
  ]);
  const [journeyDestination, setJourneyDestination] = useState<JourneyItem>({
    id: "dest",
    name: "",
    imageUrl: null,
  });
  const [editorDoc, setEditorDoc] = useState<EditorDoc | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<
    MockTemplate["questions"][number] | null
  >(null);
  const [done, setDone] = useState(false);
  const avatarRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void getSessionAsync(code).then(setSession);
    setEditorDoc(loadEditorDoc());
  }, [code]);

  if (session === undefined) return null;
  if (session === null) return <NotFound />;

  const template = getTemplate(session.templateId);
  if (!template) return <NotFound />;
  if (session.closed) return <Closed session={session} template={template} />;
  const responseTemplate = templateFromEditorDoc(editorDoc, template);

  const solo = session.mode === "single";
  const answered = Object.keys(answers).length;
  const canSubmitJourney = journeyItems.some(
    (item) => item.name.trim() && item.imageUrl,
  );

  const setAnswer = (n: number, a: MockAnswer | null) =>
    setAnswers((cur) => {
      const next = { ...cur };
      if (a) next[n] = a;
      else delete next[n];
      return next;
    });

  const submit = async () => {
    const updated: MockSession = {
      ...session,
      responses: [
        ...session.responses,
        {
          name: solo ? "나" : nickname.trim() || "익명",
          avatar,
          at: Date.now(),
          answers,
        },
      ],
    };
    await saveSessionAsync(updated);
    setSession(updated);
    if (solo) navigate({ to: "/result/$code", params: { code } });
    else setDone(true);
  };

  const submitJourney = async () => {
    const filledItems = journeyItems
      .filter((item) => item.name.trim() && item.imageUrl)
      .map((item) => ({ name: item.name.trim(), imageUrl: item.imageUrl! }));
    if (!filledItems.length) return;
    const destination =
      journeyDestination.name.trim() && journeyDestination.imageUrl
        ? {
            name: journeyDestination.name.trim(),
            imageUrl: journeyDestination.imageUrl,
          }
        : null;
    const updated: MockSession = {
      ...session,
      responses: [
        ...session.responses,
        {
          name: solo ? "나" : nickname.trim() || "익명",
          avatar,
          at: Date.now(),
          answers: {},
          journey: { items: filledItems, destination },
        },
      ],
    };
    await saveSessionAsync(updated);
    setSession(updated);
    if (solo) navigate({ to: "/result/$code", params: { code } });
    else setDone(true);
  };

  if (template.kind === "journey") {
    if (done) {
      return (
        <Page
          header={
            <AppHeader back={<BackButton to="/" />} title={session.title} />
          }
        >
          <div className="mx-auto max-w-xl py-10 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-ok-50 text-heading2 text-ok">
              ✓
            </div>
            <h1 className="mt-4 text-heading4">여정을 남겼어요</h1>
            <p className="mt-1 text-sm font-medium leading-6 text-muted">
              다인용 링크의 취합 결과에 반영됩니다.
            </p>
            <button
              type="button"
              onClick={() => setDone(false)}
              className="mt-5 inline-flex w-full justify-center rounded-btn border border-line py-3 text-title3 text-grey-600"
            >
              내 여정 수정하기
            </button>
          </div>
        </Page>
      );
    }

    return (
      <Page
        header={
          <AppHeader back={<BackButton to="/" />} title="여정 차트 만들기" />
        }
        aside={
          <Card className="flex flex-col gap-3">
            <SectionLabel>진행 상황</SectionLabel>
            <div className="text-caption2 text-sub">
              거쳐 간 최애를 1명 이상 입력하면 완성할 수 있어요
            </div>
            <CtaButton
              onClick={submitJourney}
              variant={canSubmitJourney ? "point" : "unactive"}
              disabled={!canSubmitJourney}
              className="max-md:hidden"
            >
              완료
            </CtaButton>
          </Card>
        }
      >
        <JourneyForm
          profile={
            solo
              ? undefined
              : {
                  name: nickname,
                  imageUrl: avatar,
                }
          }
          items={journeyItems}
          destination={journeyDestination}
          canSubmit={canSubmitJourney}
          onProfileName={setNickname}
          onProfileImage={setAvatar}
          onAddItem={() =>
            setJourneyItems((items) => [
              ...items,
              { id: String(Date.now()), name: "", imageUrl: null },
            ])
          }
          onRemoveItem={(id) =>
            setJourneyItems((items) => items.filter((item) => item.id !== id))
          }
          onItemName={(id, value) =>
            setJourneyItems((items) =>
              items.map((item) =>
                item.id === id ? { ...item, name: value } : item,
              ),
            )
          }
          onItemImage={(id, value) =>
            setJourneyItems((items) =>
              items.map((item) =>
                item.id === id ? { ...item, imageUrl: value } : item,
              ),
            )
          }
          onDestinationName={(value) =>
            setJourneyDestination((item) => ({ ...item, name: value }))
          }
          onDestinationImage={(value) =>
            setJourneyDestination((item) => ({ ...item, imageUrl: value }))
          }
          onSubmit={submitJourney}
        />
      </Page>
    );
  }

  if (done) {
    return (
      <Page
        header={
          <AppHeader back={<BackButton to="/" />} title={session.title} />
        }
      >
        <div className="mx-auto max-w-xl py-6 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-ok-50 text-heading2 text-ok">
            ✓
          </div>
          <h1 className="mt-4 text-heading4">응답을 남겼어요!</h1>
          <p className="mt-1 text-sm font-medium leading-6 text-muted">
            응답은 총대만 볼 수 있어요
            <br />
            마감 전까지 이 기기에서 수정할 수 있어요
          </p>
          <div className="mt-5 rounded-card border border-line p-3 text-left">
            <div className="mb-2 text-caption1 tracking-wide text-sub">
              내 응답
            </div>
            <EditorTemplateCanvas
              doc={editorDoc}
              template={responseTemplate}
              answers={answers}
            />
          </div>
          <button
            type="button"
            onClick={() => setDone(false)}
            className="mt-4 w-full rounded-btn bg-paper py-3 text-title3 text-grey-600"
          >
            내 응답 수정하기
          </button>
          <Link
            to="/t/$id"
            params={{ id: template.id }}
            className="mt-2 inline-flex w-full justify-center rounded-btn border border-line py-3 text-title3 text-grey-600"
          >
            ＋ 이 양식으로 나도 만들기
          </Link>
        </div>
      </Page>
    );
  }

  return (
    <Page
      header={
        <AppHeader
          back={<BackButton to="/" />}
          title={session.title}
          right={
            <span className="ml-auto rounded-full bg-paper px-3 py-1 text-caption1 text-grey-600">
              {answered}/{responseTemplate.questions.length} 문항
            </span>
          }
        />
      }
      aside={
        <Card className="flex flex-col gap-3">
          <SectionLabel>진행 상황</SectionLabel>
          <div className="h-1.5 overflow-hidden rounded-full bg-paper">
            <div
              className="h-full rounded-full bg-brand transition-[width]"
              style={{
                width: `${(answered / responseTemplate.questions.length) * 100}%`,
              }}
            />
          </div>
          <div className="text-caption2 text-sub">
            {answered}/{responseTemplate.questions.length} 문항 · 빈 칸이 있어도
            완성할 수 있어요
          </div>
          <CtaButton onClick={submit} className="max-md:hidden">
            {solo ? "표 완성하기" : "응답 남기기"}
          </CtaButton>
          <div className="hidden text-center text-caption2 text-sub md:block">
            {solo
              ? "작성 중인 내용은 이 기기에 자동 저장돼요"
              : "응답은 총대만 볼 수 있어요"}
          </div>
        </Card>
      }
    >
      <div className="mx-auto flex w-full max-w-md flex-col gap-5 pb-24 md:pb-0">
        {!solo ? (
          <>
            <div className="border-b border-line pb-4">
              <h1 className="text-heading4">취향표를 채워주세요</h1>
              <p className="mt-1 text-body4 text-muted">
                {session.title} ·{" "}
                <span className="rounded-full bg-ok-50 px-2 py-0.5 text-caption1 text-ok">
                  모집 중
                </span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => avatarRef.current?.click()}
                className="relative shrink-0"
                aria-label="프로필 사진 업로드"
              >
                <span
                  className="flex size-14 items-center justify-center rounded-full text-title1 text-white"
                  style={{
                    backgroundColor: "#e9ecef",
                    backgroundImage: `url(${avatar || DEFAULT_AVATAR})`,
                    backgroundPosition: "center",
                    backgroundSize: "cover",
                  }}
                />
                <span className="absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full border border-line bg-white text-grey-600">
                  <Camera size={11} />
                </span>
              </button>
              <div className="min-w-0 flex-1">
                <div className="text-caption1 tracking-wide text-sub">
                  표에 표시될 닉네임
                </div>
                <input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="두리"
                  className="mt-1 w-full rounded-btn bg-paper px-3.5 py-2.5 text-body3 outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
              <input
                ref={avatarRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const rd = new FileReader();
                  rd.onload = () => setAvatar(rd.result as string);
                  rd.readAsDataURL(f);
                }}
              />
            </div>
          </>
        ) : (
          <div className="border-b border-line pb-4">
            <h1 className="text-heading4">취향표를 채워주세요</h1>
            <p className="mt-1 text-body4 text-muted">
              빈 칸이 있어도 완성할 수 있어요
            </p>
          </div>
        )}

        <ResponseBoard
          template={template}
          editorDoc={editorDoc}
          answers={answers}
          onSelect={setActiveQuestion}
        />
      </div>

      {activeQuestion ? (
        <AnswerSheet
          q={activeQuestion}
          answer={answers[activeQuestion.n]}
          onChange={(answer) => setAnswer(activeQuestion.n, answer)}
          onClose={() => setActiveQuestion(null)}
        />
      ) : null}

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-white/95 backdrop-blur md:hidden">
        <div className="mx-auto max-w-lg px-4 py-3">
          <CtaButton onClick={submit}>
            {solo ? "표 완성하기" : "응답 남기기"}
          </CtaButton>
          <div className="mt-1.5 text-center text-caption2 text-sub">
            {solo
              ? "작성 중인 내용은 이 기기에 자동 저장돼요"
              : "응답은 총대만 볼 수 있어요"}
          </div>
        </div>
      </div>
    </Page>
  );
}

function ResponseBoard({
  template,
  editorDoc,
  answers,
  onSelect,
}: {
  template: MockTemplate;
  editorDoc: EditorDoc | null;
  answers: Record<number, MockAnswer | undefined>;
  onSelect: (q: MockTemplate["questions"][number]) => void;
}) {
  return (
    <EditorTemplateCanvas
      doc={editorDoc}
      template={template}
      answers={answers}
      interactive
      onSelect={onSelect}
    />
  );
}

function AnswerSheet({
  q,
  answer,
  onChange,
  onClose,
}: {
  q: MockTemplate["questions"][number];
  answer?: MockAnswer;
  onChange: (a: MockAnswer | null) => void;
  onClose: () => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState(
    q.src === "music" && answer?.kind === "label" ? answer.v : "",
  );
  const [musicResults, setMusicResults] = useState<Array<ItunesTrack>>([]);
  const [musicStatus, setMusicStatus] = useState<
    "idle" | "loading" | "done" | "error"
  >("idle");

  useEffect(() => {
    if (q.src !== "music") return;
    const term = query.trim();
    if (term.length < 2) {
      setMusicResults([]);
      setMusicStatus("idle");
      return;
    }

    const controller = new AbortController();
    setMusicStatus("loading");
    const params = new URLSearchParams({
      term,
      country: "KR",
      media: "music",
      entity: "song",
      limit: "12",
    });

    fetch(`https://itunes.apple.com/search?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error("iTunes search failed");
        return res.json() as Promise<{ results?: Array<ItunesTrack> }>;
      })
      .then((data) => {
        setMusicResults(data.results ?? []);
        setMusicStatus("done");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        setMusicResults([]);
        setMusicStatus("error");
      });

    return () => controller.abort();
  }, [q.src, query]);

  const selectEmpty = () => {
    onChange(answer?.kind === "empty" ? null : { kind: "empty" });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[rgba(15,20,30,0.45)] md:items-center"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <section className="max-h-[86vh] w-full max-w-md overflow-y-auto rounded-t-sheet bg-white p-4 md:rounded-sheet">
        <div className="flex h-10 items-center">
          <button
            type="button"
            onClick={onClose}
            className="pressable flex size-9 items-center justify-center rounded-full text-grey-600 hover:bg-paper"
            aria-label="닫기"
          >
            <X size={18} />
          </button>
          <h2 className="min-w-0 flex-1 truncate text-center text-title2">
            {q.label}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="pressable flex size-9 items-center justify-center rounded-full text-caption1 text-brand hover:bg-paper"
          >
            완료
          </button>
        </div>

        <div className="mt-4">
          <EmptyChoiceTile
            selected={answer?.kind === "empty"}
            onClick={selectEmpty}
          />
        </div>

        {q.src === "upload" ? (
          <>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-4 block aspect-square w-full overflow-hidden rounded-thumb bg-paper"
            >
              {answer?.kind === "img" ? (
                <span
                  className="relative block h-full w-full"
                  style={{ background: `url(${answer.v}) center/cover` }}
                >
                  <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-caption3 text-grey-600">
                    첨부됨 · 다시 선택
                  </span>
                </span>
              ) : (
                <span className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-thumb border-[1.5px] border-dashed border-grey-200 text-caption1 text-sub">
                  <Plus size={28} strokeWidth={1.5} />
                  사진 선택
                </span>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const rd = new FileReader();
                rd.onload = () =>
                  onChange({ kind: "img", v: rd.result as string });
                rd.readAsDataURL(f);
                e.target.value = "";
              }}
            />
          </>
        ) : null}

        {q.src === "options" ? (
          <div className="mt-4 grid grid-cols-3 gap-x-3 gap-y-5">
            {q.options?.map((option, i) => {
              const label = optionLabel(option);
              const img = optionImage(option);
              const selected = answer?.kind === "label" && answer.v === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() =>
                    onChange(
                      selected
                        ? null
                        : {
                            kind: "label",
                            v: label,
                            img: img ?? undefined,
                            g: `g${(i % 6) + 1}`,
                          },
                    )
                  }
                  className="pressable flex min-w-0 flex-col items-center gap-2"
                >
                  <span
                    className="relative aspect-square w-full overflow-hidden rounded-thumb"
                    style={
                      img
                        ? {
                            backgroundImage: `url(${img})`,
                            backgroundPosition: "center",
                            backgroundSize: "cover",
                          }
                        : { background: GRADS[`g${(i % 6) + 1}`] }
                    }
                  >
                    {selected ? (
                      <span className="absolute inset-0 rounded-thumb border-[3px] border-brand" />
                    ) : null}
                  </span>
                  <span
                    className={`max-w-full truncate text-center ${
                      selected ? "text-title4 text-brand" : "text-body4"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {q.src === "music" ? (
          <>
            <div className="mt-4 flex items-center gap-2 rounded-btn bg-paper px-3.5 py-2.5 text-body3">
              <Search size={15} className="text-sub" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="곡 이름으로 검색"
                className="w-full bg-transparent outline-none placeholder:text-sub"
              />
            </div>
            <div className="mt-3 space-y-2">
              {musicStatus === "loading" ? (
                <div className="rounded-btn bg-paper px-4 py-3 text-body4 text-sub">
                  검색 중
                </div>
              ) : null}
              {musicStatus === "error" ? (
                <div className="rounded-btn bg-paper px-4 py-3 text-body4 text-sub">
                  음악 검색을 불러오지 못했어요
                </div>
              ) : null}
              {musicStatus === "done" && musicResults.length === 0 ? (
                <div className="rounded-btn bg-paper px-4 py-3 text-body4 text-sub">
                  검색 결과가 없어요
                </div>
              ) : null}
              {musicResults.map((track) => {
                const artwork = track.artworkUrl100?.replace(
                  "100x100bb",
                  "300x300bb",
                );
                const selected =
                  answer?.kind === "label" &&
                  answer.sourceId === String(track.trackId);
                return (
                  <button
                    key={track.trackId}
                    type="button"
                    onClick={() =>
                      onChange(
                        selected
                          ? null
                          : {
                              kind: "label",
                              v: track.trackName,
                              subtitle: track.artistName,
                              img: artwork,
                              sourceId: String(track.trackId),
                              g: "g2",
                            },
                      )
                    }
                    className={`mt-2 flex w-full items-center gap-2.5 rounded-btn border p-2 text-left ${
                      selected ? "border-brand bg-brand-50" : "border-line"
                    }`}
                  >
                    <span
                      className="size-9 shrink-0 rounded-lg"
                      style={
                        artwork
                          ? {
                              backgroundImage: `url(${artwork})`,
                              backgroundPosition: "center",
                              backgroundSize: "cover",
                            }
                          : { background: GRADS.g2 }
                      }
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-title4">
                        {track.trackName}
                      </span>
                      <span className="block text-caption2 text-sub">
                        {track.artistName}
                        {track.collectionName
                          ? ` · ${track.collectionName}`
                          : ""}
                      </span>
                    </span>
                    {selected ? (
                      <CheckCircle2
                        size={16}
                        className="ml-auto shrink-0 text-brand"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </>
        ) : null}

        {q.src === "youtube" ? (
          <>
            <input
              value={answer?.kind === "label" ? answer.v : ""}
              onChange={(e) => {
                const value = e.target.value;
                const img = youtubeThumbnail(value);
                onChange(
                  value
                    ? {
                        kind: "label",
                        v: value,
                        img: img ?? undefined,
                        g: "g2",
                      }
                    : null,
                );
              }}
              placeholder="youtu.be/..."
              className="mt-4 w-full rounded-btn bg-paper px-3.5 py-2.5 text-body3 outline-none focus:ring-2 focus:ring-brand"
            />
            {answer?.kind === "label" && answer.v ? (
              <div
                className="relative mt-2 aspect-video max-w-72 overflow-hidden rounded-thumb bg-paper"
                style={
                  answer.img
                    ? {
                        backgroundImage: `url(${answer.img})`,
                        backgroundPosition: "center",
                        backgroundSize: "cover",
                      }
                    : { background: GRADS.g2 }
                }
              >
                <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-caption3 text-grey-600">
                  {answer.img ? "썸네일 가져옴" : "유튜브 URL을 확인해 주세요"}
                </span>
              </div>
            ) : null}
          </>
        ) : null}

        {q.src === "text" ? (
          <input
            value={answer?.kind === "label" ? answer.v : ""}
            onChange={(e) =>
              onChange(
                e.target.value
                  ? { kind: "label", v: e.target.value, g: "g6" }
                  : null,
              )
            }
            placeholder="자유롭게 적어 주세요"
            className="mt-4 w-full rounded-btn bg-paper px-3.5 py-2.5 text-body3 outline-none focus:ring-2 focus:ring-brand"
          />
        ) : null}
      </section>
    </div>
  );
}

function EmptyChoiceTile({
  selected,
  onClick,
}: {
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pressable flex w-24 flex-col items-center gap-2"
    >
      <span className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-thumb bg-paper">
        <img
          src={DEFAULT_AVATAR}
          alt=""
          className="size-full object-cover opacity-70"
        />
        {selected ? (
          <span className="absolute inset-0 rounded-thumb border-[3px] border-brand" />
        ) : null}
      </span>
      <span
        className={`w-full truncate text-center ${
          selected ? "text-title4 text-brand" : "text-body4"
        }`}
      >
        선택 안 함
      </span>
    </button>
  );
}

function Closed({
  session,
  template,
}: {
  session: MockSession;
  template: MockTemplate;
}) {
  return (
    <Page>
      <div className="mx-auto max-w-xl py-6 text-center">
        <span className="rounded-full bg-paper px-3 py-1 text-caption1 text-sub">
          마감됨
        </span>
        <h1 className="mt-3 text-heading2">{session.title}</h1>
        <p className="mt-1 text-sm font-medium text-muted">
          모집이 끝났어요 — 총대가 완성본을 정리하고 있어요
        </p>
        <div className="mx-auto mt-5 max-w-xs opacity-55">
          <ThumbGrid cells={template.cells.slice(0, 6)} />
        </div>
        <Link
          to="/t/$id"
          params={{ id: template.id }}
          className="mt-5 inline-flex w-full justify-center rounded-btn border border-line py-3 text-title3 text-grey-600"
        >
          ＋ 이 양식으로 나도 만들기
        </Link>
      </div>
    </Page>
  );
}

function NotFound() {
  return (
    <Page>
      <div className="py-20 text-center">
        <div className="text-title1">링크를 찾을 수 없어요</div>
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
