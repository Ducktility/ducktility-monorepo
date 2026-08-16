import { Link, createFileRoute } from "@tanstack/react-router";
import { Check, Copy, Eye, Plus } from "lucide-react";
import {
  useRef,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { CtaButton, InputField, ctaClass } from "#/features/ui/ds";
import { AppHeader, Page, PageTitle } from "#/features/ui/shell";

export const Route = createFileRoute("/publish")({
  component: PublishTemplate,
});

type Visibility = "public" | "unlisted" | "private";

type EditorDoc = {
  title?: string;
  bg?: string;
  publish?: {
    title?: string;
    description?: string;
    tags?: Array<string>;
    visibility?: Visibility;
    thumbnailImage?: string | null;
  };
  blocks?: Array<{ type?: string }>;
};

const STORAGE_KEY = "ducktility-editor-mock-v4";
const PUBLISHED_KEY = "ducktility-published-templates";

function PublishTemplate() {
  const [doc, setDoc] = useState<EditorDoc | null>(null);
  const [title, setTitle] = useState("2026 하반기 ___ 취향표");
  const [description, setDescription] = useState(
    "멤버·장르 상관없이 빈칸만 채우면 되는 양식이에요",
  );
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState(["라이즈", "하반기결산"]);
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [thumbnailImage, setThumbnailImage] = useState<string | null>(null);
  const [publishedCode, setPublishedCode] = useState<string | null>(null);
  const thumbnailRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const parsed = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "null",
      ) as EditorDoc | null;
      if (!parsed) return;
      setDoc(parsed);
      setTitle(parsed.publish?.title || parsed.title || title);
      setDescription(parsed.publish?.description || description);
      setTags(parsed.publish?.tags?.length ? parsed.publish.tags : tags);
      setVisibility(parsed.publish?.visibility || "public");
      setThumbnailImage(parsed.publish?.thumbnailImage || null);
    } catch {
      setDoc(null);
    }
  }, []);

  const questions = useMemo(
    () => (doc?.blocks || []).filter((block) => block.type === "question"),
    [doc],
  );

  const addTag = () => {
    const next = tagInput.replace(/^#+/, "").trim();
    if (next && !tags.includes(next)) setTags((current) => [...current, next]);
    setTagInput("");
  };

  const persistDraft = () => {
    const nextDoc = {
      ...(doc || {}),
      title,
      publish: {
        title,
        description,
        tags,
        visibility,
        credit: true,
        thumbnailImage,
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextDoc));
    setDoc(nextDoc);
    return nextDoc;
  };

  const publish = () => {
    const nextDoc = persistDraft();
    const code = `tpl-${Math.random().toString(36).slice(2, 8)}`;
    const previous = JSON.parse(localStorage.getItem(PUBLISHED_KEY) || "[]");
    localStorage.setItem(
      PUBLISHED_KEY,
      JSON.stringify([
        {
          code,
          title,
          description,
          tags,
          visibility,
          credit: true,
          thumbnailImage,
          questionCount: questions.length,
          document: nextDoc,
          publishedAt: new Date().toISOString(),
        },
        ...previous,
      ]),
    );
    setPublishedCode(code);
  };

  const onThumbnailFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setThumbnailImage(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  if (publishedCode) {
    return (
      <Page header={<AppHeader title="게시 완료" />} footer={false}>
        <PublishedState code={publishedCode} visibility={visibility} />
      </Page>
    );
  }

  return (
    <Page
      header={
        <AppHeader
          title="게시하기"
          right={
            <span className="ml-auto text-caption2 text-sub">
              {questions.length || 9}문항
            </span>
          }
        />
      }
      aside={
        <PublishAside
          title={title}
          description={description}
          tags={tags}
          thumbnailImage={thumbnailImage}
          onThumbnailClick={() => thumbnailRef.current?.click()}
          onThumbnailRemove={() => setThumbnailImage(null)}
          onPublish={publish}
        />
      }
    >
      <PageTitle
        title="공개 정보를 확인해요"
        desc="에디터에서 만든 캔버스를 기준으로 갤러리와 공유 링크에 표시됩니다."
      />

      <section className="mt-6 max-w-xl">
        <PublishField
          label="제목"
          description="갤러리 카드와 공유 화면에 표시됩니다."
        >
          <InputField
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="템플릿 제목"
          />
        </PublishField>

        <PublishField
          label="설명"
          description="어떤 사람들이 어떤 방식으로 쓰면 좋은지 짧게 적어주세요."
        >
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full resize-none rounded-field border border-transparent bg-paper px-4 py-3 text-body3 text-grey-900 outline-none placeholder:text-grey-400 focus:border-brand"
          />
        </PublishField>

        <PublishField
          label="해시태그"
          description="검색과 분류에 사용할 태그입니다. Enter 또는 쉼표로 추가합니다."
        >
          <TagInput
            tags={tags}
            tagInput={tagInput}
            setTags={setTags}
            setTagInput={setTagInput}
            addTag={addTag}
          />
        </PublishField>

        <PublishField
          label="공개 범위"
          description="게시 후에도 내 보관함에서 변경할 수 있습니다."
        >
          <div className="space-y-2">
            <VisibilityRow
              active={visibility === "public"}
              title="전체 공개"
              description="갤러리와 검색에 노출"
              onClick={() => setVisibility("public")}
            />
            <VisibilityRow
              active={visibility === "unlisted"}
              title="링크 공개"
              description="링크를 아는 사람만 접근"
              onClick={() => setVisibility("unlisted")}
            />
            <VisibilityRow
              active={visibility === "private"}
              title="비공개"
              description="나만 볼 수 있게 저장"
              onClick={() => setVisibility("private")}
            />
          </div>
        </PublishField>

        <CtaButton onClick={publish} className="mt-6 lg:hidden">
          게시하기
        </CtaButton>
        <input
          ref={thumbnailRef}
          type="file"
          accept="image/*"
          hidden
          onChange={onThumbnailFile}
        />
      </section>
    </Page>
  );
}

function PublishAside({
  title,
  description,
  tags,
  thumbnailImage,
  onThumbnailClick,
  onThumbnailRemove,
  onPublish,
}: {
  title: string;
  description: string;
  tags: Array<string>;
  thumbnailImage: string | null;
  onThumbnailClick: () => void;
  onThumbnailRemove: () => void;
  onPublish: () => void;
}) {
  return (
    <section className="border-t border-line pt-5 lg:border-t-0 lg:pt-0">
      <div className="text-caption1 text-sub">썸네일 이미지</div>
      <div className="mt-3">
        {thumbnailImage ? (
          <img
            src={thumbnailImage}
            alt="첨부한 썸네일"
            className="aspect-[4/5] w-full max-w-56 rounded-thumb border border-line bg-white object-cover"
          />
        ) : (
          <div className="rounded-field bg-paper px-4 py-5">
            <div className="text-title4 text-grey-600">
              첨부한 이미지가 없어요
            </div>
            <p className="mt-1 text-body4 text-sub">
              갤러리에는 응답 전 기본 템플릿이 표시됩니다.
            </p>
          </div>
        )}
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onThumbnailClick}
          className="pressable flex-1 rounded-btn bg-paper px-3 py-2 text-title4 text-grey-600 hover:bg-line"
        >
          {thumbnailImage ? "이미지 변경" : "이미지 첨부"}
        </button>
        {thumbnailImage ? (
          <button
            type="button"
            onClick={onThumbnailRemove}
            className="pressable rounded-btn px-3 py-2 text-title4 text-sub hover:bg-paper"
          >
            제거
          </button>
        ) : null}
      </div>
      <div className="mt-4 border-t border-line pt-4">
        <h2 className="line-clamp-2 text-title2 text-grey-700">{title}</h2>
        <p className="mt-1 line-clamp-2 text-body4 text-muted">{description}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-paper px-2.5 py-1 text-caption2 text-grey-600"
            >
              #{tag}
            </span>
          ))}
        </div>
        <p className="mt-3 text-caption2 text-sub">
          template by @moonrise_psd · ducktility
        </p>
      </div>
      <CtaButton onClick={onPublish} className="mt-5 hidden lg:inline-flex">
        게시하기
      </CtaButton>
    </section>
  );
}

