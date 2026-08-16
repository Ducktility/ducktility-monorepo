import { Camera, Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { DEFAULT_AVATAR } from "#/features/mock/mock";
import { CtaButton, InputField } from "#/features/ui/ds";

export type JourneyItem = {
  id: string;
  name: string;
  imageUrl: string | null;
};

export type JourneyData = {
  items: Array<{ name: string; imageUrl: string }>;
  destination?: { name: string; imageUrl: string } | null;
};

type JourneyCombineUser = {
  name: string;
  profileImage?: string | null;
  journey: JourneyData;
};

function compressSquareImage(file: File, size = 512): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("이미지를 불러오지 못했어요"));
      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("이미지를 처리하지 못했어요"));
          return;
        }
        const crop = Math.min(image.width, image.height);
        const sx = (image.width - crop) / 2;
        const sy = (image.height - crop) / 2;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image, sx, sy, crop, crop, 0, 0, size, size);
        resolve(canvas.toDataURL("image/webp", 0.76));
      };
      image.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function JourneyForm({
  profile,
  items,
  destination,
  canSubmit,
  onProfileName,
  onProfileImage,
  onAddItem,
  onRemoveItem,
  onItemName,
  onItemImage,
  onDestinationName,
  onDestinationImage,
  onSubmit,
}: {
  profile?: {
    name: string;
    imageUrl: string | null;
  };
  items: Array<JourneyItem>;
  destination: JourneyItem;
  canSubmit: boolean;
  onProfileName?: (value: string) => void;
  onProfileImage?: (value: string) => void;
  onAddItem: () => void;
  onRemoveItem: (id: string) => void;
  onItemName: (id: string, value: string) => void;
  onItemImage: (id: string, value: string) => void;
  onDestinationName: (value: string) => void;
  onDestinationImage: (value: string) => void;
  onSubmit: () => void;
}) {
  const profileFileRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="mx-auto w-full max-w-xl pb-24 md:pb-0">
      <div className="border-b border-line pb-5">
        <h1 className="text-heading3 text-grey-700">
          나의 여정을 입력해 주세요
        </h1>
        <p className="mt-1 text-body4 text-muted">
          덕질 여정을 순서대로 기록합니다. 이름은 짧을수록 결과가 예뻐요.
        </p>
      </div>

      {profile && onProfileName && onProfileImage ? (
        <section className="mt-6 border-b border-line pb-6">
          <div className="text-title3 text-grey-700">내 프로필</div>
          <p className="mt-1 text-body4 text-sub">
            취합 결과의 첫 번째 원에 표시됩니다.
          </p>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => profileFileRef.current?.click()}
              className="pressable relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-paper"
              aria-label="프로필 사진 선택"
            >
              <img
                src={profile.imageUrl || DEFAULT_AVATAR}
                alt=""
                className="size-full object-cover"
              />
              <span className="absolute bottom-0 right-0 flex size-5 items-center justify-center rounded-full border border-line bg-white text-grey-600">
                <Camera size={11} />
              </span>
            </button>
            <input
              ref={profileFileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  onProfileImage(await compressSquareImage(file));
                } finally {
                  e.target.value = "";
                }
              }}
            />
            <div className="min-w-0 flex-1">
              <InputField
                value={profile.name}
                onChange={(e) => onProfileName(e.target.value)}
                maxLength={15}
                placeholder="표에 표시될 이름"
              />
            </div>
          </div>
        </section>
      ) : null}

      <section className="mt-6">
        <div className="text-title3 text-grey-700">거쳐 간 최애</div>
        <p className="mt-1 text-body4 text-sub">
          과거에 좋아했던 최애들을 순서대로 입력해 주세요.
        </p>
        <div className="mt-4 space-y-3">
          {items.map((item) => (
            <JourneyInputRow
              key={item.id}
              item={item}
              removable={items.length > 1}
              onName={(value) => onItemName(item.id, value)}
              onImage={(value) => onItemImage(item.id, value)}
              onRemove={() => onRemoveItem(item.id)}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={onAddItem}
          className="pressable mt-4 inline-flex items-center gap-1.5 rounded-btn bg-brand px-3 py-2 text-title4 text-white"
        >
          <Plus size={16} />구 최애 추가
        </button>
      </section>

      <section className="mt-8">
        <div className="text-title3 text-grey-700">현재 최애</div>
        <p className="mt-1 text-body4 text-sub">
          여정의 도착지입니다. 지금 좋아하는 최애가 있다면 입력해 주세요.
        </p>
        <div className="mt-4">
          <JourneyInputRow
            item={destination}
            removable={false}
            onName={onDestinationName}
            onImage={onDestinationImage}
          />
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="mx-auto max-w-lg">
          <CtaButton
            onClick={onSubmit}
            variant={canSubmit ? "point" : "unactive"}
            disabled={!canSubmit}
          >
            완료
          </CtaButton>
        </div>
      </div>
    </div>
  );
}

function JourneyInputRow({
  item,
  removable,
  onName,
  onImage,
  onRemove,
}: {
  item: JourneyItem;
  removable: boolean;
  onName: (value: string) => void;
  onImage: (value: string) => void;
  onRemove?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="pressable relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-paper"
        aria-label="이미지 선택"
      >
        {item.imageUrl ? (
          <img src={item.imageUrl} alt="" className="size-full object-cover" />
        ) : (
          <Plus size={24} strokeWidth={1.6} className="text-grey-300" />
        )}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            onImage(await compressSquareImage(file));
          } finally {
            e.target.value = "";
          }
        }}
      />
      <InputField
        value={item.name}
        onChange={(e) => onName(e.target.value)}
        maxLength={15}
        placeholder="이름"
      />
      {removable ? (
        <button
          type="button"
          onClick={onRemove}
          className="pressable flex size-9 shrink-0 items-center justify-center rounded-full text-sub hover:bg-paper"
          aria-label="삭제"
        >
          <X size={17} />
        </button>
      ) : null}
    </div>
  );
}

