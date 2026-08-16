import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { MockAnswer, MockResponse, MockTemplate } from "./mock";
import { DEFAULT_AVATAR, GRADS } from "./mock";

export type EditorQuestionBlock = {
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
    align?: string;
    size?: number;
    color?: string;
    bg?: string;
    gap?: number;
  };
  answerLabel?: {
    on?: boolean;
    pos?: "inside" | "bottom";
    align?: "left" | "center" | "right";
    style?: "plain" | "chip" | "grad";
    size?: number;
    weight?: number;
    color?: string;
    bg?: string;
    radius?: number;
    gap?: number;
    padX?: number;
    padY?: number;
    gradColor?: string;
    gradH?: number;
  };
  ans?: EditorQuestionBlock["answerLabel"];
  options?: Array<{ label?: string; img?: string | null }>;
};

export type EditorTextBlock = {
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
};

export type EditorDoc = {
  w?: number;
  h?: number;
  bg?: string;
  bgType?: "solid" | "gradient" | "image";
  bgGrad?: { from?: string; to?: string; angle?: number };
  bgImg?: string | null;
  title?: string;
  multi?: {
    inherit?: boolean;
    bg?: string;
    bgType?: "solid" | "gradient" | "image";
    bgGrad?: { from?: string; to?: string; angle?: number; on?: boolean };
    bgImg?: string | null;
    title?: string;
    titleSize?: number;
    titleWeight?: number;
    titleColor?: string;
    titleAlign?: "left" | "center" | "right";
    titleGap?: number;
    headerGap?: number;
    headerChip?: boolean;
    headerSize?: number;
    headerWeight?: number;
    headerColor?: string;
    headerBg?: string;
    headerRadius?: number;
    headerPadX?: number;
    headerPadY?: number;
    avatarSize?: number;
    avatarRadius?: number;
    avatarBorder?: { on?: boolean; color?: string; width?: number };
    nameOn?: boolean;
    namePos?: "side" | "below";
    nameSize?: number;
    nameWeight?: number;
    nameColor?: string;
    nameStyle?: "plain" | "chip";
    nameBg?: string;
    nameRadius?: number;
    namePadX?: number;
    namePadY?: number;
    headW?: number;
    rowH?: number;
    gap?: number;
    rows?: number;
    w?: number;
    h?: number;
    cellInherit?: boolean;
    cellFill?: string;
    cellRadius?: number;
    cellBorder?: { on?: boolean; color?: string; width?: number };
    ansInherit?: boolean;
    ans?: NonNullable<EditorQuestionBlock["answerLabel"]>;
  };
  blocks?: Array<EditorQuestionBlock | EditorTextBlock>;
};

const DEFAULT_TEMPLATE_SLOTS: Record<
  number,
  { x: number; y: number; w: number; h: number }
> = {
  1: { x: 67.7222, y: 147.6192, w: 200, h: 200 },
  2: { x: 296.7222, y: 147.6192, w: 355.5556, h: 200 },
  3: { x: 67.7222, y: 407.6628, w: 180, h: 180 },
  4: { x: 270, y: 407.6628, w: 180, h: 180 },
  5: { x: 472.2778, y: 407.6628, w: 180, h: 180 },
  6: { x: 67.7222, y: 667.8278, w: 180, h: 180 },
  7: { x: 270, y: 667.8278, w: 180, h: 180 },
  8: { x: 472.2778, y: 667.8278, w: 180, h: 180 },
};

export function loadEditorDoc(): EditorDoc | null {
  try {
    const parsed = JSON.parse(
      localStorage.getItem("ducktility-editor-mock-v4") || "null",
    ) as EditorDoc | null;
    return parsed?.blocks?.length ? parsed : null;
  } catch {
    return null;
  }
}