function PublishField({
  label,
  description,
  children,
}: {
  label: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-5 first:mt-0">
      <label className="block text-title3 text-grey-700">{label}</label>
      <p className="mt-1 text-body4 text-sub">{description}</p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function TagInput({
  tags,
  tagInput,
  setTags,
  setTagInput,
  addTag,
}: {
  tags: Array<string>;
  tagInput: string;
  setTags: Dispatch<SetStateAction<Array<string>>>;
  setTagInput: Dispatch<SetStateAction<string>>;
  addTag: () => void;
}) {
  return (
    <div className="flex min-h-12 flex-wrap gap-2 rounded-field bg-paper p-2">
      {tags.map((tag) => (
        <button
          key={tag}
          type="button"
          onClick={() =>
            setTags((current) => current.filter((item) => item !== tag))
          }
          aria-label={`#${tag} 제거`}
          className="pressable inline-flex items-center gap-1 rounded-full border border-brand-100 bg-white py-1.5 pl-3 pr-2 text-caption1 text-brand"
        >
          <span>#{tag}</span>
          <span className="text-caption2 text-sub">×</span>
        </button>
      ))}
      <input
        value={tagInput}
        onChange={(e) => setTagInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            addTag();
          }
        }}
        onBlur={addTag}
        placeholder="추가"
        className="min-w-24 flex-1 bg-transparent px-2 py-1.5 text-body3 outline-none placeholder:text-sub"
      />
    </div>
  );
}

