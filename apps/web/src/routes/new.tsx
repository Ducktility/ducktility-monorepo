import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppHeader, Page, PageTitle } from "#/features/ui/shell";
import { CtaButton, InputField } from "#/features/ui/ds";
import { useRef, useState, type ChangeEvent, type ReactNode } from "react";

export const Route = createFileRoute("/new")({ component: NewTemplate });

const DEFAULT_TITLE = "덕틸리티 취향표";
const DEFAULT_DESCRIPTION = "취향표 템플릿을 꾸며 보세요.";

function NewTemplate() {
  const navigate = useNavigate();
  const [title, setTitle] = useState(DEFAULT_TITLE);
  const [description, setDescription] = useState(DEFAULT_DESCRIPTION);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState(["취향표"]);
  const [emptyImg, setEmptyImg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => setEmptyImg(rd.result as string);
    rd.readAsDataURL(f);
    e.target.value = "";
  };

  const addTag = () => {
    const next = tagInput.replace(/^#+/, "").trim();
    if (next && !tags.includes(next)) setTags((current) => [...current, next]);
    setTagInput("");
  };

  const start = () => {
    const payload = {
      title: title.trim() || DEFAULT_TITLE,
      description: description.trim() || DEFAULT_DESCRIPTION,
      tags,
      emptyImg,
      publish: {
        title: title.trim() || DEFAULT_TITLE,
        description: description.trim() || DEFAULT_DESCRIPTION,
        tags,
        visibility: "public",
        credit: true,
      },
    };
    try {
      localStorage.setItem("ducktility-new-template", JSON.stringify(payload));
    } catch {
      try {
        localStorage.setItem(
          "ducktility-new-template",
          JSON.stringify({ ...payload, emptyImg: null }),
        );
      } catch {
        try {
          localStorage.removeItem("ducktility-new-template");
        } catch {
          // 에디터 이동은 저장 가능 여부와 분리한다.
        }
      }
    }
    navigate({ to: "/editor" });
  };

  return (
    <Page
      header={
        <AppHeader
          title="새 템플릿"
          right={
            <span className="ml-auto text-caption2 text-sub">
              에디터 전 단계
            </span>
          }
        />
      }
      aside={
        <section className="border-t border-line pt-5 lg:border-t-0 lg:pt-0">
          <div className="text-caption1 text-sub">빈 응답 이미지</div>
          <div className="mt-3 flex items-center gap-3">
            <img
              src={emptyImg || "/empty.webp"}
              alt="빈 응답 미리보기"
              className="size-16 rounded-thumb border border-line bg-white object-contain p-1"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-title3">
                {emptyImg ? "내 이미지 사용 중" : "기본 텅 이미지"}
              </div>
              <div className="mt-0.5 text-body4 text-sub">
                건너뛴 응답 칸에 표시돼요.
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="pressable shrink-0 rounded-btn bg-paper px-3 py-2 text-title4 text-grey-600 hover:bg-line"
              aria-label={emptyImg ? "이미지 바꾸기" : "내 이미지 올리기"}
            >
              변경
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={onFile}
            />
          </div>

          <CtaButton onClick={start} className="mt-5 hidden lg:inline-flex">
            에디터에서 만들기
          </CtaButton>
        </section>
      }
    >
      <PageTitle
        title="기본 정보만 먼저 정해요"
        desc="문항, 레이아웃, 스타일은 에디터에서 바로 이어서 편집합니다."
      />

      <section className="mt-6 max-w-xl">
        <FieldGroup
          label="제목"
          description="공유됐을 때 가장 먼저 보이는 이름입니다."
        >
          <InputField
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="템플릿에 이름을 붙여주세요"
          />
        </FieldGroup>

        <FieldGroup
          label="설명"
          description="어떤 취향표인지 한 줄로 알아볼 수 있게 적어주세요."
        >
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full resize-none rounded-field border border-transparent bg-paper px-4 py-3 text-body3 text-grey-900 outline-none placeholder:text-grey-400 focus:border-brand"
          />
        </FieldGroup>

        <FieldGroup
          label="해시태그"
          description="나중에 갤러리에서 분류와 검색에 사용됩니다."
        >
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
        </FieldGroup>
      </section>
    </Page>
  );
}

function FieldGroup({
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