export function JourneyResultCanvas({
  data,
  title = "나의 덕질 여정",
  exportScale = 3,
}: {
  data: JourneyData;
  title?: string;
  exportScale?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    void drawJourneyCanvas(canvasRef.current, data, title, exportScale);
  }, [data, title, exportScale]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full rounded-card border border-line bg-white"
      aria-label={title}
    />
  );
}

export function JourneyCombineCanvas({
  users,
  title = "우리는 어디를 건너 하나가 되었는가",
  titleAccent,
}: {
  users: Array<JourneyCombineUser>;
  title?: string;
  titleAccent?: { text: string; color: string };
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    void drawJourneyCombineCanvas(canvasRef.current, users, title, titleAccent);
  }, [users, title, titleAccent]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full rounded-card border border-line bg-white"
      aria-label={title}
    />
  );
}

async function drawJourneyCombineCanvas(
  canvas: HTMLCanvasElement | null,
  users: Array<JourneyCombineUser>,
  title: string,
  titleAccent?: { text: string; color: string },
  scale = 3,
) {
  if (!canvas) return;
  await document.fonts?.ready;

  const rows = users.map((user, userIndex) => ({
    color: userIndex % 2 === 0 ? "#3377ff" : "#ff6b6b",
    nodes: [
      {
        name: user.name,
        imageUrl: user.profileImage || DEFAULT_AVATAR,
        isDest: false,
        key: `row-${userIndex}-profile`,
      },
      ...user.journey.items.map((item, index) => ({
        ...item,
        isDest: false,
        key: `row-${userIndex}-item-${index}`,
      })),
      ...(user.journey.destination
        ? [
            {
              ...user.journey.destination,
              isDest: true,
              key: `row-${userIndex}-dest`,
            },
          ]
        : []),
    ],
  }));

  const maxNodes = Math.max(1, ...rows.map((row) => row.nodes.length));
  const radius =
    maxNodes > 18 ? 19 : maxNodes > 12 ? 24 : maxNodes > 8 ? 30 : 38;
  const gap = maxNodes > 18 ? 28 : maxNodes > 12 ? 36 : maxNodes > 8 ? 48 : 70;
  const paddingX = 70;
  const titleFontSize = maxNodes > 14 ? 24 : 34;
  const titleHeight = 86;
  const nameAreaHeight = 34;
  const rowHeight = radius * 2 + nameAreaHeight + 32;
  const contentWidth = maxNodes * radius * 2 + (maxNodes - 1) * gap;
  const logicalWidth = Math.max(860, contentWidth + paddingX * 2);
  const logicalHeight = titleHeight + rows.length * rowHeight + 76;

  canvas.width = Math.ceil(logicalWidth * scale);
  canvas.height = Math.ceil(logicalHeight * scale);
  canvas.style.aspectRatio = `${logicalWidth} / ${logicalHeight}`;
  canvas.style.width = "100%";
  canvas.style.height = "auto";

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);

  ctx.fillStyle = "#191f28";
  ctx.textAlign = "center";
  ctx.font = `800 ${titleFontSize}px Pretendard, sans-serif`;
  drawCenteredTitle(ctx, title, logicalWidth / 2, 54, titleAccent);

  const imageMap = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    rows.flatMap((row) =>
      row.nodes.map((node) =>
        loadImage(node.imageUrl).then((image) => imageMap.set(node.key, image)),
      ),
    ),
  );

  rows.forEach((row, rowIndex) => {
    const y = titleHeight + rowIndex * rowHeight + radius;
    const hasDestination = row.nodes.at(-1)?.isDest ?? false;
    const leftX = paddingX + radius;
    const rightX = logicalWidth - paddingX - radius;
    const slotStep = maxNodes > 1 ? (rightX - leftX) / (maxNodes - 1) : 0;
    const positions = row.nodes.map((node, index) => {
      if (index === 0) return leftX;
      if (node.isDest && hasDestination) return rightX;
      return leftX + index * slotStep;
    });

    row.nodes.forEach((node, index) => {
      const x = positions[index];
      const image = imageMap.get(node.key);

      if (index < row.nodes.length - 1) {
        const lineStart = x + radius + 9;
        const lineEnd = positions[index + 1] - radius - 9;
        if (row.nodes[index + 1]?.isDest) {
          const arrowX = rightX - radius - Math.max(28, radius * 0.78);
          drawLine(
            ctx,
            lineStart,
            y,
            Math.max(lineStart, arrowX - 18),
            y,
            row.color,
          );
          ctx.fillStyle = row.color;
          ctx.font = `800 ${Math.max(20, radius * 0.8)}px Pretendard, sans-serif`;
          ctx.fillText(">>", arrowX, y + radius * 0.24);
        } else {
          drawLine(ctx, lineStart, y, lineEnd, y, row.color);
        }
      }

      if (image) drawCircleImage(ctx, image, x, y, radius);
      else drawEmptyCircle(ctx, x, y, radius);
      if (node.isDest) {
        ctx.beginPath();
        ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
        ctx.strokeStyle = row.color;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.fillStyle = index === 0 || node.isDest ? "#191f28" : "#6b7684";
      ctx.font =
        index === 0 || node.isDest
          ? `800 ${Math.max(14, radius * 0.42)}px Pretendard, sans-serif`
          : `600 ${Math.max(13, radius * 0.36)}px Pretendard, sans-serif`;
      wrapText(ctx, node.name, radius * 2 + 24).forEach((line, lineIndex) => {
        ctx.fillText(line, x, y + radius + 20 + lineIndex * 15);
      });
    });
  });

  ctx.fillStyle = "#191f28";
  ctx.font = "800 18px Pretendard, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("덕틸리티", logicalWidth / 2, logicalHeight - 28);
}