export function templateFromEditorDoc(
  doc: EditorDoc | null,
  fallback: MockTemplate,
): MockTemplate {
  const questionBlocks = (doc?.blocks || []).filter(
    (block): block is EditorQuestionBlock => block.type === "question",
  );
  if (!questionBlocks.length) return fallback;

  return {
    ...fallback,
    title: doc?.title || fallback.title,
    questions: questionBlocks.map((block, i) => ({
      n: block.order ?? i + 1,
      label: block.label?.text || fallback.questions[i]?.label || `Q${i + 1}`,
      src: block.source || fallback.questions[i]?.src || "upload",
      ratio: block.ratio || fallback.questions[i]?.ratio || "1:1",
      options: block.options?.map((option) => ({
        label: option.label || "",
        img: option.img,
      })),
    })),
  };
}

export function optionLabel(
  option: NonNullable<MockTemplate["questions"][number]["options"]>[number],
) {
  return typeof option === "string" ? option : option.label;
}

export function optionImage(
  option: NonNullable<MockTemplate["questions"][number]["options"]>[number],
) {
  return typeof option === "string" ? null : option.img;
}

export function youtubeThumbnail(value: string): string | null {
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

export function TemplateCanvas({
  doc,
  template,
  answers,
  interactive = false,
  renderScale = 0.62,
  onSelect,
}: {
  doc: EditorDoc | null;
  template: MockTemplate;
  answers: Record<number, MockAnswer | undefined>;
  interactive?: boolean;
  renderScale?: number;
  onSelect?: (q: MockTemplate["questions"][number]) => void;
}) {
  const width = doc?.w || 720;
  const height = doc?.h || 960;
  const questions = template.questions;
  const questionBlocks = (doc?.blocks || []).filter(
    (block): block is EditorQuestionBlock => block.type === "question",
  );
  const textBlocks = (doc?.blocks || []).filter(
    (block): block is EditorTextBlock => block.type === "text",
  );
  const background =
    doc?.bgType === "gradient" && doc.bgGrad
      ? `linear-gradient(${doc.bgGrad.angle ?? 135}deg,${doc.bgGrad.from || "#ffffff"},${doc.bgGrad.to || "#dbe4ff"})`
      : doc?.bgType === "image" && doc.bgImg
        ? `url(${doc.bgImg}) center/cover`
        : doc?.bg || "linear-gradient(135deg,#ffffff,#dbe4ff)";

  const blocks = questions.map((q, i) => {
    const block = questionBlocks[i];
    const fallback = DEFAULT_TEMPLATE_SLOTS[q.n];
    return {
      q,
      block,
      x: block?.x ?? fallback?.x ?? 32,
      y: block?.y ?? fallback?.y ?? 140 + i * 120,
      w: block?.w ?? fallback?.w ?? 180,
      h: block?.h ?? fallback?.h ?? 180,
    };
  });

  return (
    <section
      className="relative w-full overflow-hidden rounded-card border border-line bg-white"
      style={{ aspectRatio: `${width} / ${height}`, background }}
    >
      {textBlocks.length ? (
        textBlocks.map((block, i) => (
          <div
            key={`${block.text}-${i}`}
            className="absolute truncate"
            style={{
              left: `${((block.x ?? 0) / width) * 100}%`,
              top: `${((block.y ?? 0) / height) * 100}%`,
              width: `${((block.w ?? width) / width) * 100}%`,
              height: `${((block.h ?? 24) / height) * 100}%`,
              color: block.tcolor || "#191f28",
              fontSize: `${(block.tsize ?? 16) * renderScale}px`,
              lineHeight: 1.25,
              fontWeight: block.tweight ?? 600,
              textAlign: block.talign || "left",
            }}
          >
            {block.text}
          </div>
        ))
      ) : (
        <div className="absolute left-[4.44%] right-[4.44%] top-[3.13%] text-center">
          <div className="text-heading2 text-grey-700">덕틸리티 취향표</div>
          <div className="mt-1 text-body4 text-muted">
            취향표 템플릿을 채워 보세요.
          </div>
        </div>
      )}

      {blocks.map(({ q, block, x, y, w, h }) => (
        <TemplateQuestion
          key={q.n}
          q={q}
          block={block}
          answer={answers[q.n]}
          width={width}
          height={height}
          renderScale={renderScale}
          x={x}
          y={y}
          w={w}
          h={h}
          interactive={interactive}
          onSelect={onSelect}
        />
      ))}
    </section>
  );
}

export function TemplateMultiCanvas({
  doc,
  template,
  responses,
  renderScale = 1,
  fitToWidth = false,
}: {
  doc: EditorDoc | null;
  template: MockTemplate;
  responses: Array<MockResponse>;
  renderScale?: number;
  fitToWidth?: boolean;
}) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const M = doc?.multi;
  const questions = template.questions;
  const questionBlocks = (doc?.blocks || []).filter(
    (block): block is EditorQuestionBlock => block.type === "question",
  );
  const baseRowH = M?.rowH ?? 84;
  const baseGap = M?.gap ?? 12;
  const baseHeadW = M?.headW ?? 128;
  const basePadX = 24;
  const colWidthBase = (
    q: MockTemplate["questions"][number],
    index: number,
  ) => {
    const block = questionBlocks[index];
    const ratio =
      q.ratio === "16:9"
        ? 16 / 9
        : q.ratio === "3:4"
          ? 3 / 4
          : q.ratio === "2:1"
            ? 2
            : block?.w && block?.h
              ? block.w / block.h
              : 1;
    return Math.max(40, Math.round(baseRowH * ratio));
  };
  const baseTotalWidth =
    basePadX * 2 +
    baseHeadW +
    questions.reduce(
      (sum, q, index) => sum + colWidthBase(q, index) + baseGap,
      0,
    );
  const baseCanvasWidth = baseTotalWidth;
  const fitScale =
    fitToWidth && frameWidth
      ? Math.min(renderScale, frameWidth / baseCanvasWidth)
      : renderScale;
  const rowH = baseRowH * fitScale;
  const gap = baseGap * fitScale;
  const headW = baseHeadW * fitScale;
  const padX = basePadX * fitScale;
  const padY = 24 * fitScale;
  const avatarSize = (M?.avatarSize ?? 44) * fitScale;

  useEffect(() => {
    if (!fitToWidth || !frameRef.current) return;
    const node = frameRef.current;
    const update = () => setFrameWidth(node.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [fitToWidth]);
  const background =
    M?.inherit !== false
      ? doc?.bgType === "gradient" && doc.bgGrad
        ? `linear-gradient(${doc.bgGrad.angle ?? 135}deg,${doc.bgGrad.from || "#ffffff"},${doc.bgGrad.to || "#dbe4ff"})`
        : doc?.bgType === "image" && doc.bgImg
          ? `url(${doc.bgImg}) center/cover`
          : doc?.bg || "#ffffff"
      : M?.bgType === "gradient" && M.bgGrad
        ? `linear-gradient(${M.bgGrad.angle ?? 135}deg,${M.bgGrad.from || "#ffffff"},${M.bgGrad.to || "#dbe4ff"})`
        : M?.bgType === "image" && M.bgImg
          ? `url(${M.bgImg}) center/cover`
          : M?.bg || "#ffffff";
  const titleAlign = M?.titleAlign || "left";
  const justify =
    titleAlign === "center"
      ? "center"
      : titleAlign === "right"
        ? "flex-end"
        : "flex-start";
  const colWidth = (_q: MockTemplate["questions"][number], index: number) =>
    colWidthBase(questions[index], index) * fitScale;
  const totalWidth =
    padX * 2 +
    headW +
    questions.reduce((sum, q, index) => sum + colWidth(q, index) + gap, 0);
  const canvasWidth = totalWidth;

  return (
    <div ref={frameRef} className={fitToWidth ? "w-full overflow-hidden" : ""}>
      <section
        className="relative inline-block overflow-hidden bg-white align-top"
        style={{
          width: canvasWidth,
          background,
          padding: `${padY}px ${padX}px`,
        }}
      >
        <div
          className="flex"
          style={{
            justifyContent: justify,
            color: M?.titleColor || "#191f28",
            fontSize: (M?.titleSize ?? 26) * renderScale,
            fontWeight: M?.titleWeight ?? 800,
            lineHeight: 1.25,
            textAlign: titleAlign,
          }}
        >
          {M?.title || "우리들의 취향표"}
        </div>

        <div
          className="flex items-center"
          style={{ gap, marginTop: (M?.titleGap ?? 10) * renderScale }}
        >
          <div style={{ width: headW, flexShrink: 0 }} />
          {questions.map((q, index) => {
            const block = questionBlocks[index];
            return (
              <div
                key={q.n}
                className="flex shrink-0 justify-center"
                style={{ width: colWidth(q, index) }}
              >
                <span
                  className="max-w-full break-keep text-center"
                  style={{
                    background:
                      M?.headerChip !== false
                        ? M?.headerBg || block?.label?.bg || "#ffffff"
                        : undefined,
                    color: M?.headerColor || block?.label?.color || "#191f28",
                    fontSize: (M?.headerSize ?? 13) * renderScale,
                    fontWeight: M?.headerWeight ?? 700,
                    borderRadius: (M?.headerRadius ?? 999) * renderScale,
                    padding:
                      M?.headerChip !== false
                        ? `${(M?.headerPadY ?? 2) * renderScale}px ${(M?.headerPadX ?? 10) * renderScale}px`
                        : undefined,
                    lineHeight: 1.35,
                  }}
                >
                  {block?.label?.text || q.label}
                </span>
              </div>
            );
          })}
        </div>

        <div
          className="grid"
          style={{
            gap,
            marginTop: (M?.headerGap ?? M?.gap ?? 12) * renderScale,
          }}
        >
          {responses.map((response, rowIndex) => (
            <div
              key={`${response.name}-${response.at}-${rowIndex}`}
              className="flex items-center"
              style={{ gap }}
            >
              <div
                className="flex shrink-0 items-center"
                style={{
                  width: headW,
                  height: rowH,
                  gap: 8 * renderScale,
                }}
              >
                <span
                  className="block shrink-0 overflow-hidden bg-paper"
                  style={{
                    width: avatarSize,
                    height: avatarSize,
                    borderRadius: (M?.avatarRadius ?? 999) * renderScale,
                    border: M?.avatarBorder?.on
                      ? `${(M.avatarBorder.width ?? 1.5) * renderScale}px solid ${M.avatarBorder.color || "#191f28"}`
                      : undefined,
                    backgroundImage: `url(${response.avatar || DEFAULT_AVATAR})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                />
                {M?.nameOn !== false ? (
                  <span
                    className="min-w-0 truncate"
                    style={{
                      color: M?.nameColor || "#191f28",
                      fontSize: (M?.nameSize ?? 14) * renderScale,
                      fontWeight: M?.nameWeight ?? 700,
                      lineHeight: 1.35,
                      background:
                        M?.nameStyle === "chip"
                          ? M?.nameBg || "#ffffff"
                          : undefined,
                      borderRadius:
                        M?.nameStyle === "chip"
                          ? (M?.nameRadius ?? 999) * renderScale
                          : undefined,
                      padding:
                        M?.nameStyle === "chip"
                          ? `${(M?.namePadY ?? 1) * renderScale}px ${(M?.namePadX ?? 8) * renderScale}px`
                          : undefined,
                    }}
                  >
                    {response.name}
                  </span>
                ) : null}
              </div>
              {questions.map((q, index) => {
                const block = questionBlocks[index];
                return (
                  <MultiAnswerCell
                    key={q.n}
                    q={q}
                    block={block}
                    answer={response.answers[q.n]}
                    width={colWidth(q, index)}
                    height={rowH}
                    renderScale={renderScale}
                    doc={doc}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function TemplateQuestion({
  q,
  block,
  answer,
  width,
  height,
  renderScale,
  x,
  y,
  w,
  h,
  interactive,
  onSelect,
}: {
  q: MockTemplate["questions"][number];
  block?: EditorQuestionBlock;
  answer?: MockAnswer;
  width: number;
  height: number;
  renderScale: number;
  x: number;
  y: number;
  w: number;
  h: number;
  interactive: boolean;
  onSelect?: (q: MockTemplate["questions"][number]) => void;
}) {
  const image =
    answer?.kind === "img"
      ? answer.v
      : answer?.kind === "label"
        ? answer.img
        : null;
  const answerText =
    q.src === "youtube"
      ? ""
      : answer?.kind === "label"
        ? answer.v
        : answer?.kind === "empty"
          ? "텅"
          : "";
  const radius = (block?.radius ?? 16) * renderScale;
  const border = block?.border?.on ?? true;
  const answerLabel = block?.answerLabel || block?.ans;
  const showAnswerLabel =
    !!answerLabel &&
    answerLabel.on !== false &&
    !!answerText &&
    answer?.kind !== "empty";
  const content = (
    <>
      <span
        className="relative flex size-full items-center justify-center overflow-hidden"
        style={{
          borderRadius: `${radius}px`,
          border: border
            ? `${block?.border?.width ?? 1.5}px solid ${block?.border?.color || "#191f28"}`
            : undefined,
          background: image
            ? `url(${image}) center/cover`
            : answer?.kind === "label"
              ? GRADS[answer.g ?? "g6"]
              : block?.fill || "#ffffff",
        }}
      >
        {!answer && interactive ? (
          <Plus
            size={24 * renderScale}
            strokeWidth={1.8}
            className="text-grey-300"
          />
        ) : null}
        {answer?.kind === "empty" ? (
          <span className="text-caption1 text-sub">텅</span>
        ) : null}
        {answer?.kind === "label" && !image && !showAnswerLabel ? (
          <span className="px-2 text-center text-title4 text-white">
            {answer.v}
          </span>
        ) : null}
        {showAnswerLabel && answerLabel?.style === "grad" ? (
          <span
            className="pointer-events-none absolute inset-x-0 bottom-0"
            style={{
              height: `${(answerLabel.gradH ?? 56) * renderScale}px`,
              background: `linear-gradient(180deg,transparent,${hexToRgba(answerLabel.gradColor || "#000000", 0.62)})`,
            }}
          />
        ) : null}
        {showAnswerLabel &&
        (answerLabel?.style === "grad" || answerLabel?.pos === "inside") ? (
          <AnswerLabel
            text={answerText}
            config={answerLabel}
            renderScale={renderScale}
          />
        ) : null}
      </span>
      {showAnswerLabel &&
      answerLabel?.style !== "grad" &&
      answerLabel?.pos !== "inside" ? (
        <AnswerLabel
          text={answerText}
          config={answerLabel}
          renderScale={renderScale}
        />
      ) : null}
      {block?.label?.on !== false ? (
        <span
          className="absolute left-1/2 max-w-[140%] -translate-x-1/2 truncate text-center"
          style={{
            top: `calc(100% + ${(block?.label?.gap ?? 16) * renderScale}px)`,
            color: block?.label?.color || "#191f28",
            fontSize: `${(block?.label?.size ?? 18) * renderScale}px`,
            fontWeight: 600,
          }}
        >
          {block?.label?.text || q.label}
        </span>
      ) : null}
    </>
  );
  const style = {
    left: `${(x / width) * 100}%`,
    top: `${(y / height) * 100}%`,
    width: `${(w / width) * 100}%`,
    height: `${(h / height) * 100}%`,
  };

  if (!interactive) {
    return (
      <div className="absolute" style={style}>
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect?.(q)}
      className="pressable absolute text-left"
      style={style}
      aria-label={`${q.label} 응답하기`}
    >
      {content}
    </button>
  );
}

function MultiAnswerCell({
  q,
  block,
  answer,
  width,
  height,
  renderScale,
  doc,
}: {
  q: MockTemplate["questions"][number];
  block?: EditorQuestionBlock;
  answer?: MockAnswer;
  width: number;
  height: number;
  renderScale: number;
  doc: EditorDoc | null;
}) {
  const M = doc?.multi;
  const answerLabel =
    M?.ansInherit === false
      ? M.ans
      : block?.answerLabel || block?.ans || M?.ans;
  const cellRadius =
    M?.cellInherit !== false
      ? Math.min(block?.radius ?? 16, 16) * renderScale
      : (M?.cellRadius ?? 12) * renderScale;
  const border =
    M?.cellInherit !== false
      ? block?.border?.on !== false
        ? `${(block?.border?.width ?? 1.5) * renderScale}px solid ${block?.border?.color || "#191f28"}`
        : undefined
      : M?.cellBorder?.on
        ? `${(M.cellBorder.width ?? 1.5) * renderScale}px solid ${M.cellBorder.color || "#191f28"}`
        : undefined;
  const image =
    answer?.kind === "img"
      ? answer.v
      : answer?.kind === "label"
        ? answer.img
        : null;
  const answerText =
    q.src === "youtube" ? "" : answer?.kind === "label" ? answer.v : "";
  const showAnswerLabel =
    !!answerLabel && answerLabel.on !== false && !!answerText;

  return (
    <div
      className="relative shrink-0 overflow-visible"
      style={{
        width,
        height,
        borderRadius: cellRadius,
        border,
        background: image
          ? `url(${image}) center/cover`
          : answer?.kind === "label"
            ? GRADS[answer.g ?? "g6"]
            : M?.cellInherit !== false
              ? block?.fill || "#ffffff"
              : M?.cellFill || "#ffffff",
        overflow: answerLabel?.style === "grad" ? "hidden" : "visible",
      }}
    >
      {answer?.kind === "empty" ? (
        <span className="absolute inset-0 flex items-center justify-center text-caption2 text-sub">
          텅
        </span>
      ) : null}
      {answer?.kind === "label" && !image && !showAnswerLabel ? (
        <span className="absolute inset-0 flex items-center justify-center px-1 text-center text-caption1 text-white">
          {answer.v}
        </span>
      ) : null}
      {showAnswerLabel && answerLabel?.style === "grad" ? (
        <span
          className="pointer-events-none absolute inset-x-0 bottom-0"
          style={{
            height: `${(answerLabel.gradH ?? 56) * renderScale}px`,
            background: `linear-gradient(180deg,transparent,${hexToRgba(answerLabel.gradColor || "#000000", 0.62)})`,
          }}
        />
      ) : null}
      {showAnswerLabel ? (
        <AnswerLabel
          text={answerText}
          config={answerLabel}
          renderScale={renderScale}
        />
      ) : null}
    </div>
  );
}

function AnswerLabel({
  text,
  config,
  renderScale,
}: {
  text: string;
  config?: EditorQuestionBlock["answerLabel"];
  renderScale: number;
}) {
  const style = config?.style || "plain";
  const inside = config?.pos === "inside" || style === "grad";
  const align = config?.align || "center";
  const gap = (config?.gap ?? 6) * renderScale;
  const padX = (config?.padX ?? 8) * renderScale;
  const padY = (config?.padY ?? 1) * renderScale;
  const posStyle =
    align === "right"
      ? { right: gap }
      : align === "left"
        ? { left: gap }
        : { left: "50%", transform: "translateX(-50%)" };

  return (
    <span
      className="absolute z-10 max-w-[92%] truncate whitespace-nowrap"
      style={{
        ...posStyle,
        ...(inside ? { bottom: gap } : { top: `calc(100% + ${gap}px)` }),
        fontSize: `${(config?.size ?? 14) * renderScale}px`,
        fontWeight: config?.weight ?? 600,
        lineHeight: 1.4,
        color: config?.color || (style === "grad" ? "#ffffff" : "#8b95a1"),
        background: style === "chip" ? config?.bg || "#ffffff" : undefined,
        borderRadius:
          style === "chip" ? `${(config?.radius ?? 999) * renderScale}px` : 0,
        padding: style === "chip" ? `${padY}px ${padX}px` : undefined,
      }}
    >
      {text}
    </span>
  );
}

function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace("#", "");
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized;
  const value = Number.parseInt(full, 16);
  if (Number.isNaN(value)) return `rgba(0,0,0,${alpha})`;
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`;
}
