// @ts-nocheck
// Ported from docs/editor-mockup.html. This module intentionally keeps the mockup's
// imperative DOM engine model: pointer loops mutate DOM directly and commit on pointerup.
// Styles/markup live in editor.css / editorMarkup.html (Vite ?raw imports).
import { I } from "./icons";
import editorCss from "./editor.css?raw";
import editorFontsCss from "./fonts.css?raw";
import { EDITOR_FONTS } from "./fontMap";
import editorMarkup from "./editorMarkup.html?raw";

const DEFAULT_AVATAR = "/gray-logo.png";

export type MountedMockupEditor = {
  destroy: () => void;
};

export type MockupEditorOptions = {
  onNavigate?: (to: string) => void;
};

export function mountMockupEditor(
  host: HTMLElement,
  options: MockupEditorOptions = {},
): MountedMockupEditor {
  const ownerDocument = host.ownerDocument;
  const root = host;
  let destroyed = false;
  root.className = "duck-editor-root h-screen w-screen overflow-hidden";
  root.innerHTML =
    "<style>" + editorCss + editorFontsCss + "</style>" + editorMarkup;
  const previewStyle = ownerDocument.createElement("style");
  previewStyle.textContent = `
    .duck-editor-root.pv .blk,
    .duck-editor-root.pv .blk:hover {
      cursor: default !important;
      outline: 0 !important;
    }
  `;
  root.prepend(previewStyle);
  root.querySelectorAll('[data-add="spacer"]').forEach((el) => el.remove());
  const layersAnchor = root.querySelector("#layers");
  if (layersAnchor && !root.querySelector("#canvasLayer")) {
    const canvasLayer = ownerDocument.createElement("button");
    canvasLayer.className = "lr canvas-row";
    canvasLayer.id = "canvasLayer";
    canvasLayer.type = "button";
    canvasLayer.innerHTML = `<span class="lic">${I.frame}</span><span class="lnm">캔버스 설정</span>`;
    layersAnchor.before(canvasLayer);
  }

  /* 정적 마크업의 이모지·문자 아이콘 → lucide 아이콘 치환 */
  {
    const patch = (sel, html) => {
      const el = root.querySelector(sel);
      if (el) el.innerHTML = html;
    };
    patch('.fbar button[title="선택"]', I.pointer);
    patch('.fbar button[data-add="question"]', I.question);
    patch('.fbar button[data-add="text"]', I.text);
    patch('.fbar button[data-add="image"]', I.image);
    patch("#undoBtn", I.undo);
    patch("#redoBtn", I.redo);
    patch('.zoomp button[data-z="-1"]', I.minus);
    patch('.zoomp button[data-z="1"]', I.plus);
    patch("#pvBtn", `${I.play} 미리보기`);
    patch("#backBtn", I.back);
    patch("#savetag", `${I.save} 이 브라우저에 자동 저장`);
    root.querySelector("#layersPh")?.insertAdjacentHTML("afterbegin", I.layers);
    patch("#addPh", `${I.plus} 블록 추가`);
    root.querySelectorAll(".addgrid button").forEach((bt) => {
      const ic = bt.querySelector("i");
      if (ic && I[bt.dataset.add]) ic.innerHTML = I[bt.dataset.add];
    });
  }

  /* PNG 버튼 · 줌 fit · 마퀴 레이어 · 캔버스 전환 · 게시 이동 */
  {
    const dl = ownerDocument.createElement("button");
    dl.className = "btn ghost";
    dl.id = "dlBtn";
    dl.innerHTML = `${I.download} PNG`;
    root.querySelector("#jsonBtn")?.before(dl);
    const fit = ownerDocument.createElement("button");
    fit.id = "fitBtn";
    fit.title = "화면에 맞추기";
    fit.innerHTML = I.fit;
    root.querySelector(".zoomp")?.prepend(fit);
    const mq = ownerDocument.createElement("div");
    mq.className = "ova";
    mq.id = "mqLayer";
    root.querySelector("#meas")?.after(mq);
    /* 1인용/다인용 탭 폐기 — 다인용 진입은 게시 퍼널의 step 1. mv 모드에서만 보이는 컨텍스트 바 */
    const mvbar = ownerDocument.createElement("div");
    mvbar.className = "mvbar";
    mvbar.innerHTML = `<span class="mvbar-t">${I.layers} 다인용 취합 캔버스 편집 중</span><button id="mvExit" type="button">1인용으로</button><button id="mvResume" type="button">게시 계속</button>`;
    root.querySelector(".left")?.prepend(mvbar);
  }

  ("use strict");
  const $ = (s) => root.querySelector(s);
  const PRESETS = {
    "1:1": { w: 720, h: 720 },
    "3:4": { w: 720, h: 960 },
    "4:3": { w: 960, h: 720 },
    "4:5": { w: 720, h: 900 },
    "5:4": { w: 900, h: 720 },
    "9:16": { w: 720, h: 1280 },
    "16:9": { w: 1280, h: 720 },
    자동: { w: 720, h: null },
  };
  const cvW = () => (typeof doc !== "undefined" && doc ? doc.w : 720);
  const hexA = (hex, a) => {
    let h = (hex || "#000000").replace("#", "");
    if (h.length === 3)
      h = h
        .split("")
        .map((c) => c + c)
        .join("");
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const RATIOS = {
    자유: null,
    "1:1": 1,
    "4:3": 4 / 3,
    "3:4": 3 / 4,
    "16:9": 16 / 9,
    "9:16": 9 / 16,
    "2:1": 2,
    "1:2": 0.5,
  };
  const SRC = {
    upload: "사진 업로드",
    options: "선택지",
    music: "음악 검색",
    youtube: "유튜브",
    text: "텍스트",
  };
  /* 항목 이름(인물명·곡명·선택지명)이 있는 소스 — upload는 첨부만, youtube는 썸네일만, text는 글 자체가 응답 */
  const HAS_ANS = (s) => s === "options" || s === "music";
  const SRC_ICON = {
    upload: I.srcUpload,
    options: I.srcOptions,
    music: I.srcMusic,
    youtube: I.srcYoutube,
    text: I.srcText,
  };
  /* 폰트 스택은 반드시 작은따옴표 — style="..." 속성 안에 들어가므로 큰따옴표면 속성이 깨진다 */
  const FONTS = EDITOR_FONTS;
  const fontCSS = (k) => (FONTS[k] || FONTS.pretendard).v;
  const gradCSS = (g) =>
    `linear-gradient(${g.angle ?? 135}deg,${g.from},${g.to})`;
  const newGrad = (from, to) => ({
    on: false,
    from: from || "#ffd3e8",
    to: to || "#dbe4ff",
    angle: 135,
  });
  const KEY = "ducktility-editor-mock-v4";
  let zoom = 1;
  let uid = 1;
  let doc,
    sel = new Set(),
    editingId = null,
    fileTarget = null;
  let view = "single",
    spaceDown = false,
    pan = null;
  const isPreview = () => root.classList.contains("pv");

  function newBlock(type, over) {
    const base = {
      id: "b" + uid++,
      type,
      x: 40,
      y: 40,
      w: 220,
      h: 220,
      rot: 0,
      radius: 16,
      hidden: false,
      fill: "#ffffff",
      border: { on: true, color: "#000000", width: 1.5 },
      label: {
        on: true,
        text: "문항",
        pos: "top",
        align: "center",
        style: "plain",
        size: 16,
        color: "#000000",
        bg: "#ffffff",
        font: "pretendard",
        gap: 6,
        radius: 999,
        padX: 8,
        padY: 2,
      },
      ans: {
        on: true,
        pos: "bottom",
        align: "center",
        style: "plain",
        size: 14,
        weight: 600,
        color: "#8b95a1",
        bg: "#ffffff",
        radius: 999,
        font: "pretendard",
        gap: 6,
        padX: 8,
        padY: 1,
      },
      source: "upload",
      ratio: "1:1",
      text: "글을 입력하세요",
      tsize: 24,
      tweight: 700,
      tcolor: "#191f28",
      talign: "left",
      font: "pretendard",
      img: null,
      opacity: 100,
    };
    if (type === "text") Object.assign(base, { w: 400, h: 36 });
    const block = Object.assign(base, over || {});
    if (!block.ans) {
      block.ans = {
        on: true,
        pos: "bottom",
        align: "center",
        style: "plain",
        size: 14,
        weight: 600,
        color: "#8b95a1",
        bg: "#ffffff",
        radius: 999,
        font: "pretendard",
        gap: 6,
        padX: 8,
        padY: 1,
      };
    }
    return block;
  }

  function seed() {
    uid = 1;
    const W = PRESETS["3:4"].w;
    const H = PRESETS["3:4"].h;
    const choiceImg = (label, bg, fg = "#191f28") =>
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180"><rect width="180" height="180" rx="44" fill="${bg}"/><circle cx="132" cy="42" r="22" fill="#fff" fill-opacity=".55"/><circle cx="48" cy="136" r="34" fill="#fff" fill-opacity=".28"/><text x="90" y="102" text-anchor="middle" font-family="Pretendard, Arial, sans-serif" font-size="28" font-weight="800" fill="${fg}">${label}</text></svg>`,
      )}`;
    const blocks = [
      newBlock("text", {
        text: "덕틸리티 취향표",
        tsize: 38,
        tweight: 800,
        talign: "center",
        x: 32,
        y: 30,
        w: W - 64,
        h: 50,
      }),
      newBlock("text", {
        text: "취향표 템플릿을 꾸며 보세요.",
        tsize: 17,
        tweight: 500,
        tcolor: "#6b7684",
        talign: "center",
        x: 32,
        y: 88,
        w: W - 64,
        h: 26,
      }),
    ];
    const optionSets = {
      impression: [
        { label: "냉미남", img: choiceImg("냉", "#dbeafe", "#1d4ed8") },
        { label: "온미남", img: choiceImg("온", "#fed7aa", "#c2410c") },
        { label: "무대천재", img: choiceImg("무대", "#fecaca", "#be123c") },
        { label: "분위기", img: choiceImg("Mood", "#e9d5ff", "#7e22ce") },
        { label: "귀여움", img: choiceImg("Cute", "#dcfce7", "#15803d") },
      ],
      moe: [
        { label: "강아지", img: choiceImg("멍", "#fde68a", "#92400e") },
        { label: "고양이", img: choiceImg("냥", "#e5e7eb", "#374151") },
        { label: "토끼", img: choiceImg("토", "#fbcfe8", "#be185d") },
        { label: "여우", img: choiceImg("fox", "#fed7aa", "#9a3412") },
        { label: "햄스터", img: choiceImg("햄", "#fef3c7", "#854d0e") },
      ],
    };
    const questions = [
      {
        label: "입덕",
        source: "upload",
        ratio: "1:1",
        x: 67.72222222222217,
        y: 147.61923363095238,
        w: 200,
        h: 200,
      },
      {
        label: "최애 직캠",
        source: "youtube",
        ratio: "16:9",
        x: 296.7222222222222,
        y: 147.61923363095238,
        w: 355.55555555555554,
        h: 200,
      },
      {
        label: "첫인상",
        source: "options",
        ratio: "1:1",
        x: 67.72222222222216,
        y: 407.6627604166667,
        w: 180,
        h: 180,
        options: optionSets.impression,
      },
      {
        label: "현인상",
        source: "options",
        ratio: "1:1",
        x: 270,
        y: 407.6627604166667,
        w: 180,
        h: 180,
        options: optionSets.impression,
      },
      {
        label: "모에화",
        source: "options",
        ratio: "1:1",
        x: 472.2777777777777,
        y: 407.6627604166667,
        w: 180,
        h: 180,
        options: optionSets.moe,
      },
      {
        label: "노래",
        source: "music",
        ratio: "1:1",
        x: 67.72222222222217,
        y: 667.8277529761905,
        w: 180,
        h: 180,
      },
      {
        label: "셀카",
        source: "upload",
        ratio: "1:1",
        x: 270,
        y: 667.8277529761905,
        w: 180,
        h: 180,
      },
      {
        label: "남찍사",
        source: "upload",
        ratio: "1:1",
        x: 472.27777777777766,
        y: 667.8277529761905,
        w: 180,
        h: 180,
      },
    ];
    /* 예시 템플릿: 첨부 · 선택지 · 음악 · 유튜브 URL 썸네일을 한 문서에서 모두 보여준다. */
    for (const q of questions) {
      blocks.push(
        newBlock("question", {
          x: q.x,
          y: q.y,
          w: q.w,
          h: q.h,
          source: q.source,
          ratio: q.ratio,
          options:
            q.source === "options"
              ? q.options.map((option) => ({
                  id: "o" + uid++,
                  label: option.label,
                  img: option.img,
                }))
              : undefined,
          label: {
            on: true,
            text: q.label,
            pos: "bottom",
            align: "center",
            style: "plain",
            size: 18,
            color: "#000000",
            bg: "#ffffff",
            font: "pretendard",
            gap: 16,
          },
          ans:
            q.source === "options" || q.source === "music"
              ? {
                  on: true,
                  pos: "inside",
                  align: "center",
                  style: "grad",
                  size: 14,
                  weight: 700,
                  color: "#ffffff",
                  bg: "#ffffff",
                  radius: 999,
                  font: "pretendard",
                  gap: 8,
                  padX: 8,
                  padY: 2,
                  gradColor: "#000000",
                  gradH: 64,
                }
              : undefined,
        }),
      );
    }
    blocks.push(
      newBlock("text", {
        text: "template by @ducktility · ducktility.studio",
        tsize: 14,
        tweight: 600,
        tcolor: "#8b95a1",
        talign: "center",
        x: 32,
        y: 928.444568452381,
        w: W - 64,
        h: 20,
      }),
    );
    return {
      preset: "3:4",
      w: W,
      h: H,
      bg: "#ffffff",
      bgType: "gradient",
      bgGrad: newGrad("#ffffff", "#dbe4ff"),
      bgImg: null,
      title: "덕틸리티 취향표",
      emptyImg: null,
      blocks,
      publish: {
        title: "덕틸리티 취향표",
        description: "취향표 템플릿을 꾸며 보세요.",
        tags: ["취향표"],
        visibility: "public",
        credit: true,
      },
    };
  }

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && d.blocks) {
        d.blocks = d.blocks.filter((b) => b.type !== "spacer");
        uid = d.blocks.length + 1000;
        return d;
      }
    } catch (e) {}
    return null;
  }
  function save() {
    if (destroyed) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(doc));
    } catch (e) {}
    const saveTag = $("#savetag");
    if (saveTag)
      saveTag.innerHTML =
        I.save +
        " 저장됨 " +
        new Date().toLocaleTimeString("ko-KR", {
          hour: "2-digit",
          minute: "2-digit",
        });
    commitHist();
  }

  /* ---------- undo / redo ---------- */
  let hist = [],
    redos = [];
  function commitHist() {
    const s = JSON.stringify(doc);
    if (hist[hist.length - 1] === s) return;
    hist.push(s);
    if (hist.length > 80) hist.shift();
    redos = [];
  }
  function restoreHist(s) {
    doc = JSON.parse(s);
    sel = new Set([...sel].filter((id) => doc.blocks.some((b) => b.id === id)));
    editingId = null;
    try {
      localStorage.setItem(KEY, JSON.stringify(doc));
    } catch (e) {}
    renderAll();
  }
  function undo() {
    if (hist.length < 2) {
      toast("되돌릴 게 없어요");
      return;
    }
    redos.push(hist.pop());
    restoreHist(hist[hist.length - 1]);
    toast("되돌렸어요 (⌘⇧Z 다시 실행)");
  }
  function redo() {
    if (!redos.length) {
      toast("다시 실행할 게 없어요");
      return;
    }
    const s = redos.pop();
    hist.push(s);
    restoreHist(s);
    toast("다시 실행했어요");
  }

  const visible = () => doc.blocks.filter((b) => !b.hidden);
  const questions = () => doc.blocks.filter((b) => b.type === "question");
  const qnum = (b) => questions().indexOf(b) + 1;
  const byId = (id) => doc.blocks.find((b) => b.id === id);
  const selected = () => doc.blocks.filter((b) => sel.has(b.id));
  function canvasH() {
    if (doc.preset !== "자동" && doc.h) return doc.h;
    return Math.max(400, ...visible().map((b) => b.y + b.h + 40), 0) | 0;
  }
  const esc = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  function setPath(o, path, v) {
    const p = path.split(".");
    while (p.length > 1) o = o[p.shift()];
    o[p[0]] = v;
  }

  /* ---------- rendering ---------- */
  function blockHTML(b) {
    if (b.hidden) return "";
    let inner = "";
    if (b.type === "question") {
      const st =
        `background:${b.fill};border-radius:${b.radius}px;` +
        (b.border.on
          ? `border:${b.border.width}px solid ${b.border.color};`
          : "");
      const srcHtml =
        b.source === "options" && b.options?.length
          ? `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;max-width:92%"><div class="optprev">${b.options
              .slice(0, 4)
              .map((o) =>
                o.img
                  ? `<img src="${o.img}">`
                  : `<span class="optph">${esc((o.label || "?").slice(0, 2))}</span>`,
              )
              .join(
                "",
              )}${b.options.length > 4 ? `<span class="optph">+${b.options.length - 4}</span>` : ""}</div><span class="qsrc">선택지 ${b.options.length}개 중 선택</span></div>`
          : `<span class="qsrc">${SRC_ICON[b.source] || ""}${SRC[b.source]}</span>`;
      inner = `<div class="qfill" style="${st}">${srcHtml}</div>`;
      if (b.label.on) {
        const chip = b.label.style === "chip";
        const gv = b.label.gap ?? 6;
        const al =
          b.label.align || (b.label.pos === "corner" ? "right" : "left");
        const inset = b.label.pos === "corner" ? `${gv}px` : "0";
        const alst =
          al === "center"
            ? "left:50%;right:auto;transform:translateX(-50%);"
            : al === "right"
              ? `right:${inset};left:auto;`
              : `left:${inset};right:auto;`;
        /* 간격 = 라벨과 문항 칸 사이 거리 (모서리 안 배치에서는 안쪽 여백) */
        const vst =
          b.label.pos === "top"
            ? `top:auto;bottom:calc(100% + ${gv}px);`
            : b.label.pos === "bottom"
              ? `bottom:auto;top:calc(100% + ${gv}px);`
              : `bottom:${gv}px;`;
        const lst =
          `font-size:${b.label.size}px;font-weight:${b.label.weight ?? 700};color:${b.label.color};font-family:${fontCSS(b.label.font)};` +
          alst +
          vst +
          (chip
            ? `background:${b.label.bg};padding:${b.label.padY ?? 2}px ${b.label.padX ?? 8}px;border-radius:${b.label.radius ?? 999}px;`
            : "background:transparent;padding:0;");
        inner += `<span class="qlab ${b.label.pos}" style="${lst}">${esc(b.label.text)}</span>`;
      }
      if (b.ans.on && HAS_ANS(b.source)) {
        const A = b.ans;
        const style = A.style || "plain";
        const chip = style === "chip",
          grad = style === "grad";
        const sz = A.size ?? 14,
          wt = A.weight ?? 600,
          al = A.align || "center";
        const gv = A.gap ?? 6;
        /* 하단 그라데이션은 응답 위에 겹치는 스타일이므로 항상 안쪽 하단 */
        const inside = A.pos === "inside" || grad;
        const inset = inside ? `${gv}px` : "0";
        const alst =
          al === "center"
            ? "left:50%;right:auto;transform:translateX(-50%);"
            : al === "right"
              ? `right:${inset};left:auto;`
              : `left:${inset};right:auto;`;
        /* 문항 이름도 아래에 있으면 그 아래로 비켜난다 */
        const labelBelowH =
          b.label.on && b.label.pos === "bottom"
            ? Math.round(
                (b.label.gap ?? 6) +
                  b.label.size * 1.4 +
                  (b.label.style === "chip" ? (b.label.padY ?? 2) * 2 : 0) +
                  4,
              )
            : 0;
        const vst = inside
          ? `bottom:${gv}px;`
          : `bottom:auto;top:calc(100% + ${gv + labelBelowH}px);`;
        const chipSt = chip
          ? `background:${A.bg || "#ffffff"};padding:${A.padY ?? 1}px ${A.padX ?? 8}px;border-radius:${A.radius ?? 999}px;`
          : "background:transparent;padding:0;";
        if (grad) {
          const gc = A.gradColor || "#000000";
          inner += `<div style="position:absolute;left:0;right:0;bottom:0;height:${A.gradH ?? 56}px;border-radius:0 0 ${b.radius}px ${b.radius}px;background:linear-gradient(180deg,${hexA(gc, 0)},${hexA(gc, 0.62)});pointer-events:none"></div>`;
        }
        inner += `<span class="alab" style="font-size:${sz}px;font-weight:${wt};color:${A.color || (grad ? "#ffffff" : "#8b95a1")};font-family:${fontCSS(A.font)};${alst}${vst}${chipSt}">이름</span>`;
      }
    } else if (b.type === "text") {
      const ce = editingId === b.id;
      inner = `<div class="txt" data-txt contenteditable="${ce}" style="font-size:${b.tsize}px;font-weight:${b.tweight};color:${b.tcolor};text-align:${b.talign};font-family:${fontCSS(b.font)}">${esc(b.text)}</div>`;
    } else if (b.type === "image") {
      inner = b.img
        ? `<img src="${b.img}" style="border-radius:${b.radius}px;opacity:${b.opacity / 100}">`
        : `<div class="imgph" style="border-radius:${b.radius}px;opacity:${b.opacity / 100}">이미지<br>클릭 후 우측에서 업로드<br>혹은 PNG 붙여넣기</div>`;
    } else {
      return "";
    }
    return `<div class="blk" data-id="${b.id}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;transform:rotate(${b.rot || 0}deg);z-index:${doc.blocks.indexOf(b) + 1}">${inner}</div>`;
  }

  function renderOverlay() {
    if (isPreview() || view === "multi") {
      $("#ova").innerHTML = "";
      return;
    }
    const sels = selected().filter((b) => !b.hidden && b.id !== editingId);
    $("#ova").innerHTML =
      sels
        .map(
          (
            b,
          ) => `<div class="selbox" data-sel="${b.id}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;transform:rotate(${b.rot || 0}deg)">
    <span class="hd tl" data-h="tl"></span><span class="hd tr" data-h="tr"></span><span class="hd bl" data-h="bl"></span><span class="hd br" data-h="br"></span>
    ${sels.length === 1 ? `<span class="rh" data-r title="회전 — ⇧=15°"></span><span class="szb">${Math.round(b.w)} × ${Math.round(b.h)}${b.rot ? ` · ${Math.round(b.rot)}°` : ""}</span>` : ""}
  </div>`,
        )
        .join("") +
      '<div class="guide" id="gx"></div><div class="guide" id="gy"></div>';
  }

  /* ---------- 다인용 캔버스 (두 번째 캔버스) ---------- */
  const MULTI_NAMES = [
    "달나라토끼",
    "복숭아우유",
    "민들레",
    "別の世界",
    "zuzu",
    "한밤의라디오",
    "수집가",
    "3호차",
  ];
  function renderMultiCanvas() {
    const cv = $("#canvas"),
      M = doc.multi;
    const qs = questions().filter((b) => !b.hidden);
    const rowH = M.rowH ?? 84,
      gap = M.gap ?? 12,
      heads = M.headW ?? 128;
    const padX = M.padX ?? M.pad ?? 24,
      padY = M.padY ?? M.pad ?? 24;
    /* 행 머리와 첫 응답 칸 사이 간격 — 행 flex gap과 별개라 margin으로 보정 (헤더 행에도 동일 적용해야 열이 맞는다) */
    const headGap = M.headGap ?? gap;
    const headMr = headGap === gap ? "" : `margin-right:${headGap - gap}px;`;
    const tf = fontCSS(M.titleFont || M.font),
      hf = fontCSS(M.headerFont || M.font),
      nf = fontCSS(M.nameFont || M.font);
    const colW = (q) =>
      Math.max(40, Math.round(rowH * (RATIOS[q.ratio] || q.w / q.h || 1)));
    const nW =
      padX * 2 +
      heads +
      (headGap - gap) +
      qs.reduce((a, q) => a + colW(q) + gap, 0);
    const rows = Math.min(8, Math.max(1, M.rows ?? 4));
    const bg = M.inherit
      ? doc.bgType === "gradient"
        ? gradCSS(doc.bgGrad)
        : doc.bgType === "image" && doc.bgImg
          ? `url(${doc.bgImg}) center/cover, ${doc.bg}`
          : doc.bg
      : M.bgType === "gradient"
        ? gradCSS(M.bgGrad)
        : M.bgType === "image" && M.bgImg
          ? `url(${M.bgImg}) center/cover, ${M.bg}`
          : M.bg;
    const titleAlign = M.titleAlign || "left";
    const titleJustify =
      titleAlign === "center"
        ? "center"
        : titleAlign === "right"
          ? "flex-end"
          : "flex-start";
    let html = `<div style="display:flex;justify-content:${titleJustify};padding:${padY}px ${padX}px 6px"><span id="mtitle" style="font-weight:${M.titleWeight ?? 800};font-size:${M.titleSize ?? 26}px;color:${M.titleColor || "#191f28"};text-align:${titleAlign};font-family:${tf};display:inline-block;max-width:100%;line-height:1.25">${esc(M.title)}</span></div>`;
    html +=
      `<div style="display:flex;gap:${gap}px;padding:0 ${padX}px;margin-top:${M.titleGap ?? 10}px"><div style="width:${heads}px;flex-shrink:0;${headMr}"></div>` +
      qs
        .map((q) => {
          const hc = M.headerColor || q.label.color,
            hb = M.headerBg || q.label.bg;
          /* 칩이 열 폭보다 넓으면 열 폭 안에서 줄바꿈 (한글은 단어 단위 keep-all) */
          const wrapSt =
            "max-width:100%;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;text-align:center;line-height:1.4;";
          return `<div style="width:${colW(q)}px;flex-shrink:0;display:flex;justify-content:center;align-items:center">${
            M.headerChip
              ? `<span style="background:${hb};color:${hc};font-size:${M.headerSize ?? 13}px;font-weight:${M.headerWeight ?? 700};font-family:${hf};padding:${M.headerPadY ?? 2}px ${M.headerPadX ?? 10}px;border-radius:${M.headerRadius ?? 999}px;${wrapSt}">${esc(q.label.text)}</span>`
              : `<span style="font-size:${M.headerSize ?? 13}px;font-weight:${M.headerWeight ?? 700};color:${hc};font-family:${hf};${wrapSt}">${esc(q.label.text)}</span>`
          }</div>`;
        })
        .join("") +
      "</div>";
    /* 행 머리(아바타+이름)가 rowH보다 크면 응답 칸 기준 세로 중앙에서 위아래로 삐져나온다 —
     삐져나온 만큼 행 간격을 벌려서 이웃 행과 겹치지 않게 */
    const nameH =
      M.nameOn === false
        ? 0
        : (M.nameSize ?? 14) * 1.4 +
          ((M.nameStyle || "plain") === "chip" ? (M.namePadY ?? 1) * 2 : 0);
    const nameGap = M.nameGap ?? (M.namePos === "below" ? 4 : 8);
    const headAbove = (M.avatarSize ?? 44) / 2;
    const headBelow =
      M.namePos === "below" ? headAbove + nameGap + nameH : headAbove;
    const topExt = Math.max(0, Math.round(headAbove - rowH / 2));
    /* 응답 칸 스타일: 기본은 1인용 문항 설정 상속, 끄면 다인용 전용 값 */
    const cellStyle = (q) => {
      const radius =
        M.cellInherit !== false ? Math.min(q.radius, 16) : (M.cellRadius ?? 12);
      const border =
        M.cellInherit !== false
          ? q.border.on
            ? `border:${q.border.width}px solid ${q.border.color};`
            : ""
          : M.cellBorder?.on
            ? `border:${M.cellBorder.width ?? 1.5}px solid ${M.cellBorder.color || "#191f28"};`
            : "";
      return {
        radius,
        css: `background:${M.cellInherit !== false ? q.fill : M.cellFill || "#ffffff"};border-radius:${radius}px;${border}`,
      };
    };
    /* 항목 이름(인물·곡명): 기본은 각 문항의 1인용 ans 설정 상속, 끄면 다인용 전용 값 */
    const ansCfg = (q) => {
      const inh = M.ansInherit !== false;
      const A = inh ? q.ans || {} : M.ans || {};
      const on = HAS_ANS(q.source) && (inh ? !!q.ans?.on : A.on !== false);
      return { A, on };
    };
    const cellAns = (q) => {
      const { A, on } = ansCfg(q);
      if (!on) return { html: "", clip: false };
      const style = A.style || "plain",
        chip = style === "chip",
        grad = style === "grad";
      const sz = A.size ?? 14,
        wt = A.weight ?? 600,
        al = A.align || "center",
        gv = A.gap ?? 6;
      const inside = A.pos === "inside" || grad;
      const inset = inside ? `${gv}px` : "0";
      const alst =
        al === "center"
          ? "left:50%;transform:translateX(-50%);"
          : al === "right"
            ? `right:${inset};`
            : `left:${inset};`;
      const vst = inside ? `bottom:${gv}px;` : `top:calc(100% + ${gv}px);`;
      const chipSt = chip
        ? `background:${A.bg || "#ffffff"};padding:${A.padY ?? 1}px ${A.padX ?? 8}px;border-radius:${A.radius ?? 999}px;`
        : "";
      const gc = A.gradColor || "#000000";
      const gradEl = grad
        ? `<div style="position:absolute;left:0;right:0;bottom:0;height:${A.gradH ?? 56}px;background:linear-gradient(180deg,${hexA(gc, 0)},${hexA(gc, 0.62)});pointer-events:none"></div>`
        : "";
      return {
        html:
          gradEl +
          `<span style="position:absolute;${alst}${vst}${chipSt}font-size:${sz}px;font-weight:${wt};color:${A.color || (grad ? "#ffffff" : "#8b95a1")};font-family:${fontCSS(A.font || M.font)};white-space:nowrap;line-height:1.4">이름</span>`,
        clip: grad,
      };
    };
    /* 이름이 칸 아래로 매달리면 그만큼도 행 간격을 벌린다 */
    const ansExt = Math.max(
      0,
      ...qs.map((q) => {
        const { A, on } = ansCfg(q);
        if (!on || (A.style || "plain") === "grad" || A.pos === "inside")
          return 0;
        return Math.round(
          (A.gap ?? 6) +
            (A.size ?? 14) * 1.4 +
            ((A.style || "plain") === "chip" ? (A.padY ?? 1) * 2 : 0) +
            2,
        );
      }),
    );
    const botExt = Math.max(0, Math.round(headBelow - rowH / 2), ansExt);
    for (let i = 0; i < rows; i++) {
      /* display:block 필수 — '사진 아래' 모드에선 flex 컨테이너 밖이라 인라인이면 width/height가 무시돼 사라진다 */
      const av = `<span style="display:block;box-sizing:border-box;width:${M.avatarSize}px;height:${M.avatarSize}px;border-radius:${M.avatarRadius}px;background-color:#e9ecef;background-image:url('${DEFAULT_AVATAR}');background-position:center;background-size:cover;background-repeat:no-repeat;flex-shrink:0;${M.avatarBorder?.on ? `border:${M.avatarBorder.width ?? 1.5}px solid ${M.avatarBorder.color || "#000000"};` : ""}"></span>`;
      const nameChip =
        (M.nameStyle || "plain") === "chip"
          ? `background:${M.nameBg || "#ffffff"};padding:${M.namePadY ?? 1}px ${M.namePadX ?? 8}px;border-radius:${M.nameRadius ?? 999}px;`
          : "";
      /* '사진 아래' 모드: 사진을 응답 칸과 정확히 세로 중앙 정렬하고, 이름은 사진 아래로 매달린다
       (묶음 전체를 중앙 정렬하면 사진이 칸보다 위로 밀려 보인다) */
      const nameAbs =
        M.namePos === "below"
          ? `position:absolute;top:calc(100% + ${nameGap}px);left:50%;transform:translateX(-50%);`
          : "";
      const nameEl =
        M.nameOn === false
          ? ""
          : `<span style="${nameAbs}font-size:${M.nameSize ?? 14}px;font-weight:${M.nameWeight ?? 700};color:${M.nameColor || "#191f28"};font-family:${nf};${nameChip}white-space:nowrap;${M.namePos === "below" ? "" : "overflow:hidden;text-overflow:ellipsis;max-width:100%"}">${MULTI_NAMES[i % MULTI_NAMES.length]}</span>`;
      const headCell =
        M.namePos === "below"
          ? `<div style="width:${heads}px;height:${rowH}px;flex-shrink:0;${headMr}display:flex;align-items:center;justify-content:center;overflow:visible"><div style="position:relative;flex-shrink:0">${av}${nameEl}</div></div>`
          : `<div style="width:${heads}px;height:${rowH}px;flex-shrink:0;${headMr}display:flex;align-items:center;gap:${nameGap}px;overflow:visible">${av}${nameEl}</div>`;
      html +=
        `<div style="display:flex;align-items:center;gap:${gap}px;padding:0 ${padX}px;margin-top:${(i === 0 ? (M.headerGap ?? gap) : gap + botExt) + topExt}px">` +
        headCell +
        qs
          .map((q) => {
            const ca = cellAns(q);
            const cs = cellStyle(q);
            /* 직접 올린 빈 응답 이미지만 셀 전체를 채운다. 기본값은 조용한 빈 칸으로 둔다. */
            const emptyImg = doc.emptyImg
              ? `<img src="${doc.emptyImg}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:${cs.radius}px;pointer-events:none" alt="">`
              : "";
            return `<div style="width:${colW(q)}px;height:${rowH}px;flex-shrink:0;box-sizing:border-box;position:relative;${ca.clip || doc.emptyImg ? "overflow:hidden;" : ""}${cs.css}">${emptyImg}${ca.html}</div>`;
          })
          .join("") +
        "</div>";
    }
    html += `<div style="height:${padY + botExt}px"></div>`;
    cv.style.background = bg;
    /* 다인용 판은 항상 자동 크기 — 취합 높이는 응답자 수 종속이라 고정 비율을 제공하지
       않는다 (2026-07-20 결정: 적으면 여백, 많으면 축소라 어느 쪽도 못생김) */
    cv.style.width = nW + "px";
    cv.style.height = "auto";
    cv.innerHTML =
      html +
      '<span class="wm"><img src="/logo_with_typo.svg" alt="ducktility"></span>';
    $("#fname").innerHTML =
      `다인용 캔버스 <small>자동 크기 · 취합 미리보기 · 한 장에 최대 8명 · 열 순서 = 문항 레이어 순서 · 안 만지면 1인용 테마 상속</small>`;
    renderOverlay();
    const mqEl = $("#mqLayer");
    if (mqEl) mqEl.innerHTML = "";
  }

  function renderMultiProps(el) {
    const M = doc.multi;
    el.innerHTML = `
    <div class="psec"><div class="ptitle"><b>다인용 캔버스</b><span class="pill">취합</span></div>
      <p class="psub">취합 이미지를 꾸미는 두 번째 캔버스예요.<br>열 = 문항 · 순서는 좌측 '열 순서' 드래그로.<br>응답자 행은 반복 요소 — 한 번 스타일하면 모든 행에 적용돼요.<br><br>판 크기는 콘텐츠에 맞춰 자동이에요.<br>취합 이미지 한 장에 최대 8명 — 넘으면 여러 장으로 나뉘어 저장돼요.</p></div>
    <div class="psec"><div class="pt">캔버스 패딩</div>
      <div class="frow2">${fin("패딩 가로", "m:padX", M.padX ?? M.pad ?? 24, 'min="0" max="120"')}${fin("패딩 세로", "m:padY", M.padY ?? M.pad ?? 24, 'min="0" max="120"')}</div>
      <p class="psub">제목·행·열 전체 콘텐츠와 판 가장자리 사이 여백이에요.</p></div>
    <div class="psec"><div class="pt">배경</div>
      ${togRow("1인용 테마 상속", "m:inherit", M.inherit)}
      ${
        M.inherit
          ? ""
          : `
        ${finSel("타입", "m:bgType", M.bgType || "solid", [
          { v: "solid", l: "단색" },
          { v: "gradient", l: "그라데이션" },
          { v: "image", l: "이미지" },
        ])}
        ${(M.bgType || "solid") === "solid" ? finColor("색", "m:bg", M.bg) : ""}
        ${M.bgType === "gradient" ? `<div class="frow2">${finColor("시작", "m:bgGrad.from", M.bgGrad.from)}${finColor("끝", "m:bgGrad.to", M.bgGrad.to)}</div>${fin("방향°", "m:bgGrad.angle", M.bgGrad.angle ?? 135, 'min="0" max="360"')}` : ""}
        ${M.bgType === "image" ? `<button class="pbtn" data-act="mbgimg">${I.imageUp} ${M.bgImg ? "이미지 바꾸기" : "이미지 업로드"}</button>${M.bgImg ? '<button class="pbtn" data-act="mbgimg-del">이미지 제거</button>' : ""}` : ""}`
      }</div>
    <div class="psec"><div class="pt">취합 제목</div>
      <label class="fin"><span>T</span><input type="text" data-k="m:title" value="${esc(M.title)}"></label>
      <div class="frow2">${fin("크기", "m:titleSize", M.titleSize ?? 26, 'min="10"')}${finSel("굵기", "m:titleWeight", String(M.titleWeight ?? 800), ["400", "500", "600", "700", "800"])}</div>
      <div class="frow2">${finSel(
        "정렬",
        "m:titleAlign",
        M.titleAlign || "left",
        [
          { v: "left", l: "왼쪽" },
          { v: "center", l: "가운데" },
          { v: "right", l: "오른쪽" },
        ],
      )}${finColor("컬러", "m:titleColor", M.titleColor || "#191f28")}</div>
      ${fontSel("m:titleFont", M.titleFont || M.font)}
      <p class="psub">여기 값은 기본값이에요 — 총대가 세션을 만들 때 제목을 바꿀 수 있어요.</p></div>
    <div class="psec"><div class="pt">문항 이름 헤더</div>
      <div class="frow2">${fin("제목과 간격", "m:titleGap", M.titleGap ?? 10, 'min="0" max="120"')}${fin("응답과 간격", "m:headerGap", M.headerGap ?? M.gap ?? 12, 'min="0" max="120"')}</div>
      ${togRow("배경 칩", "m:headerChip", M.headerChip)}
      <div class="frow2">${fin("크기", "m:headerSize", M.headerSize ?? 13, 'min="8"')}${finSel("굵기", "m:headerWeight", String(M.headerWeight ?? 700), ["400", "500", "600", "700", "800"])}</div>
      <div class="frow2">${fontSel("m:headerFont", M.headerFont || M.font)}${finColor("글자색", "m:headerColor", M.headerColor || "#000000")}</div>
      ${
        M.headerChip
          ? `
        <div class="frow2">${finColor("칩 배경", "m:headerBg", M.headerBg || "#f2f4f6")}${fin("칩 라운드", "m:headerRadius", M.headerRadius ?? 999, 'min="0"')}</div>
        <div class="frow2">${fin("패딩 가로", "m:headerPadX", M.headerPadX ?? 10, 'min="0"')}${fin("패딩 세로", "m:headerPadY", M.headerPadY ?? 2, 'min="0"')}</div>`
          : ""
      }
      <p class="psub">색을 안 만지면 각 문항 라벨의 색을 따라가요.</p></div>
    <div class="psec"><div class="pt">응답자 프로필 사진 — 반복 요소</div>
      <div class="frow2">${fin("크기", "m:avatarSize", M.avatarSize, 'min="20" max="90"')}${fin("라운드", "m:avatarRadius", M.avatarRadius, 'min="0"')}</div>
      ${togRow("사진 테두리", "m:avatarBorder.on", M.avatarBorder?.on)}
      ${M.avatarBorder?.on ? `<div class="frow2">${finColor("색", "m:avatarBorder.color", M.avatarBorder.color || "#000000")}${fin("굵기", "m:avatarBorder.width", M.avatarBorder.width ?? 1.5, 'min="0.5" step="0.5"')}</div>` : ""}</div>
    <div class="psec"><div class="pt">응답자 이름</div>
      ${togRow("이름 보이기", "m:nameOn", M.nameOn !== false)}
      ${
        M.nameOn === false
          ? ""
          : `
        <div class="frow2">
          ${finSel("위치", "m:namePos", M.namePos || "side", [
            { v: "side", l: "사진 옆" },
            { v: "below", l: "사진 아래" },
          ])}
          ${finSel("스타일", "m:nameStyle", M.nameStyle || "plain", [
            { v: "plain", l: "글자만" },
            { v: "chip", l: "배경 칩" },
          ])}
        </div>
        <div class="frow2">${fin("사진과 간격", "m:nameGap", M.nameGap ?? (M.namePos === "below" ? 4 : 8), 'min="0" max="40"')}</div>
        <div class="frow2">${fin("크기", "m:nameSize", M.nameSize ?? 14, 'min="8"')}${finSel("굵기", "m:nameWeight", String(M.nameWeight ?? 700), ["400", "500", "600", "700", "800"])}</div>
        <div class="frow2">${fontSel("m:nameFont", M.nameFont || M.font)}${finColor("글자색", "m:nameColor", M.nameColor || "#191f28")}</div>
        ${
          (M.nameStyle || "plain") === "chip"
            ? `
          <div class="frow2">${finColor("칩 배경", "m:nameBg", M.nameBg || "#ffffff")}${fin("칩 라운드", "m:nameRadius", M.nameRadius ?? 999, 'min="0"')}</div>
          <div class="frow2">${fin("패딩 가로", "m:namePadX", M.namePadX ?? 8, 'min="0"')}${fin("패딩 세로", "m:namePadY", M.namePadY ?? 1, 'min="0"')}</div>`
            : ""
        }`
      }</div>
    <div class="psec"><div class="pt">응답 칸 — 반복 요소</div>
      ${togRow("1인용 스타일 상속", "m:cellInherit", M.cellInherit !== false)}
      ${
        M.cellInherit !== false
          ? '<p class="psub">채우기·라운드·테두리를 각 문항의 1인용 설정에서 가져와요.</p>'
          : `
        <div class="frow2">${finColor("채우기", "m:cellFill", M.cellFill || "#ffffff")}${fin("라운드", "m:cellRadius", M.cellRadius ?? 12, 'min="0" max="100"')}</div>
        ${togRow("테두리", "m:cellBorder.on", M.cellBorder?.on)}
        ${M.cellBorder?.on ? `<div class="frow2">${finColor("색", "m:cellBorder.color", M.cellBorder.color || "#191f28")}${fin("굵기", "m:cellBorder.width", M.cellBorder.width ?? 1.5, 'min="0.5" step="0.5"')}</div>` : ""}`
      }
      <p class="psub">칸의 가로:세로 비율은 항상 1인용 문항을 따라요.</p></div>
    <div class="psec"><div class="pt">빈 응답 이미지</div>
      <div style="display:flex;align-items:center;gap:8px">
        <img src="${doc.emptyImg || "/empty.webp"}" alt="" style="width:36px;height:36px;object-fit:contain;border:1px solid var(--g100);border-radius:8px;flex-shrink:0">
        <button class="pbtn" data-act="emptyimg" style="flex:1">${doc.emptyImg ? "이미지 바꾸기" : "이미지 업로드"}</button>
        ${doc.emptyImg ? '<button class="pbtn" data-act="emptyimg-del" style="flex:1">기본 텅으로</button>' : ""}
      </div>
      <p class="psub">응답자가 "텅"을 고르거나 건너뛴 칸에 표시돼요.<br>기본값은 텅 이미지예요.</p></div>
    <div class="psec"><div class="pt">항목 이름 — 반복 요소 <span class="varchip">인물 · 곡명 · 선택지</span></div>
      ${togRow("1인용 설정 상속", "m:ansInherit", M.ansInherit !== false)}
      ${
        M.ansInherit !== false
          ? '<p class="psub">보이기·위치·스타일을 각 문항의 1인용 항목 이름 설정에서 가져와요.</p>'
          : `
        ${togRow("이름 보이기", "m:ans.on", M.ans?.on !== false)}
        ${
          M.ans?.on === false
            ? ""
            : `
          <div class="frow2">
            ${finSel("위치", "m:ans.pos", M.ans?.pos || "bottom", [
              { v: "bottom", l: "아래" },
              { v: "inside", l: "안쪽" },
            ])}
            ${finSel("정렬", "m:ans.align", M.ans?.align || "center", [
              { v: "left", l: "왼쪽" },
              { v: "center", l: "가운데" },
              { v: "right", l: "오른쪽" },
            ])}
          </div>
          <div class="frow2">${fin("크기", "m:ans.size", M.ans?.size ?? 14, 'min="6"')}${finSel("굵기", "m:ans.weight", String(M.ans?.weight ?? 600), ["400", "500", "600", "700", "800"])}</div>
          <div class="frow2">${fontSel("m:ans.font", M.ans?.font || M.font)}${finColor("컬러", "m:ans.color", M.ans?.color || ((M.ans?.style || "plain") === "grad" ? "#ffffff" : "#8b95a1"))}</div>
          <div class="frow2">${finSel("스타일", "m:ans.style", M.ans?.style || "plain", [{ v: "plain", l: "글자만" }, { v: "chip", l: "배경 칩" }, ...(M.ans?.pos === "inside" ? [{ v: "grad", l: "하단 그라데이션" }] : [])])}${fin("간격", "m:ans.gap", M.ans?.gap ?? 6, 'min="0"')}</div>
          ${
            (M.ans?.style || "plain") === "chip"
              ? `
            <div class="frow2">${finColor("칩 배경", "m:ans.bg", M.ans?.bg || "#ffffff")}${fin("칩 라운드", "m:ans.radius", M.ans?.radius ?? 999, 'min="0"')}</div>
            <div class="frow2">${fin("패딩 가로", "m:ans.padX", M.ans?.padX ?? 8, 'min="0"')}${fin("패딩 세로", "m:ans.padY", M.ans?.padY ?? 1, 'min="0"')}</div>`
              : ""
          }
          ${
            (M.ans?.style || "plain") === "grad"
              ? `
            <div class="frow2">${finColor("그라데이션 색", "m:ans.gradColor", M.ans?.gradColor || "#000000")}${fin("그라데이션 높이", "m:ans.gradH", M.ans?.gradH ?? 56, 'min="16"')}</div>
            <p class="psub">칸 안쪽 하단에 스크림처럼 얹혀요 — 이름 색 기본값은 흰색.<br>위치가 '안쪽'일 때만 쓸 수 있어요.</p>`
              : ""
          }`
        }`
      }
      </div>
    <div class="psec"><div class="pt">행 배치</div>
      <div class="frow2">${fin("행 머리 폭", "m:headW", M.headW ?? 128, 'min="60" max="260"')}${fin("행 높이", "m:rowH", M.rowH ?? 84, 'min="40" max="200"')}</div>
      <div class="frow2">${fin("간격", "m:gap", M.gap ?? 12, 'min="0" max="60"')}${fin("행 수(미리보기)", "m:rows", M.rows ?? 4, 'min="1" max="8"')}</div>
      <div class="frow2">${fin("머리-응답 간격", "m:headGap", M.headGap ?? M.gap ?? 12, 'min="0" max="120"')}</div>
      <p class="psub">머리-응답 간격 = 응답자 프로필과 첫 응답 칸 사이 여백.<br>안 만지면 행 간격을 따라가요.</p></div>`;
  }

  function renderCanvas() {
    if (view === "multi") {
      renderMultiCanvas();
      return;
    }
    const cv = $("#canvas"),
      H = canvasH(),
      W = cvW();
    cv.style.width = W + "px";
    cv.style.height = H + "px";
    const t = doc.bgType || "solid";
    cv.style.background =
      t === "image" && doc.bgImg
        ? `url(${doc.bgImg}) center/cover, ${doc.bg}`
        : t === "gradient"
          ? gradCSS(doc.bgGrad)
          : doc.bg;
    /* 서비스 워터마크 — 유저 크레딧(credit 블록)과 별개로 항상 우측 하단. 숨기기 = 유료 기능(예정) */
    cv.innerHTML =
      doc.blocks.map(blockHTML).join("") +
      '<span class="wm"><img src="/logo_with_typo.svg" alt="ducktility"></span>';
    $("#fname").innerHTML =
      `취향표 캔버스 <small>${W} × ${doc.preset === "자동" ? "자동(" + H + ")" : H} · ${doc.preset}</small>`;
    renderOverlay();
  }

  function renderLayers() {
    /* Figma처럼 목록 맨 위 = 캔버스 맨 앞 — 배열을 역순으로 표시 (z-index = 배열 인덱스)
       다인용 모드에서는 열 순서 도구이므로 문항만 보여준다 */
    $("#layers").innerHTML = [...doc.blocks]
      .filter(
        (b) =>
          b.type !== "spacer" && (view !== "multi" || b.type === "question"),
      )
      .reverse()
      .map((b) => {
        const base =
          b.type === "question"
            ? b.label.text
            : b.type === "text"
              ? b.text.length > 12
                ? b.text.slice(0, 12) + "…"
                : b.text
              : "이미지";
        const nm =
          b.type === "question"
            ? `Q${qnum(b)} ${b.name || base}`
            : b.name || base;
        return `<div class="lr ${sel.has(b.id) ? "on" : ""} ${b.hidden ? "dim" : ""} ${b.locked ? "lk" : ""}" data-id="${b.id}" draggable="true">
      <span class="lic">${I[b.type] || I.image}</span><span class="lnm" title="더블클릭 = 이름 변경">${esc(nm)}</span>
      <span class="lact"><button data-a="lock" title="${b.locked ? "잠금 해제" : "잠금"}">${b.locked ? I.lock : I.unlock}</button><button data-a="eye" title="숨김">${b.hidden ? I.eyeOff : I.eye}</button><button data-a="up" title="앞으로">${I.up}</button><button data-a="dn" title="뒤로">${I.down}</button><button data-a="del" title="삭제">${I.x}</button></span>
    </div>`;
      })
      .join("");
  }

  const fin = (lb, k, v, extra) =>
    `<label class="fin"><span>${lb}</span><input type="number" data-k="${k}" value="${v}" ${extra || ""}></label>`;
  const finSel = (lb, k, v, opts) =>
    `<label class="fin"><span>${lb}</span><select data-k="${k}">${opts
      .map((o) => {
        const val = o.v ?? o,
          lab = o.l ?? o;
        return `<option value="${val}" ${String(val) === String(v) ? "selected" : ""}>${lab}</option>`;
      })
      .join("")}</select></label>`;
  const finColor = (lb, k, v) =>
    `<label class="fin"><span>${lb}</span><input type="color" data-k="${k}" value="${v}"><input type="text" data-k="${k}" value="${v}" style="text-transform:uppercase"></label>`;
  /* 폰트 셀렉트 — 네이티브 select는 숨겨서 값·change 이벤트 소스로만 쓰고,
     보이는 UI는 .fsel-btn + 폰트 미리보기 팝오버(.fsel-pop, 위임 클릭에서 생성) */
  const fontSel = (k, v) => {
    const cur = FONTS[v || "pretendard"] ? v || "pretendard" : "pretendard";
    return `<label class="fin fsel"><span>폰트</span><select data-k="${k}" class="fsel-native" tabindex="-1" aria-hidden="true">${Object.keys(
      FONTS,
    )
      .map(
        (f) =>
          `<option value="${f}" ${f === cur ? "selected" : ""}>${FONTS[f].l}</option>`,
      )
      .join(
        "",
      )}</select><button type="button" class="fsel-btn" style="font-family:${FONTS[cur].v}"><span class="fsel-lab">${FONTS[cur].l}</span>${I.caret}</button></label>`;
  };
  const togRow = (lb, k, on, small) =>
    `<div class="ctog">${lb}${small ? ` <small style="color:var(--g400);font-weight:600">${small}</small>` : ""}<span class="sp"></span><button class="tog ${on ? "on" : ""}" data-tog="${k}"></button></div>`;
  const ALN = `<div class="alnrow"><button data-act="al-l" title="왼쪽">${I.alignL}</button><button data-act="al-c" title="가로 중앙">${I.alignC}</button><button data-act="al-r" title="오른쪽">${I.alignR}</button><button data-act="al-t" title="위">${I.alignT}</button><button data-act="al-m" title="세로 중앙">${I.alignM}</button><button data-act="al-b" title="아래">${I.alignB}</button></div>`;

  function renderProps() {
    closeFsel(); /* 패널 재렌더 시 떠 있는 폰트 팝오버 정리 */
    const el = $("#props"),
      s = selected();
    if (view === "multi") {
      renderMultiProps(el);
      return;
    }
    if (s.length === 0) {
      el.innerHTML = `
      <div class="psec"><div class="ptitle"><b>캔버스</b><span class="pill">선택 없음</span></div></div>
      <div class="psec"><div class="pt">판 크기</div>
        <div class="seg wrap">${Object.keys(PRESETS)
          .map(
            (p) =>
              `<button class="${doc.preset === p ? "on" : ""}" data-preset="${p}">${p}</button>`,
          )
          .join("")}</div>
        <div class="frow2">
          <label class="fin"><span>W</span><input type="number" data-k="c:w" value="${doc.w}" min="100" max="2000"></label>
          <label class="fin"><span>H</span><input type="number" data-k="c:h" value="${canvasH()}" min="100" max="2000"></label>
        </div>
        <p class="psub">자유 크기 100–2000px — 숫자를 직접 고치면 프리셋이 해제돼요${doc.preset === "자유" ? " · <b>지금 자유 크기</b>" : ""}.</p>
      </div>
      <div class="psec"><div class="pt">배경</div>
        <div class="seg">${[
          ["solid", "단색"],
          ["gradient", "그라데이션"],
          ["image", "이미지"],
        ]
          .map(
            ([v, l]) =>
              `<button class="${(doc.bgType || "solid") === v ? "on" : ""}" data-bgtype="${v}">${l}</button>`,
          )
          .join("")}</div>
        ${(doc.bgType || "solid") === "solid" ? finColor("색", "c:bg", doc.bg) : ""}
        ${
          doc.bgType === "gradient"
            ? `
          <div class="frow2">${finColor("시작", "c:bgGrad.from", doc.bgGrad.from)}${finColor("끝", "c:bgGrad.to", doc.bgGrad.to)}</div>
          ${fin("방향°", "c:bgGrad.angle", doc.bgGrad.angle ?? 135, 'min="0" max="360"')}`
            : ""
        }
        ${
          doc.bgType === "image"
            ? `
          <button class="pbtn" data-act="bgimg">${I.imageUp} ${doc.bgImg ? "이미지 바꾸기" : "이미지 업로드"}</button>
          ${doc.bgImg ? '<button class="pbtn" data-act="bgimg-del">이미지 제거</button>' : ""}
          <p class="psub">캔버스에 꽉 차게 깔려요.</p>`
            : ""
        }
      </div>
      <div class="psec"><div class="pt">서비스 워터마크</div>
        <div class="ctog">덕틸리티 로고 <small style="color:var(--g400);font-weight:600">우측 하단</small><span class="sp"></span><button class="tog on" disabled style="opacity:.45;cursor:not-allowed" title="숨기기는 유료 기능으로 제공 예정"></button></div>
        <p class="psub">제작자 크레딧과 별개로 항상 표시돼요.<br>숨기기는 유료 기능으로 제공 예정 ${I.lock}</p>
      </div>
      <div class="psec"><p class="psub">블럭을 클릭하면 그 블럭의 속성이 여기 열려요.<br>문항의 레이어 순서 = 응답 순서 · 다인용 취합 순서.</p>
      <p class="psub">판 크기를 줄여 밖으로 나간 블럭은 잘려 보여요.<br>레이어 패널에서 선택하면 파란 박스가 떠서 캔버스 안으로 끌어올 수 있어요.</p></div>`;
      return;
    }
    if (s.length > 1) {
      el.innerHTML = `
      <div class="psec"><div class="ptitle"><b>${s.length}개 선택</b><span class="pill">다중</span></div>${ALN}</div>
      <div class="psec"><div class="pt">그리드 정렬 — 도구일 뿐, 묶이지 않아요</div>
        <div class="frow2">
          <label class="fin"><span>열</span><input type="number" id="gcols" value="3" min="1"></label>
          <label class="fin"><span>간격</span><input type="number" id="ggap" value="16" min="0"></label>
        </div>
        <button class="pbtn" data-act="grid">${I.grid} 그리드로 정렬</button>
        <p class="psub">정렬 후에도 블럭은 개별로 드래그돼요.</p>
      </div>`;
      return;
    }
    const b = s[0];
    const posSize = `<div class="frow2">
      ${fin("X", "x", Math.round(b.x))}${fin("Y", "y", Math.round(b.y))}
      ${fin("W", "w", Math.round(b.w))}${fin("H", "h", Math.round(b.h))}
      ${fin("∠", "rot", b.rot || 0)}${fin("◜", "radius", b.radius)}
    </div>`;
    if (b.type === "question") {
      el.innerHTML = `
      <div class="psec"><div class="ptitle"><b>문항 블럭 — Q${qnum(b)}</b><span class="pill">선택됨</span></div>${ALN}${posSize}
        <p class="psub">도형처럼 자유 배치 — 드래그 · 핸들 · 스냅 가이드</p></div>
      <div class="psec"><div class="pt">응답 설정</div>
        <label class="fin"><span>소스</span><select data-k="source">${Object.keys(
          SRC,
        )
          .map(
            (k) =>
              `<option value="${k}" ${b.source === k ? "selected" : ""}>${SRC[k]}</option>`,
          )
          .join("")}</select></label>
        <div class="frow2">
          ${finSel("비율", "ratio", b.ratio, Object.keys(RATIOS))}
          <div class="fin"><span>순서</span><b style="flex:1">Q${qnum(b)}</b><button data-act="ord-up" style="color:var(--g400);font-weight:800">${I.minus}</button><button data-act="ord-dn" style="color:var(--g400);font-weight:800">${I.plus}</button></div>
        </div>
        <p class="psub">순서는 응답 플로우 · 다인용 취합에 쓰여요 — 위치와 무관</p></div>
      ${
        b.source === "options"
          ? `
      <div class="psec"><div class="pt">선택지${b.options?.length ? ` (${b.options.length})` : ""}</div>
        <div class="optlist">
          ${(b.options || [])
            .map(
              (o, i) => `
            <div class="optrow">
              <button class="optimg" data-act="opt-img:${i}" title="이미지 업로드">${o.img ? `<img src="${o.img}">` : I.imageUp}</button>
              <input type="text" data-k="options.${i}.label" value="${esc(o.label || "")}" placeholder="이름">
              <button data-act="opt-up:${i}" title="위로">${I.up}</button>
              <button data-act="opt-dn:${i}" title="아래로">${I.down}</button>
              <button data-act="opt-del:${i}" title="삭제">${I.x}</button>
            </div>`,
            )
            .join("")}
        </div>
        <button class="pbtn" data-act="opt-add">＋ 선택지 추가</button>
        <p class="psub">이미지 + 이름으로 구성 — 응답자는 이 중 하나를 고르거나 "텅"을 골라요.</p>
      </div>`
          : ""
      }
      <div class="psec"><div class="pt">채우기 (빈 상태)</div>${finColor("색", "fill", b.fill)}</div>
      <div class="psec">${togRow("테두리", "border.on", b.border.on)}
        ${b.border.on ? `<div class="frow2">${finColor("색", "border.color", b.border.color)}${fin("굵기", "border.width", b.border.width, 'min="0"')}</div>` : ""}</div>
      <div class="psec"><div class="pt">라벨 — 컴포넌트 속성 <span class="varchip">◇ 테마</span></div>
        ${togRow("문항 이름 보이기", "label.on", b.label.on)}
        ${
          b.label.on
            ? `
          <label class="fin"><span>T</span><input type="text" data-k="label.text" value="${esc(b.label.text)}"></label>
          <div class="frow2">
            ${finSel("위치", "label.pos", b.label.pos, [
              { v: "corner", l: "모서리(안)" },
              { v: "top", l: "위" },
              { v: "bottom", l: "아래" },
            ])}
            ${finSel(
              "정렬",
              "label.align",
              b.label.align || (b.label.pos === "corner" ? "right" : "left"),
              [
                { v: "left", l: "왼쪽" },
                { v: "center", l: "가운데" },
                { v: "right", l: "오른쪽" },
              ],
            )}
          </div>
          ${finSel("스타일", "label.style", b.label.style, [
            { v: "chip", l: "배경 칩" },
            { v: "plain", l: "글자만" },
          ])}
          <div class="frow2">${fin("크기", "label.size", b.label.size, 'min="6"')}${finSel("굵기", "label.weight", String(b.label.weight ?? 700), ["400", "500", "600", "700", "800"])}</div>
          <div class="frow2">${finColor("컬러", "label.color", b.label.color)}${fin("간격", "label.gap", b.label.gap ?? 6, 'min="0"')}</div>
          ${fontSel("label.font", b.label.font)}
          ${
            b.label.style === "chip"
              ? `
            <div class="frow2">${finColor("칩 배경", "label.bg", b.label.bg)}${fin("칩 라운드", "label.radius", b.label.radius ?? 999, 'min="0"')}</div>
            <div class="frow2">${fin("패딩 가로", "label.padX", b.label.padX ?? 8, 'min="0"')}${fin("패딩 세로", "label.padY", b.label.padY ?? 2, 'min="0"')}</div>`
              : ""
          }`
            : ""
        }
        ${HAS_ANS(b.source) ? togRow("항목 이름 보이기", "ans.on", b.ans.on, "인물 · 곡명 · 선택지") : '<p class="psub">이 소스는 항목 이름이 없어요.<br>항목 이름은 인물·곡명·선택지 소스에서만 표시돼요.</p>'}
        ${
          HAS_ANS(b.source) && b.ans.on
            ? `
          <div class="frow2">
            ${finSel("위치", "ans.pos", b.ans.pos, [
              { v: "bottom", l: "아래" },
              { v: "inside", l: "안쪽" },
            ])}
            ${finSel("정렬", "ans.align", b.ans.align || "center", [
              { v: "left", l: "왼쪽" },
              { v: "center", l: "가운데" },
              { v: "right", l: "오른쪽" },
            ])}
          </div>
          <div class="frow2">
            ${fin("크기", "ans.size", b.ans.size ?? 14, 'min="6"')}
            ${finSel("굵기", "ans.weight", String(b.ans.weight ?? 600), ["400", "500", "600", "700", "800"])}
          </div>
          <div class="frow2">${fontSel("ans.font", b.ans.font)}${finColor("컬러", "ans.color", b.ans.color || "#8b95a1")}</div>
          <div class="frow2">${finSel("스타일", "ans.style", b.ans.style || "plain", [{ v: "plain", l: "글자만" }, { v: "chip", l: "배경 칩" }, ...(b.ans.pos === "inside" ? [{ v: "grad", l: "하단 그라데이션" }] : [])])}${fin("간격", "ans.gap", b.ans.gap ?? 6, 'min="0"')}</div>
          ${
            (b.ans.style || "plain") === "chip"
              ? `
            <div class="frow2">${finColor("칩 배경", "ans.bg", b.ans.bg || "#ffffff")}${fin("칩 라운드", "ans.radius", b.ans.radius ?? 999, 'min="0"')}</div>
            <div class="frow2">${fin("패딩 가로", "ans.padX", b.ans.padX ?? 8, 'min="0"')}${fin("패딩 세로", "ans.padY", b.ans.padY ?? 1, 'min="0"')}</div>`
              : ""
          }
          ${
            (b.ans.style || "plain") === "grad"
              ? `
            <div class="frow2">${finColor("그라데이션 색", "ans.gradColor", b.ans.gradColor || "#000000")}${fin("그라데이션 높이", "ans.gradH", b.ans.gradH ?? 56, 'min="16"')}</div>
            <p class="psub">응답 안쪽 하단에 스크림처럼 얹혀요 — 이름 색 기본값은 흰색.<br>위치가 '안쪽'일 때만 쓸 수 있어요.</p>`
              : ""
          }`
            : ""
        }
        <p class="psub">텍스트를 입력하면 캔버스에 즉시 반영 — Figma 컴포넌트의 text property처럼.</p></div>`;
    } else if (b.type === "text") {
      el.innerHTML = `
      <div class="psec"><div class="ptitle"><b>글</b><span class="pill">선택됨</span></div>${ALN}${posSize}</div>
      <div class="psec"><div class="pt">내용</div>
        <label class="fin" style="align-items:flex-start"><span style="padding-top:3px">T</span><textarea data-k="text" rows="2">${esc(b.text)}</textarea></label>
        <p class="psub">여러 줄 지원 — 캔버스에서 더블클릭해도 바로 편집돼요.</p></div>
      <div class="psec"><div class="pt">타이포그래피 <span class="varchip">◇ 테마</span></div>
        ${fontSel("font", b.font)}
        <div class="frow2">${fin("크기", "tsize", b.tsize, 'min="6"')}${finSel("굵기", "tweight", String(b.tweight), ["400", "500", "600", "700", "800"])}</div>
        ${finSel("정렬", "talign", b.talign, [
          { v: "left", l: "왼쪽" },
          { v: "center", l: "가운데" },
          { v: "right", l: "오른쪽" },
        ])}
        ${finColor("컬러", "tcolor", b.tcolor)}</div>`;
    } else if (b.type === "image") {
      el.innerHTML = `
      <div class="psec"><div class="ptitle"><b>이미지</b><span class="pill">선택됨</span></div>${ALN}${posSize}</div>
      <div class="psec"><div class="pt">이미지</div>
        <button class="pbtn" data-act="img">${I.imageUp} ${b.img ? "이미지 바꾸기" : "이미지 업로드"}</button>
        <label class="fin"><span>불투명</span><input type="range" data-k="opacity" min="10" max="100" value="${b.opacity}"></label>
        <p class="psub">투명 PNG를 올리면 스티커처럼 쓸 수 있어요 — 붙여넣기(⌘V)도 돼요.</p></div>`;
    } else {
      el.innerHTML = `<div class="psec"><div class="ptitle"><b>지원하지 않는 블록</b><span class="pill">선택됨</span></div>
      <p class="psub">이전 버전에서 남은 블록이에요. 삭제하고 문항·글·이미지 블록으로 다시 구성해 주세요.</p></div>`;
    }
  }

  function renderAll() {
    const ct = $("#crumbTitle");
    if (ct) ct.textContent = doc.title || "2026 하반기 ___ 취향표";
    renderCanvas();
    renderLayers();
    renderProps();
  }
  function clearSelection() {
    if (editingId) stopEdit();
    if (!sel.size) {
      renderProps();
      return;
    }
    sel.clear();
    renderAll();
  }

  /* ---------- selection ---------- */
  function select(id, add) {
    if (!id || !byId(id)) return;
    if (add) {
      sel.has(id) ? sel.delete(id) : sel.add(id);
    } else if (!sel.has(id)) {
      sel = new Set([id]);
    }
    renderAll();
  }

  /* ---------- drag / resize / snap ---------- */
  let drag = null;
  function snapLines(exclude) {
    const H = canvasH(),
      W = cvW(),
      vx = [0, W / 2, W],
      hy = [0, H / 2, H];
    visible().forEach((b) => {
      if (exclude.has(b.id)) return;
      vx.push(b.x, b.x + b.w / 2, b.x + b.w);
      hy.push(b.y, b.y + b.h / 2, b.y + b.h);
    });
    return { vx, hy };
  }
  function applySnap(b, nx, ny, lines) {
    let gx = null,
      gy = null,
      bx = nx,
      by = ny;
    const edgesX = (d) => [d, d + b.w / 2, d + b.w],
      edgesY = (d) => [d, d + b.h / 2, d + b.h];
    let best = 8 / zoom;
    edgesX(nx).forEach((e, i) =>
      lines.vx.forEach((l) => {
        if (Math.abs(l - e) < best) {
          best = Math.abs(l - e);
          bx = nx + (l - e);
          gx = l;
        }
      }),
    );
    best = 8 / zoom;
    edgesY(ny).forEach((e, i) =>
      lines.hy.forEach((l) => {
        if (Math.abs(l - e) < best) {
          best = Math.abs(l - e);
          by = ny + (l - e);
          gy = l;
        }
      }),
    );
    return { x: bx, y: by, gx, gy };
  }
  function showGuides(gx, gy) {
    const ex = $("#gx"),
      ey = $("#gy");
    if (ex) {
      ex.style.display = gx == null ? "none" : "block";
      if (gx != null) ex.style.left = gx + "px";
    }
    if (ey) {
      ey.style.display = gy == null ? "none" : "block";
      if (gy != null) ey.style.top = gy + "px";
    }
  }

  /* ---------- ⌥(option) 거리 측정 — Figma의 alt-hover measure ---------- */
  let altDown = false,
    hoverBlockId = null,
    hoverInWrap = false;
  function gapsBetween(a, b) {
    const out = [];
    let hx = null;
    if (b.x1 >= a.x2) hx = [a.x2, b.x1];
    else if (b.x2 <= a.x1) hx = [b.x2, a.x1];
    const oy1 = Math.max(a.y1, b.y1),
      oy2 = Math.min(a.y2, b.y2);
    const midY = oy1 < oy2 ? (oy1 + oy2) / 2 : (a.y1 + a.y2) / 2;
    if (hx && hx[1] - hx[0] > 0.5)
      out.push({ dir: "h", x: hx[0], y: midY, len: hx[1] - hx[0] });
    let vy = null;
    if (b.y1 >= a.y2) vy = [a.y2, b.y1];
    else if (b.y2 <= a.y1) vy = [b.y2, a.y1];
    const ox1 = Math.max(a.x1, b.x1),
      ox2 = Math.min(a.x2, b.x2);
    const midX = ox1 < ox2 ? (ox1 + ox2) / 2 : (a.x1 + a.x2) / 2;
    if (vy && vy[1] - vy[0] > 0.5)
      out.push({ dir: "v", x: midX, y: vy[0], len: vy[1] - vy[0] });
    return out;
  }
  function drawMeasure() {
    const m = $("#meas");
    if (!altDown || drag || sel.size !== 1 || !hoverInWrap) {
      m.innerHTML = "";
      return;
    }
    const A = byId([...sel][0]);
    if (!A || A.hidden) {
      m.innerHTML = "";
      return;
    }
    const a = { x1: A.x, y1: A.y, x2: A.x + A.w, y2: A.y + A.h };
    let items = [];
    const B =
      hoverBlockId && !sel.has(hoverBlockId) ? byId(hoverBlockId) : null;
    if (B && !B.hidden) {
      items = gapsBetween(a, {
        x1: B.x,
        y1: B.y,
        x2: B.x + B.w,
        y2: B.y + B.h,
      });
    } else {
      const W = cvW(),
        H = canvasH(),
        cx = (a.x1 + a.x2) / 2,
        cy = (a.y1 + a.y2) / 2;
      items = [
        { dir: "h", x: 0, y: cy, len: a.x1 },
        { dir: "h", x: a.x2, y: cy, len: W - a.x2 },
        { dir: "v", x: cx, y: 0, len: a.y1 },
        { dir: "v", x: cx, y: a.y2, len: H - a.y2 },
      ].filter((i) => i.len > 0.5);
    }
    m.innerHTML = items
      .map((i) =>
        i.dir === "h"
          ? `<div class="mline h" style="left:${i.x}px;top:${i.y}px;width:${i.len}px"></div><span class="mtag" style="left:${i.x + i.len / 2}px;top:${i.y - 11}px">${Math.round(i.len)}</span>`
          : `<div class="mline v" style="left:${i.x}px;top:${i.y}px;height:${i.len}px"></div><span class="mtag" style="left:${i.x + 14}px;top:${i.y + i.len / 2}px">${Math.round(i.len)}</span>`,
      )
      .join("");
  }
  window.addEventListener("keydown", (e) => {
    if (destroyed || isPreview()) return;
    if (e.key === "Alt") {
      altDown = true;
      drawMeasure();
      e.preventDefault();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (destroyed) return;
    if (e.key === "Alt") {
      altDown = false;
      drawMeasure();
    }
    if (e.code === "Space") {
      spaceDown = false;
      pan = null;
      const st = $("#stage");
      if (st) st.style.cursor = "";
    }
  });
  window.addEventListener("blur", () => {
    if (destroyed) return;
    altDown = false;
    drawMeasure();
  });
  $("#wrap").addEventListener("pointermove", (e) => {
    if (isPreview() || view === "multi") return;
    const t = e.target.closest(".blk, .selbox");
    hoverBlockId = t ? t.dataset.id || t.dataset.sel : null;
    hoverInWrap = true;
    if (altDown) drawMeasure();
  });
  $("#wrap").addEventListener("pointerleave", () => {
    hoverInWrap = false;
    hoverBlockId = null;
    drawMeasure();
  });
  /* 스페이스/휠클릭 드래그 = 팬 */
  $("#stage").addEventListener(
    "pointerdown",
    (e) => {
      if (isPreview()) return;
      if (spaceDown || e.button === 1) {
        pan = {
          sx: e.clientX,
          sy: e.clientY,
          sl: $("#stage").scrollLeft,
          st: $("#stage").scrollTop,
        };
        e.preventDefault();
        e.stopPropagation();
        return;
      }
    },
    { capture: true },
  );
  $("#stage").addEventListener("pointerdown", (e) => {
    if (isPreview()) return;
    const path = typeof e.composedPath === "function" ? e.composedPath() : [];
    if (
      path.includes($("#wrap")) ||
      $("#wrap")?.contains(e.target) ||
      e.target.closest(".fbar,.zoomp")
    )
      return;
    clearSelection();
  });
  $("#canvasLayer")?.addEventListener("click", clearSelection);

  function startMove(e, id) {
    const ids = [...sel].filter((i) => !byId(i)?.locked);
    drag = {
      mode: "move",
      primary: byId(id),
      ids,
      sx: e.clientX,
      sy: e.clientY,
      moved: false,
      orig: Object.fromEntries(
        ids.map((i) => {
          const b = byId(i);
          return [i, { x: b.x, y: b.y }];
        }),
      ),
      lines: snapLines(sel),
    };
  }
  $("#wrap").addEventListener("pointerdown", (e) => {
    if (isPreview() || view === "multi" || spaceDown || e.button === 1) return;
    const hEl = e.target.closest("[data-h]");
    const sbEl = e.target.closest(".selbox");
    const blkEl = e.target.closest(".blk");
    let id = sbEl ? sbEl.dataset.sel : blkEl ? blkEl.dataset.id : null;
    if (id && !byId(id)) return;
    /* 잠긴 블록은 캔버스에서 선택 불가 — 레이어 패널에서만 */
    if (id && byId(id).locked) id = null;
    if (editingId && id === editingId) return;
    if (editingId) stopEdit();
    const rEl = e.target.closest("[data-r]");
    if (rEl && id) {
      drag = { mode: "rotate", b: byId(id) };
      e.preventDefault();
      return;
    }
    if (hEl && id) {
      const b = byId(id);
      drag = {
        mode: "resize",
        b,
        h: hEl.dataset.h || "br",
        sx: e.clientX,
        sy: e.clientY,
        ox: b.x,
        oy: b.y,
        ow: b.w,
        oh: b.h,
      };
      e.preventDefault();
      return;
    }
    if (id) {
      if (e.shiftKey) {
        select(id, true);
        e.preventDefault();
        return;
      }
      if (!sel.has(id)) {
        sel = new Set([id]);
        renderAll();
      }
      startMove(e, id);
      /* preventDefault 금지 — pointerdown을 취소하면 dblclick(텍스트 편집)이 아예 발생하지 않는다.
       드래그 중 텍스트 선택은 CSS user-select:none으로 막는다 */
      return;
    }
    /* 빈 캔버스 드래그 = 마퀴(러버밴드) 선택 — 이동 없는 클릭이면 선택 해제 */
    const cvRect = $("#canvas").getBoundingClientRect();
    drag = {
      mode: "marquee",
      moved: false,
      ox: (e.clientX - cvRect.left) / zoom,
      oy: (e.clientY - cvRect.top) / zoom,
      base: e.shiftKey ? new Set(sel) : new Set(),
    };
  });

  $("#canvas").addEventListener(
    "pointerdown",
    (e) => {
      if (isPreview() || view === "multi" || spaceDown || e.button === 1)
        return;
      const blkEl = e.target.closest(".blk");
      const id = blkEl ? blkEl.dataset.id : null;
      if (!id || !byId(id) || byId(id).locked || editingId === id || e.shiftKey)
        return;
      if (!sel.has(id)) {
        sel = new Set([id]);
        renderAll();
      }
    },
    { capture: true },
  );

  window.addEventListener("pointermove", (e) => {
    if (destroyed || isPreview()) return;
    if (pan) {
      const st = $("#stage");
      st.scrollLeft = pan.sl - (e.clientX - pan.sx);
      st.scrollTop = pan.st - (e.clientY - pan.sy);
      return;
    }
    if (!drag) return;
    if (drag.mode === "marquee") {
      drag.moved = true;
      const cvRect = $("#canvas").getBoundingClientRect();
      const mx = (e.clientX - cvRect.left) / zoom,
        my = (e.clientY - cvRect.top) / zoom;
      const x1 = Math.min(drag.ox, mx),
        y1 = Math.min(drag.oy, my),
        x2 = Math.max(drag.ox, mx),
        y2 = Math.max(drag.oy, my);
      const hit = visible()
        .filter(
          (b) =>
            !b.locked &&
            b.x < x2 &&
            b.x + b.w > x1 &&
            b.y < y2 &&
            b.y + b.h > y1,
        )
        .map((b) => b.id);
      sel = new Set([...drag.base, ...hit]);
      renderOverlay();
      const l = $("#mqLayer");
      if (l)
        l.innerHTML = `<div class="mq" style="left:${x1}px;top:${y1}px;width:${x2 - x1}px;height:${y2 - y1}px"></div>`;
      return;
    }
    if (drag.mode === "rotate") {
      const b = drag.b;
      const cvRect = $("#canvas").getBoundingClientRect();
      const cx = cvRect.left + (b.x + b.w / 2) * zoom,
        cy = cvRect.top + (b.y + b.h / 2) * zoom;
      let ang =
        (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
      if (e.shiftKey) ang = Math.round(ang / 15) * 15;
      b.rot = Math.round(((ang % 360) + 360) % 360);
      const el = $(`.blk[data-id="${b.id}"]`),
        sb = $(`.selbox[data-sel="${b.id}"]`);
      if (el) el.style.transform = `rotate(${b.rot}deg)`;
      if (sb) {
        sb.style.transform = `rotate(${b.rot}deg)`;
        const z = sb.querySelector(".szb");
        if (z)
          z.textContent = `${Math.round(b.w)} × ${Math.round(b.h)} · ${b.rot}°`;
      }
      return;
    }
    const dx = (e.clientX - drag.sx) / zoom,
      dy = (e.clientY - drag.sy) / zoom;
    if (drag.mode === "resize") {
      const b = drag.b,
        h = drag.h || "br";
      const r = b.type === "question" ? RATIOS[b.ratio] : null;
      let w = Math.max(20, drag.ow + (h.includes("l") ? -dx : dx));
      let hh = Math.max(14, drag.oh + (h.includes("t") ? -dy : dy));
      /* 문항의 고정 비율 또는 ⇧(원본 비율 유지) — 너비 기준으로 높이 계산 */
      const ar = r || (e.shiftKey ? drag.ow / drag.oh : null);
      if (ar) hh = Math.max(14, w / ar);
      b.w = w;
      b.h = hh;
      b.x = h.includes("l") ? drag.ox + (drag.ow - w) : drag.ox;
      b.y = h.includes("t") ? drag.oy + (drag.oh - hh) : drag.oy;
      const el = $(`.blk[data-id="${b.id}"]`);
      if (el) {
        el.style.left = b.x + "px";
        el.style.top = b.y + "px";
        el.style.width = b.w + "px";
        el.style.height = b.h + "px";
      }
      const sb = $(`.selbox[data-sel="${b.id}"]`);
      if (sb) {
        sb.style.left = b.x + "px";
        sb.style.top = b.y + "px";
        sb.style.width = b.w + "px";
        sb.style.height = b.h + "px";
        const z = sb.querySelector(".szb");
        if (z) z.textContent = `${Math.round(b.w)} × ${Math.round(b.h)}`;
      }
      return;
    }
    drag.moved = true;
    const o = drag.orig[drag.primary.id];
    const snapped = applySnap(drag.primary, o.x + dx, o.y + dy, drag.lines);
    const adx = snapped.x - o.x,
      ady = snapped.y - o.y;
    showGuides(snapped.gx, snapped.gy);
    drag.ids.forEach((i) => {
      const b = byId(i),
        oo = drag.orig[i];
      b.x = oo.x + adx;
      b.y = oo.y + ady;
      const el = $(`.blk[data-id="${i}"]`);
      if (el) {
        el.style.left = b.x + "px";
        el.style.top = b.y + "px";
      }
      const sb = $(`.selbox[data-sel="${i}"]`);
      if (sb) {
        sb.style.left = b.x + "px";
        sb.style.top = b.y + "px";
      }
    });
  });

  window.addEventListener("pointerup", () => {
    if (destroyed) return;
    pan = null;
    if (!drag) return;
    const wasClick = drag.mode === "move" && !drag.moved;
    const mq = drag.mode === "marquee",
      mqClick = mq && !drag.moved;
    drag = null;
    showGuides(null, null);
    if (mq) {
      const l = $("#mqLayer");
      if (l) l.innerHTML = "";
      if (mqClick) {
        clearSelection();
        return;
      }
      renderAll(); /* 선택 변경은 문서 변경이 아니라 save 없음 */
      return;
    }
    /* 단순 클릭이면 재렌더하지 않는다 — pointerup에서 DOM을 갈아끼우면 mouseup의 타깃이 조상으로
     바뀌어 dblclick(텍스트 편집)의 target이 블럭이 아니게 된다. 선택 렌더는 pointerdown에서 이미 끝남 */
    if (!wasClick) {
      save();
      renderAll();
    }
  });

  /* ---------- inline text edit ---------- */
  $("#wrap").addEventListener("dblclick", (e) => {
    if (isPreview() || view === "multi") return;
    const t0 = e.target.closest(".selbox, .blk");
    if (!t0) return;
    const b = byId(t0.dataset.sel || t0.dataset.id);
    if (!b || b.type !== "text") return;
    editingId = b.id;
    sel = new Set([b.id]);
    renderAll();
    const t = $(`.blk[data-id="${b.id}"] [data-txt]`);
    if (t) {
      t.focus();
      ownerDocument.getSelection().selectAllChildren(t);
    }
  });
  function stopEdit() {
    if (!editingId) return;
    const t = $(`.blk[data-id="${editingId}"] [data-txt]`);
    if (t) {
      const b = byId(editingId);
      const raw = (t.innerText ?? t.textContent) || "";
      b.text = raw.trim() ? raw.replace(/\n{3,}/g, "\n\n").trimEnd() : "글";
    }
    editingId = null;
    save();
    renderAll();
  }
  ownerDocument.addEventListener("focusout", (e) => {
    if (e.target.closest && e.target.closest("[data-txt]")) stopEdit();
  });

  /* ---------- layers panel ---------- */
  $("#layers").addEventListener("click", (e) => {
    const row = e.target.closest(".lr");
    if (!row) return;
    const id = row.dataset.id,
      btn = e.target.closest("[data-a]");
    const b = byId(id),
      idx = doc.blocks.indexOf(b);
    if (btn) {
      const a = btn.dataset.a;
      if (a === "eye") b.hidden = !b.hidden;
      if (a === "lock") b.locked = !b.locked;
      if (a === "del") {
        doc.blocks.splice(idx, 1);
        sel.delete(id);
      }
      /* 목록이 역순 표시라 '▲(앞으로)' = 배열 뒤쪽으로 */
      if (a === "up" && idx < doc.blocks.length - 1) {
        doc.blocks.splice(idx, 1);
        doc.blocks.splice(idx + 1, 0, b);
      }
      if (a === "dn" && idx > 0) {
        doc.blocks.splice(idx, 1);
        doc.blocks.splice(idx - 1, 0, b);
      }
      save();
      renderAll();
      return;
    }
    select(id, e.shiftKey);
  });

  /* ---------- 레이어 드래그 재정렬 ---------- */
  let dragLayerId = null;
  const clearDropMarks = () =>
    root
      .querySelectorAll("#layers .lr")
      .forEach((r) => r.classList.remove("dropa", "dropb"));
  $("#layers").addEventListener("dragstart", (e) => {
    const row = e.target.closest(".lr");
    if (!row) return;
    dragLayerId = row.dataset.id;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", dragLayerId);
  });
  $("#layers").addEventListener("dragover", (e) => {
    if (!dragLayerId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    clearDropMarks();
    const row = e.target.closest(".lr");
    if (!row || row.dataset.id === dragLayerId) return;
    const r = row.getBoundingClientRect();
    row.classList.add(e.clientY < r.top + r.height / 2 ? "dropa" : "dropb");
  });
  $("#layers").addEventListener("drop", (e) => {
    e.preventDefault();
    const row = e.target.closest(".lr");
    clearDropMarks();
    if (!dragLayerId || !row || row.dataset.id === dragLayerId) {
      dragLayerId = null;
      return;
    }
    const dragged = byId(dragLayerId),
      target = byId(row.dataset.id);
    if (!dragged || !target) {
      dragLayerId = null;
      return;
    }
    const above =
      e.clientY <
      row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2;
    doc.blocks.splice(doc.blocks.indexOf(dragged), 1);
    const ti = doc.blocks.indexOf(target);
    /* 목록이 역순이므로 '타깃 위(시각)' = 배열에서 타깃 뒤 */
    doc.blocks.splice(above ? ti + 1 : ti, 0, dragged);
    dragLayerId = null;
    save();
    renderAll();
  });
  $("#layers").addEventListener("dragend", () => {
    dragLayerId = null;
    clearDropMarks();
  });

  /* ---------- 레이어 이름 변경 (더블클릭) ---------- */
  $("#layers").addEventListener("dblclick", (e) => {
    const nm = e.target.closest(".lnm");
    if (!nm) return;
    const row = nm.closest(".lr");
    const b = byId(row?.dataset.id);
    if (!b) return;
    row.setAttribute("draggable", "false");
    nm.textContent =
      b.name || (b.type === "question" ? b.label.text : nm.textContent);
    nm.setAttribute("contenteditable", "true");
    nm.focus();
    try {
      ownerDocument.getSelection().selectAllChildren(nm);
    } catch (err) {}
    const done = () => {
      nm.setAttribute("contenteditable", "false");
      b.name = nm.textContent.trim() || null;
      save();
      renderAll();
    };
    nm.addEventListener("blur", done, { once: true });
    nm.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        nm.blur();
      }
      if (ev.key === "Escape") {
        nm.textContent = b.name || "";
        nm.blur();
      }
      ev.stopPropagation();
    });
  });

  /* ---------- properties panel ---------- */
  function applyInput(t) {
    const kc = t.dataset.k;
    if (!kc) return;
    let v = t.type === "checkbox" ? t.checked : t.value;
    if (t.type === "number" || t.type === "range") v = parseFloat(v) || 0;
    if (
      kc === "tweight" ||
      kc === "label.weight" ||
      kc === "ans.weight" ||
      kc === "m:titleWeight" ||
      kc === "m:headerWeight" ||
      kc === "m:nameWeight" ||
      kc === "m:ans.weight"
    )
      v = parseInt(v, 10);
    if (kc.startsWith("m:")) {
      const key = kc.slice(2);
      setPath(doc.multi, key, v);
      /* 하단 그라데이션은 안쪽 전용 — 위치를 '아래'로 바꾸면 글자만으로 복귀 */
      if (
        key === "ans.pos" &&
        v !== "inside" &&
        doc.multi.ans?.style === "grad"
      )
        doc.multi.ans.style = "plain";
      save();
      renderCanvas();
      return;
    }
    if (kc.startsWith("c:")) {
      const key = kc.slice(2);
      if (key === "w" || key === "h") {
        v = Math.min(2000, +v || 0);
        if (v < 100) return;
        if (key === "w") {
          doc.w = v;
          if (doc.preset !== "자동") doc.preset = "자유";
        } else {
          doc.h = v;
          doc.preset = "자유";
        }
      } else setPath(doc, key, v);
      save();
      renderCanvas();
      return;
    }
    selected().forEach((b) => {
      setPath(b, kc, v);
      /* 그라데이션 위 기본 회색은 안 보이므로, 색을 안 만졌다면 흰색으로 넘겨준다 */
      if (
        kc === "ans.style" &&
        v === "grad" &&
        (b.ans.color || "#8b95a1").toLowerCase() === "#8b95a1"
      )
        b.ans.color = "#ffffff";
      /* 하단 그라데이션은 안쪽 전용 — 위치를 '아래'로 바꾸면 글자만으로 복귀 */
      if (kc === "ans.pos" && v !== "inside" && b.ans.style === "grad")
        b.ans.style = "plain";
      if (kc === "source" && b.type === "question")
        b.ans.on = HAS_ANS(b.source);
      if (kc === "ratio") {
        const r = RATIOS[b.ratio];
        if (r) b.h = b.w / r;
      }
      if (kc === "w" && b.type === "question") {
        const r = RATIOS[b.ratio];
        if (r) b.h = b.w / r;
      }
      if (kc === "h" && b.type === "question") {
        const r = RATIOS[b.ratio];
        if (r) b.w = b.h * r;
      }
    });
    /* 비율 고정 문항: W↔H가 서로 따라가는데 패널은 포커스 보존을 위해 재렌더하지
       않으므로, 반대쪽 입력의 표시 값만 직접 동기화한다 */
    if (kc === "w" || kc === "h" || kc === "ratio") {
      const one = selected().length === 1 ? selected()[0] : null;
      if (one && one.type === "question" && RATIOS[one.ratio]) {
        const wEl = $('#props input[data-k="w"]');
        const hEl = $('#props input[data-k="h"]');
        if (wEl && wEl !== t) wEl.value = Math.round(one.w);
        if (hEl && hEl !== t) hEl.value = Math.round(one.h);
      }
    }
    save();
    renderCanvas();
  }
  $("#props").addEventListener("input", (e) => {
    if (e.target.dataset.k) applyInput(e.target);
  });
  /* Safari는 select에 input 이벤트를 안 쏘므로 change에서도 반드시 적용한다.
   숫자·텍스트·컬러 입력의 blur-change에서는 props를 다시 그리지 않는다 — 사용자가 방금
   포커스한 다음 입력칸이 재렌더로 날아가는 문제 방지. 구조가 바뀌는 건 select뿐 */
  $("#props").addEventListener("change", (e) => {
    if (e.target.dataset.k) applyInput(e.target);
    save();
    renderCanvas();
    renderLayers();
    if (e.target.tagName === "SELECT") renderProps();
  });
  /* 폰트 팝오버 — 항목을 해당 폰트로 미리보기. 선택하면 숨은 select에 change를
     쏴서 기존 applyInput 경로(Safari 대응 포함)를 그대로 태운다 */
  function closeFsel() {
    /* 변수 대신 DOM 기준으로 전부 제거 — HMR 재마운트로 리스너가 누적돼도 인스턴스는 1장 보장 */
    root.querySelectorAll(".fsel-pop").forEach((p) => p.remove());
  }
  root.addEventListener("click", (e) => {
    if (destroyed) return; /* 재마운트 후 살아남은 옛 리스너 무력화 */
    const bt = e.target.closest?.(".fsel-btn");
    if (!bt) {
      if (!e.target.closest?.(".fsel-pop")) closeFsel();
      return;
    }
    if (root.querySelector(".fsel-pop")) {
      closeFsel();
      return;
    }
    const sel = bt.parentElement.querySelector("select.fsel-native");
    if (!sel) return;
    const pop = ownerDocument.createElement("div");
    pop.className = "fsel-pop";
    pop.innerHTML = Object.keys(FONTS)
      .map(
        (f) =>
          `<button type="button" data-f="${f}" class="${f === sel.value ? "on" : ""}" style="font-family:${FONTS[f].v}"><span class="fsel-lab">${FONTS[f].l}</span>${f === sel.value ? I.check : ""}</button>`,
      )
      .join("");
    pop.addEventListener("click", (ev) => {
      const it = ev.target.closest("button[data-f]");
      if (!it) return;
      sel.value = it.dataset.f;
      closeFsel();
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const r = bt.getBoundingClientRect();
    const W = 232;
    const vw = root.ownerDocument.defaultView;
    pop.style.left =
      Math.max(8, Math.min(r.right - W, vw.innerWidth - W - 8)) + "px";
    if (r.bottom + 328 > vw.innerHeight && r.top > 336) {
      pop.style.bottom = vw.innerHeight - r.top + 4 + "px";
    } else {
      pop.style.top = r.bottom + 4 + "px";
    }
    root.appendChild(pop);
    pop.querySelector("button.on")?.scrollIntoView({ block: "center" });
  });
  $(".right").addEventListener("scroll", closeFsel);
  $("#props").addEventListener("click", (e) => {
    const tog = e.target.closest("[data-tog]");
    if (tog) {
      const k = tog.dataset.tog,
        next = !tog.classList.contains("on");
      if (k.startsWith("m:")) setPath(doc.multi, k.slice(2), next);
      else if (k.startsWith("c:")) setPath(doc, k.slice(2), next);
      else selected().forEach((b) => setPath(b, k, next));
      save();
      renderAll();
      return;
    }
    const bt = e.target.closest("[data-bgtype]");
    if (bt) {
      doc.bgType = bt.dataset.bgtype;
      if (doc.bgType === "gradient" && !doc.bgGrad)
        doc.bgGrad = newGrad(doc.bg);
      save();
      renderAll();
      return;
    }
    const pr = e.target.closest("[data-preset]");
    if (pr) {
      doc.preset = pr.dataset.preset;
      const P = PRESETS[doc.preset];
      if (P) {
        doc.w = P.w;
        if (P.h) doc.h = P.h;
      }
      save();
      renderAll();
      return;
    }
    const act = e.target.closest("[data-act]");
    if (act) doAct(act.dataset.act);
  });

  function bbox(list) {
    const x1 = Math.min(...list.map((b) => b.x)),
      y1 = Math.min(...list.map((b) => b.y));
    const x2 = Math.max(...list.map((b) => b.x + b.w)),
      y2 = Math.max(...list.map((b) => b.y + b.h));
    return { x1, y1, x2, y2, w: x2 - x1, h: y2 - y1 };
  }
  function doAct(a) {
    const s = selected(),
      H = canvasH(),
      W = cvW();
    if (a.startsWith("al-") && s.length) {
      const bb = bbox(s);
      let dx = 0,
        dy = 0;
      if (a === "al-l") dx = 32 - bb.x1;
      if (a === "al-c") dx = (W - bb.w) / 2 - bb.x1;
      if (a === "al-r") dx = W - 32 - bb.x2;
      if (a === "al-t") dy = 32 - bb.y1;
      if (a === "al-m") dy = (H - bb.h) / 2 - bb.y1;
      if (a === "al-b") dy = H - 32 - bb.y2;
      s.forEach((b) => {
        b.x += dx;
        b.y += dy;
      });
    }
    if (a === "grid" && s.length > 1) {
      const cols = Math.max(1, parseInt($("#gcols").value, 10) || 3);
      const gap = Math.max(0, parseInt($("#ggap").value, 10) || 8);
      const list = [...s].sort((p, q) => p.y - q.y || p.x - q.x);
      const cw = Math.max(...list.map((b) => b.w)),
        ch = Math.max(...list.map((b) => b.h));
      const ox = Math.min(...list.map((b) => b.x)),
        oy = Math.min(...list.map((b) => b.y));
      list.forEach((b, i) => {
        b.x = ox + (i % cols) * (cw + gap) + (cw - b.w) / 2;
        b.y = oy + Math.floor(i / cols) * (ch + gap) + (ch - b.h) / 2;
      });
    }
    if (
      (a === "ord-up" || a === "ord-dn") &&
      s.length === 1 &&
      s[0].type === "question"
    ) {
      const qs = questions(),
        qi = qs.indexOf(s[0]),
        ti = a === "ord-up" ? qi - 1 : qi + 1;
      if (ti >= 0 && ti < qs.length) {
        const i1 = doc.blocks.indexOf(qs[qi]),
          i2 = doc.blocks.indexOf(qs[ti]);
        [doc.blocks[i1], doc.blocks[i2]] = [doc.blocks[i2], doc.blocks[i1]];
      }
    }
    if (a === "opt-add" && s[0]) {
      (s[0].options ||= []).push({
        id: "o" + uid++,
        label: "새 선택지",
        img: "/logo.svg",
      });
      save();
      renderAll();
      /* 방금 추가한 이름 입력칸에 바로 포커스 */
      const rows = root.querySelectorAll(".optrow input");
      rows[rows.length - 1]?.focus();
      return;
    }
    if (a.startsWith("opt-del:") && s[0]?.options) {
      s[0].options.splice(+a.split(":")[1], 1);
    }
    if ((a.startsWith("opt-up:") || a.startsWith("opt-dn:")) && s[0]?.options) {
      const list = s[0].options,
        i = +a.split(":")[1],
        j = a.startsWith("opt-up:") ? i - 1 : i + 1;
      if (j >= 0 && j < list.length) [list[i], list[j]] = [list[j], list[i]];
    }
    if (a.startsWith("opt-img:") && s[0]) {
      fileTarget = { blockId: s[0].id, opt: +a.split(":")[1] };
      $("#file").click();
      return;
    }
    if (a === "img") {
      fileTarget = s[0] ? s[0].id : null;
      $("#file").click();
      return;
    }
    if (a === "bgimg") {
      fileTarget = "canvas";
      $("#file").click();
      return;
    }
    if (a === "bgimg-del") {
      doc.bgImg = null;
    }
    if (a === "mbgimg") {
      fileTarget = "multi";
      $("#file").click();
      return;
    }
    if (a === "mbgimg-del") {
      doc.multi.bgImg = null;
    }
    if (a === "emptyimg") {
      fileTarget = "empty";
      $("#file").click();
      return;
    }
    if (a === "emptyimg-del") {
      doc.emptyImg = null;
    }
    save();
    renderAll();
  }

  /* ---------- add blocks ---------- */
  let cascade = 0;
  ownerDocument.addEventListener("click", (e) => {
    if (isPreview()) return;
    const add = e.target.closest("[data-add]");
    if (!add) return;
    const type = add.dataset.add;
    const b = newBlock(type, {
      x: 40 + (cascade % 5) * 32,
      y: 40 + (cascade % 5) * 32,
    });
    cascade++;
    if (type === "question") b.label.text = "문항 " + (questions().length + 1);
    doc.blocks.push(b);
    sel = new Set([b.id]);
    save();
    renderAll();
  });

  /* ---------- file / paste ---------- */
  $("#file").addEventListener("change", (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      if (fileTarget === "canvas") {
        doc.bgImg = rd.result;
      } else if (fileTarget === "multi") {
        doc.multi.bgImg = rd.result;
      } else if (fileTarget === "empty") {
        doc.emptyImg = rd.result;
      } else if (fileTarget && typeof fileTarget === "object") {
        const o = byId(fileTarget.blockId)?.options?.[fileTarget.opt];
        if (o) o.img = rd.result;
      } else {
        const b = byId(fileTarget);
        if (b) b.img = rd.result;
      }
      save();
      renderAll();
    };
    rd.readAsDataURL(f);
    e.target.value = "";
  });
  /* ---------- 블록 클립보드 (⌘C/⌘X/⌘V) ---------- */
  const CLIP_MARK = "ducktility-blocks:";
  let blockClip = null,
    lastPaste = 0;
  function copySel(cut) {
    const s = selected();
    if (!s.length) return;
    blockClip = JSON.stringify(s.map((b) => byId(b.id)));
    try {
      navigator.clipboard.writeText(CLIP_MARK + blockClip).catch(() => {});
    } catch (e) {}
    if (cut) {
      doc.blocks = doc.blocks.filter((b) => !sel.has(b.id));
      sel.clear();
      save();
      renderAll();
    }
    toast(
      cut
        ? `${s.length}개 블럭을 잘라냈어요 — ⌘V로 붙여넣기`
        : `${s.length}개 블럭을 복사했어요 — ⌘V로 붙여넣기`,
    );
  }
  function pasteBlocks(json) {
    let list;
    try {
      list = JSON.parse(json);
    } catch (e) {
      return;
    }
    if (!Array.isArray(list) || !list.length) return;
    lastPaste = Date.now();
    const clones = list.map((b) => {
      const c = JSON.parse(JSON.stringify(b));
      c.id = "b" + uid++;
      c.x += 20;
      c.y += 20;
      c.hidden = false;
      return c;
    });
    doc.blocks.push(...clones);
    sel = new Set(clones.map((c) => c.id));
    save();
    renderAll();
  }

  ownerDocument.addEventListener("paste", (e) => {
    if (isPreview()) return;
    if (
      e.target.closest &&
      e.target.closest('input,textarea,[contenteditable="true"]')
    )
      return;
    const txt = e.clipboardData?.getData("text/plain") || "";
    if (txt.startsWith(CLIP_MARK)) {
      e.preventDefault();
      pasteBlocks(txt.slice(CLIP_MARK.length));
      return;
    }
    const item = [...(e.clipboardData?.items || [])].find((i) =>
      i.type.startsWith("image/"),
    );
    if (item) {
      lastPaste = Date.now();
      const f = item.getAsFile(),
        rd = new FileReader();
      rd.onload = () => {
        const img = new Image();
        img.onload = () => {
          const sc = Math.min(1, 360 / img.width);
          const b = newBlock("image", {
            img: rd.result,
            w: Math.round(img.width * sc),
            h: Math.round(img.height * sc),
            x: 40,
            y: 40,
            radius: 0,
          });
          doc.blocks.push(b);
          sel = new Set([b.id]);
          save();
          renderAll();
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(f);
      return;
    }
    if (blockClip) {
      lastPaste = Date.now();
      pasteBlocks(blockClip);
    }
  });

  /* ---------- keyboard ---------- */
  ownerDocument.addEventListener("keydown", (e) => {
    if (destroyed) return;
    if (isPreview()) return;
    if (
      e.target.closest &&
      e.target.closest('input,select,textarea,[contenteditable="true"]')
    )
      return;
    const mod = e.metaKey || e.ctrlKey;
    const K = e.key.toLowerCase();
    if (e.code === "Space" && !mod) {
      if (!e.repeat) {
        spaceDown = true;
        const st = $("#stage");
        if (st) st.style.cursor = "grab";
      }
      e.preventDefault();
      return;
    }
    if (mod && K === "z") {
      e.preventDefault();
      e.shiftKey ? redo() : undo();
      return;
    }
    if (mod && K === "y") {
      e.preventDefault();
      redo();
      return;
    }
    if (mod && K === "s") {
      e.preventDefault();
      save();
      toast("저장했어요 — 편집 중에도 자동 저장돼요");
      return;
    }
    /* 다인용 캔버스에서는 블록 편집 단축키를 막는다 (열 순서는 레이어 패널에서) */
    if (view === "multi") return;
    const s0 = selected();
    if ((K === "backspace" || K === "delete") && s0.length) {
      doc.blocks = doc.blocks.filter((b) => !sel.has(b.id));
      sel.clear();
      e.preventDefault();
      save();
      renderAll();
      return;
    }
    if (mod && K === "a") {
      e.preventDefault();
      sel = new Set(
        visible()
          .filter((b) => !b.locked)
          .map((b) => b.id),
      );
      renderAll();
      return;
    }
    if (mod && K === "v") {
      /* paste 이벤트가 처리 못 하는 환경(클립보드 접근 불가)을 위한 내부 클립보드 폴백 */
      setTimeout(() => {
        if (Date.now() - lastPaste > 250 && blockClip) pasteBlocks(blockClip);
      }, 150);
      return;
    }
    const s = selected();
    if (!s.length) return;
    if (mod && K === "c") {
      e.preventDefault();
      copySel(false);
      return;
    }
    if (mod && K === "x") {
      e.preventDefault();
      copySel(true);
      return;
    }
    if (mod && K === "d") {
      e.preventDefault();
      const clones = s.map((b) => {
        const c = JSON.parse(JSON.stringify(b));
        c.id = "b" + uid++;
        c.x += 14;
        c.y += 14;
        return c;
      });
      doc.blocks.push(...clones);
      sel = new Set(clones.map((c) => c.id));
      save();
      renderAll();
      return;
    }
    const step = e.shiftKey ? 10 : 1;
    if (
      K === "arrowleft" ||
      K === "arrowright" ||
      K === "arrowup" ||
      K === "arrowdown"
    ) {
      s.filter((b) => !b.locked).forEach((b) => {
        if (K === "arrowleft") b.x -= step;
        if (K === "arrowright") b.x += step;
        if (K === "arrowup") b.y -= step;
        if (K === "arrowdown") b.y += step;
      });
      e.preventDefault();
      save();
      renderAll();
    }
  });

  /* ---------- top bar ---------- */
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("on"), 2200);
  }
  function goPublish() {
    save();
    if (options.onNavigate) {
      options.onNavigate("/publish");
      return;
    }
    window.location.href = "/publish";
  }
  function handlePublishClick() {
    save();
    if (view !== "multi") {
      setView("multi");
      toast("다인용 취합 캔버스를 확인해 주세요");
      return;
    }
    goPublish();
  }
  $("#pubBtn").addEventListener("click", handlePublishClick);
  $("#mvExit")?.addEventListener("click", () => setView("single"));
  $("#mvResume")?.addEventListener("click", goPublish);

  /* ---------- 캔버스 전환 (1인용/다인용) ---------- */
  function setView(v) {
    view = v;
    if (editingId) stopEdit();
    sel.clear();
    /* 다인용 모드: 1인용 전용 도구를 숨기고(editor.css .mv) 레이어 패널은 열 순서 도구로 바뀐다 */
    root.classList.toggle("mv", v === "multi");
    const lp = $("#layersPh");
    if (lp)
      lp.innerHTML =
        v === "multi"
          ? `${I.layers} 열 순서 <span class="phi" data-tip="다인용 취합의 열 = 문항 — 드래그로 열 순서를 바꿔요. 맨 위 = 왼쪽 열. 문항 추가·편집은 1인용 캔버스에서.">?</span>`
          : `${I.layers} 레이어 <span class="phi" data-tip="맨 위 = 맨 앞 · 드래그로 순서 정렬 · 문항 순서 = 응답 순서 = 다인용 취합 순서">?</span>`;
    renderAll();
    zoomToFit(); /* 전환된 캔버스 전체가 보여야 게시 퍼널의 취합 미리보기가 성립한다 */
  }

  /* 다인용 취합 제목: 클릭하면 그 자리에서 바로 편집 */
  $("#canvas").addEventListener("click", (e) => {
    if (view !== "multi" || isPreview()) return;
    const t = e.target.closest("#mtitle");
    if (!t || t.isContentEditable) return;
    t.contentEditable = "true";
    t.focus();
    const range = ownerDocument.createRange();
    range.selectNodeContents(t);
    const selc = ownerDocument.getSelection();
    selc.removeAllRanges();
    selc.addRange(range);
    const done = () => {
      t.contentEditable = "false";
      doc.multi.title = t.textContent.trim() || doc.multi.title;
      save();
      renderCanvas();
      renderProps();
    };
    t.addEventListener("blur", done, { once: true });
    t.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        t.blur();
      }
      if (ev.key === "Escape") {
        t.textContent = doc.multi.title;
        t.blur();
      }
      ev.stopPropagation();
    });
  });

  /* ---------- PNG 다운로드 (2x, 폰트 로드 보장) ---------- */
  $("#dlBtn")?.addEventListener("click", async () => {
    toast("이미지를 만드는 중…");
    try {
      if (ownerDocument.fonts?.ready) await ownerDocument.fonts.ready;
      const { toPng } = await import("html-to-image");
      const url = await toPng($("#canvas"), { pixelRatio: 2 });
      const a = Object.assign(ownerDocument.createElement("a"), {
        href: url,
        download: view === "multi" ? "취향표-다인용.png" : "취향표.png",
      });
      a.click();
      toast("PNG를 내려받았어요 — 논리 캔버스의 2x");
    } catch (err) {
      toast("다운로드에 실패했어요");
    }
  });
  $("#pvBtn").addEventListener("click", () => {
    drag = null;
    altDown = false;
    hoverBlockId = null;
    hoverInWrap = false;
    if (editingId) stopEdit();
    sel.clear();
    root.classList.toggle("pv");
    $("#pvBtn").innerHTML = root.classList.contains("pv")
      ? `${I.x} 편집으로`
      : `${I.play} 미리보기`;
    renderAll();
  });
  $("#resetBtn").addEventListener("click", () => {
    if (!confirm("처음 상태로 되돌릴까요? 지금 편집한 내용은 사라져요."))
      return;
    localStorage.removeItem(KEY);
    doc = seed();
    sel.clear();
    save();
    renderAll();
  });
  $("#jsonBtn").addEventListener("click", () => {
    const out = {
      canvas: {
        width: cvW(),
        height: canvasH(),
        preset: doc.preset,
        background:
          doc.bgType === "gradient"
            ? {
                gradient: {
                  from: doc.bgGrad.from,
                  to: doc.bgGrad.to,
                  angle: doc.bgGrad.angle ?? 135,
                },
              }
            : doc.bg,
        backgroundImage: doc.bgType === "image" && doc.bgImg ? "(image)" : null,
      },
      blocks: doc.blocks.map((b) => {
        const o = {
          type: b.type,
          x: b.x,
          y: b.y,
          w: b.w,
          h: b.h,
          rot: b.rot,
          radius: b.radius,
        };
        if (b.type === "question")
          Object.assign(o, {
            order: qnum(b),
            source: b.source,
            ratio: b.ratio,
            options:
              b.source === "options"
                ? (b.options || []).map((x) => ({
                    id: x.id,
                    label: x.label,
                    image: x.img ? "(image)" : null,
                  }))
                : undefined,
            fill: b.fill,
            border: b.border,
            label: b.label,
            answerLabel: b.ans,
          });
        if (b.type === "text")
          Object.assign(o, {
            text: b.text,
            font: b.font || "pretendard",
            size: b.tsize,
            weight: b.tweight,
            color: b.tcolor,
            align: b.talign,
          });
        if (b.type === "image")
          Object.assign(o, {
            image: b.img ? "(image)" : null,
            opacity: b.opacity,
          });
        return o;
      }),
      /* 다인용 취합 테마 — 게시 퍼널의 1급 산출물이므로 문서에 포함한다.
         rows는 에디터 미리보기 전용, 실제 행 수는 응답자 수를 따른다 */
      multi: Object.assign({}, doc.multi, {
        bgImg: doc.multi?.bgImg ? "(image)" : null,
      }),
      emptyImage: doc.emptyImg ? "(image)" : null,
      publish: doc.publish,
    };
    const a = Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(
        new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }),
      ),
      download: "template-document.json",
    });
    a.click();
    toast("TemplateDocument JSON을 내려받았어요");
  });

  /* ---------- zoom ---------- */
  const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2];
  function setZoom(z) {
    zoom = Math.min(3, Math.max(0.15, Math.round(z * 100) / 100));
    $("#wrap").style.zoom = zoom;
    $("#zoomVal").textContent = Math.round(zoom * 100) + "%";
  }
  $("#undoBtn").addEventListener("click", undo);
  $("#redoBtn").addEventListener("click", redo);
  root.querySelectorAll(".zoomp button[data-z]").forEach((bt) =>
    bt.addEventListener("click", () => {
      /* 휠 줌으로 임의 배율이 된 상태에서도 근접 스텝으로 이동 */
      const dir = +bt.dataset.z;
      const next =
        dir > 0
          ? ZOOMS.find((z) => z > zoom + 0.001)
          : [...ZOOMS].reverse().find((z) => z < zoom - 0.001);
      if (next) setZoom(next);
    }),
  );
  function zoomToFit() {
    const st = $("#stage");
    const W = view === "multi" ? $("#canvas")?.offsetWidth || cvW() : cvW();
    const H = view === "multi" ? $("#canvas")?.offsetHeight || 600 : canvasH();
    if (!st.clientWidth || !W || !H) {
      setZoom(0.75);
      return;
    }
    setZoom(
      Math.min(2, (st.clientWidth - 130) / W, (st.clientHeight - 150) / H),
    );
  }
  $("#fitBtn")?.addEventListener("click", zoomToFit);
  $("#stage").addEventListener(
    "wheel",
    (e) => {
      if (isPreview() || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      /* 커서 중심 줌 — 커서 아래 지점이 최대한 그 자리에 머물게 스크롤 보정 */
      const st = $("#stage"),
        rect = st.getBoundingClientRect();
      const cx = e.clientX - rect.left,
        cy = e.clientY - rect.top;
      const old = zoom;
      setZoom(zoom * Math.exp(-e.deltaY * 0.002));
      const k = zoom / old;
      st.scrollLeft = (st.scrollLeft + cx) * k - cx;
      st.scrollTop = (st.scrollTop + cy) * k - cy;
    },
    { passive: false },
  );

  /* ---------- init ---------- */
  doc = load() || seed();
  /* /new 플로우에서 넘어온 새 템플릿 설정 — 기존 문서를 버리고 새 문서로 시작 */
  try {
    const pending = JSON.parse(localStorage.getItem("ducktility-new-template"));
    if (pending) {
      localStorage.removeItem("ducktility-new-template");
      doc = seed();
      if (pending.title) {
        doc.title = pending.title;
        /* 1인용 캔버스의 제목 글 블록(시드 첫 블록)에도 그대로 반영 */
        const titleBlock = doc.blocks.find((b) => b.type === "text");
        if (titleBlock) titleBlock.text = pending.title;
      }
      doc.emptyImg = pending.emptyImg || null;
      doc.publish = Object.assign(
        {
          title: doc.title,
          description: "멤버·장르 상관없이 빈칸만 채우면 되는 양식이에요",
          tags: [],
          visibility: "public",
          credit: true,
        },
        pending.publish || {},
      );
      /* 즉시 영속화 — React dev 모드의 마운트→재마운트에서 pending 소비가 유실되지 않게 */
      localStorage.setItem(KEY, JSON.stringify(doc));
    }
  } catch (e) {}
  if (!doc.w) {
    doc.w = (PRESETS[doc.preset] || PRESETS["4:5"]).w;
    doc.h = (PRESETS[doc.preset] || PRESETS["4:5"]).h || 900;
  }
  /* 배경 타입 도입 전 저장분 마이그레이션 */
  if (!doc.bgGrad) doc.bgGrad = newGrad(doc.bg);
  if (!doc.bgType) doc.bgType = doc.bgImg ? "image" : "solid";
  doc.multi = Object.assign(
    {
      inherit: true,
      bg: "#ffffff",
      bgType: "solid",
      bgGrad: newGrad("#ffd3e8", "#dbe4ff"),
      bgImg: null,
      title: "우리들의 취향표",
      titleSize: 26,
      titleWeight: 800,
      titleColor: "#191f28",
      titleAlign: "left",
      font: "pretendard",
      titleFont: "pretendard",
      headerFont: "pretendard",
      nameFont: "pretendard",
      headerChip: true,
      headerSize: 13,
      headerWeight: 700,
      headerColor: "",
      headerBg: "",
      headerRadius: 999,
      headerPadX: 10,
      headerPadY: 2,
      avatarSize: 44,
      avatarRadius: 999,
      avatarBorder: { on: false, color: "#000000", width: 1.5 },
      nameOn: true,
      namePos: "side",
      nameSize: 14,
      nameWeight: 700,
      nameColor: "#191f28",
      nameStyle: "plain",
      nameBg: "#ffffff",
      nameRadius: 999,
      namePadX: 8,
      namePadY: 1,
      headW: 128,
      rowH: 84,
      gap: 12,
      rows: 4,
      preset: "자동",
      w: 1280,
      h: 720,
      cellInherit: true,
      cellFill: "#ffffff",
      cellRadius: 12,
      cellBorder: { on: true, color: "#191f28", width: 1.5 },
      ansInherit: true,
      ans: {
        on: true,
        pos: "bottom",
        align: "center",
        size: 14,
        weight: 600,
        color: "",
        font: "",
        style: "plain",
        gap: 6,
        bg: "#ffffff",
        radius: 999,
        padX: 8,
        padY: 1,
        gradColor: "#000000",
        gradH: 56,
      },
    },
    doc.multi || {},
  );
  /* 2026-07-20: 다인용 고정 비율 폐기 — 구버전 문서의 고정 프리셋은 자동으로 강제 */
  doc.multi.preset = "자동";
  /* padX/padY는 기본값에 안 넣는다 — 단일 pad로 저장된 문서가 padX ?? pad ?? 24 폴백을 타야 해서 */
  if (!doc.publish) doc.publish = { visibility: "public", tags: [] };
  doc.publish = Object.assign(
    {
      title: doc.title || "2026 하반기 ___ 취향표",
      description: "멤버·장르 상관없이 빈칸만 채우면 되는 양식이에요",
      tags: [],
      visibility: "public",
      credit: true,
    },
    doc.publish,
  );
  /* 태그가 문자열이던 저장분 마이그레이션 → 배열 */
  if (typeof doc.publish.tags === "string")
    doc.publish.tags = doc.publish.tags.split(/[,\s]+/).filter(Boolean);
  /* 단축키 표기: 맥은 ⌘⇧⌥, 그 외(윈도우 등)는 Ctrl/Shift/Alt — 핸들러가 metaKey||ctrlKey라 동작은 양쪽 동일 */
  const IS_MAC = /Mac|iP(hone|ad|od)/i.test(
    navigator.platform || navigator.userAgent,
  );
  const KEYS = IS_MAC
    ? [
        ["⌘Z", "되돌리기"],
        ["⌘⇧Z · ⌘Y", "다시 실행"],
        ["⌘C ⌘X ⌘V", "복사 · 잘라내기 · 붙여넣기"],
        ["⌘D", "복제"],
        ["⌘A", "전체 선택"],
        ["⌘S", "저장"],
        ["⇧ 클릭", "다중 선택"],
        ["방향키", "이동 — ⇧는 10px"],
        ["⌫", "삭제"],
        ["더블클릭", "텍스트 편집"],
        ["⌥ 호버", "거리 측정"],
      ]
    : [
        ["Ctrl+Z", "되돌리기"],
        ["Ctrl+Shift+Z · Ctrl+Y", "다시 실행"],
        ["Ctrl+C X V", "복사 · 잘라내기 · 붙여넣기"],
        ["Ctrl+D", "복제"],
        ["Ctrl+A", "전체 선택"],
        ["Ctrl+S", "저장"],
        ["Shift+클릭", "다중 선택"],
        ["방향키", "이동 — Shift는 10px"],
        ["Backspace", "삭제"],
        ["더블클릭", "텍스트 편집"],
        ["Alt 호버", "거리 측정"],
      ];
  $("#keygrid").innerHTML = KEYS.map(
    ([k, d]) => `<kbd>${k}</kbd><span>${d}</span>`,
  ).join("");
  if (!IS_MAC) {
    $("#undoBtn").title = "되돌리기 Ctrl+Z";
    $("#redoBtn").title = "다시 실행 Ctrl+Shift+Z";
  }
  hist = [JSON.stringify(doc)];
  renderAll();
  zoomToFit(); /* 진입 시 캔버스 전체가 화면에 들어오게 (스테이지 측정 불가 환경은 내부에서 75% 폴백) */

  return {
    destroy() {
      destroyed = true;
      root.innerHTML = "";
      root.className = "";
    },
  };
}