export async function drawJourneyCanvas(
  canvas: HTMLCanvasElement | null,
  data: JourneyData,
  title: string,
  scale = 3,
) {
  if (!canvas) return;
  await document.fonts?.ready;

  const circleRadius = 45;
  const itemSpacing = 120;
  const canvasPadding = 50;
  const nameOffset = 24;
  const nameLineHeight = 18;
  const nameMaxWidth = 110;
  const turnMargin = 40;
  const lineColor = "#3377ff";
  const textColor = "#191f28";
  const subTextColor = "#6b7684";
  const titleFontSize = title.length > 14 ? 22 : 28;
  const nodes = [
    ...data.items.map((item, i) => ({
      ...item,
      isDest: false,
      key: `item-${i}`,
    })),
    ...(data.destination
      ? [{ ...data.destination, isDest: true, key: "dest" }]
      : []),
  ];
  const count = nodes.length;
  if (!count) return;

  const measure = document.createElement("canvas").getContext("2d");
  const maxNameLines = measure
    ? Math.max(
        1,
        ...nodes.map((node) => {
          measure.font = "400 16px Pretendard, sans-serif";
          return wrapText(measure, node.name, nameMaxWidth).length;
        }),
      )
    : 1;
  const nameAreaHeight = nameOffset + maxNameLines * nameLineHeight;
  const rowHeight = circleRadius * 2 + nameAreaHeight + 30;
  const cols =
    data.items.length <= 5
      ? count
      : Math.min(
          8,
          Math.max(
            3,
            Math.round(Math.sqrt(0.75 * count * (rowHeight / itemSpacing))),
          ),
        );
  const rows = Math.ceil(count / cols);
  const useSnake = rows > 1;
  const startX = canvasPadding + circleRadius + (useSnake ? turnMargin : 0);
  const firstRowY = canvasPadding + 92 + circleRadius;
  const destIndex = data.destination ? count - 1 : -1;
  const destRow = destIndex >= 0 ? Math.floor(destIndex / cols) : -1;
  const prevRow = destIndex >= 1 ? Math.floor((destIndex - 1) / cols) : -1;
  const destSameRow = destRow === prevRow;
  const destAloneGoingRight =
    destIndex > 0 &&
    !destSameRow &&
    destIndex % cols === 0 &&
    prevRow % 2 === 0;
  const destExtraGap = 80;
  const positions: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < count; i++) {
    if (nodes[i].isDest && destAloneGoingRight) {
      const prev = positions[i - 1];
      positions.push({ x: prev.x + itemSpacing + destExtraGap, y: prev.y });
      continue;
    }
    const row = Math.floor(i / cols);
    let col = i % cols;
    if (row % 2 === 1) col = cols - 1 - col;
    let x = startX + col * itemSpacing;
    if (nodes[i].isDest && destSameRow)
      x += row % 2 === 0 ? destExtraGap : -destExtraGap;
    positions.push({ x, y: firstRowY + row * rowHeight });
  }

  const minX = Math.min(...positions.map((p) => p.x));
  const shift = Math.max(
    0,
    canvasPadding + circleRadius + (useSnake ? turnMargin : 0) - minX,
  );
  positions.forEach((p) => (p.x += shift));
  const logicalWidth =
    Math.max(...positions.map((p) => p.x)) +
    circleRadius +
    (useSnake ? turnMargin : 40) +
    canvasPadding;
  const titleLines = wrapTextByWidth(
    title,
    Math.max(260, logicalWidth - canvasPadding * 2),
    titleFontSize,
    700,
  );
  const titleLineHeight = titleFontSize + 8;
  const titleHeight = 64 + titleLines.length * titleLineHeight;
  const titleDelta = Math.max(0, titleHeight - 92);
  if (titleDelta > 0) {
    positions.forEach((position) => {
      position.y += titleDelta;
    });
  }
  const logicalHeight =
    Math.max(...positions.map((p) => p.y)) + circleRadius + nameAreaHeight + 50;

  canvas.width = Math.ceil(logicalWidth * scale);
  canvas.height = Math.ceil(logicalHeight * scale);
  canvas.style.aspectRatio = `${logicalWidth} / ${logicalHeight}`;
  canvas.style.width = "100%";
  canvas.style.height = "auto";

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);
  ctx.fillStyle = textColor;
  ctx.font = `700 ${titleFontSize}px Pretendard, sans-serif`;
  ctx.textAlign = "center";
  titleLines.forEach((line, index) => {
    ctx.fillText(
      line,
      logicalWidth / 2,
      canvasPadding + 28 + index * titleLineHeight,
    );
  });

  const imageMap = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    nodes.map((node) =>
      loadImage(node.imageUrl).then((image) => imageMap.set(node.key, image)),
    ),
  );

  for (let i = 0; i < count - 1; i++) {
    const p0 = positions[i];
    const p1 = positions[i + 1];
    const beforeDest = nodes[i + 1].isDest;
    const sameRow = p0.y === p1.y;
    if (sameRow) {
      const left = p0.x < p1.x ? p0 : p1;
      const right = p0.x < p1.x ? p1 : p0;
      const goingRight = p1.x > p0.x;
      drawLine(
        ctx,
        beforeDest && !goingRight
          ? left.x + circleRadius + 40
          : left.x + circleRadius + 5,
        left.y,
        beforeDest && goingRight
          ? right.x - circleRadius - 40
          : right.x - circleRadius - 5,
        right.y,
        lineColor,
      );
      if (beforeDest) {
        ctx.font = "700 24px Pretendard, sans-serif";
        ctx.fillStyle = lineColor;
        ctx.fillText(
          goingRight ? ">>" : "<<",
          goingRight ? p1.x - circleRadius - 20 : p1.x + circleRadius + 20,
          p0.y + 8,
        );
      }
    } else {
      const row = Math.floor(i / cols);
      const exitX =
        row % 2 === 0 ? p0.x + circleRadius + 5 : p0.x - circleRadius - 5;
      const bulge = row % 2 === 0 ? exitX + turnMargin : exitX - turnMargin;
      ctx.beginPath();
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2;
      ctx.moveTo(exitX, p0.y);
      ctx.bezierCurveTo(bulge, p0.y, bulge, p1.y, exitX, p1.y);
      ctx.stroke();
    }
  }

  nodes.forEach((node, i) => {
    const position = positions[i];
    const image = imageMap.get(node.key);
    if (image)
      drawCircleImage(ctx, image, position.x, position.y, circleRadius);
    else drawEmptyCircle(ctx, position.x, position.y, circleRadius);
    if (node.isDest) {
      ctx.beginPath();
      ctx.arc(position.x, position.y, circleRadius + 3, 0, Math.PI * 2);
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = node.isDest ? textColor : subTextColor;
    ctx.font = node.isDest
      ? "600 18px Pretendard, sans-serif"
      : "400 16px Pretendard, sans-serif";
    wrapText(ctx, node.name, nameMaxWidth).forEach((line, lineIndex) => {
      ctx.fillText(
        line,
        position.x,
        position.y + circleRadius + nameOffset + lineIndex * nameLineHeight,
      );
    });
  });
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawCenteredTitle(
  ctx: CanvasRenderingContext2D,
  title: string,
  x: number,
  y: number,
  accent?: { text: string; color: string },
) {
  const word = accent?.text.trim();
  const color = accent?.color;
  if (!word || !color || !title.includes(word)) {
    ctx.fillStyle = "#191f28";
    ctx.fillText(title, x, y);
    return;
  }

  const start = title.indexOf(word);
  const before = title.slice(0, start);
  const highlighted = title.slice(start, start + word.length);
  const after = title.slice(start + word.length);
  const totalWidth =
    ctx.measureText(before).width +
    ctx.measureText(highlighted).width +
    ctx.measureText(after).width;
  let cursor = x - totalWidth / 2;

  ctx.textAlign = "left";
  ctx.fillStyle = "#191f28";
  ctx.fillText(before, cursor, y);
  cursor += ctx.measureText(before).width;
  ctx.fillStyle = color;
  ctx.fillText(highlighted, cursor, y);
  cursor += ctx.measureText(highlighted).width;
  ctx.fillStyle = "#191f28";
  ctx.fillText(after, cursor, y);
  ctx.textAlign = "center";
}

function drawCircleImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  r: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  const side = Math.min(image.width, image.height);
  ctx.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    x - r,
    y - r,
    r * 2,
    r * 2,
  );
  ctx.restore();
}

function drawEmptyCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#f2f4f6";
  ctx.fill();
  ctx.strokeStyle = "#e5e8eb";
  ctx.stroke();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
) {
  const chars = Array.from(text || "");
  const lines: Array<string> = [];
  let line = "";
  chars.forEach((char) => {
    const next = line + char;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = char;
    } else {
      line = next;
    }
  });
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

function wrapTextByWidth(
  text: string,
  maxWidth: number,
  fontSize: number,
  weight: number,
) {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return [text];
  ctx.font = `${weight} ${fontSize}px Pretendard, sans-serif`;
  const units = text.includes(" ") ? text.split(" ") : Array.from(text);
  const lines: Array<string> = [];
  let line = "";
  units.forEach((unit) => {
    const next = text.includes(" ")
      ? [line, unit].filter(Boolean).join(" ")
      : line + unit;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = unit;
    } else {
      line = next;
    }
  });
  if (line) lines.push(line);
  return lines;
}