function VisibilityRow({
  active,
  title,
  description,
  onClick,
}: {
  active: boolean;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "pressable flex w-full items-center gap-3 rounded-field border px-4 py-3 text-left",
        active ? "border-brand bg-brand-50" : "border-line bg-white",
      ].join(" ")}
    >
      <RadioDot active={active} />
      <span className="min-w-0 flex-1">
        <span className="block text-title3 text-grey-700">{title}</span>
        <span className="block text-body4 text-sub">{description}</span>
      </span>
    </button>
  );
}

function RadioDot({ active }: { active: boolean }) {
  return (
    <span
      className={[
        "inline-flex size-5 shrink-0 items-center justify-center rounded-full border",
        active ? "border-brand bg-brand" : "border-grey-200 bg-white",
      ].join(" ")}
      aria-hidden
    >
      {active ? <Check size={12} className="text-white" /> : null}
    </span>
  );
}

function PublishedState({
  code,
  visibility,
}: {
  code: string;
  visibility: Visibility;
}) {
  const url = `/templates/${code}`;

  return (
    <section className="mx-auto flex max-w-md flex-col justify-center py-20 text-center">
      <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand">
        <Check size={24} />
      </span>
      <h1 className="mt-4 text-heading4">게시했어요</h1>
      <p className="mt-2 text-body3 text-muted">
        {visibility === "private"
          ? "비공개 템플릿으로 저장했어요. 내 보관함에서 공개 범위를 바꿀 수 있어요."
          : "이제 이 양식으로 혼자 만들거나 링크로 응답을 모을 수 있어요."}
      </p>
      <button
        type="button"
        className="pressable mt-5 inline-flex w-full items-center gap-2 rounded-btn bg-paper px-4 py-3 text-left text-title3 text-grey-600"
        onClick={() => navigator.clipboard?.writeText(url)}
      >
        <span className="min-w-0 flex-1 truncate">{url}</span>
        <Copy size={16} />
      </button>
      <div className="mt-5 grid gap-2">
        <Link to="/" className={ctaClass()}>
          <Plus size={16} />
          갤러리로 가기
        </Link>
        <Link
          to="/editor"
          className="pressable inline-flex items-center justify-center gap-1.5 rounded-btn border border-line py-3 text-title3 text-grey-600"
        >
          <Eye size={16} />
          계속 수정하기
        </Link>
      </div>
    </section>
  );
}
