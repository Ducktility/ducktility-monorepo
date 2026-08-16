/**
 * 목업 플로우 공용 데이터·헬퍼 — docs/mockup.html의 화면들을 라우트로 옮긴 것.
 * 실제 백엔드 대신 localStorage(세션·응답)와 정적 목데이터를 쓴다.
 */

export const GRADS: Record<string, string> = {
  g1: "linear-gradient(140deg,#fbcfe8,#f9a8d4 55%,#fda4af)",
  g2: "linear-gradient(140deg,#bfdbfe,#93c5fd 55%,#a5b4fc)",
  g3: "linear-gradient(140deg,#fde68a,#fcd34d 55%,#fdba74)",
  g4: "linear-gradient(140deg,#bbf7d0,#86efac 55%,#6ee7b7)",
  g5: "linear-gradient(140deg,#ddd6fe,#c4b5fd 55%,#f0abfc)",
  g6: "linear-gradient(140deg,#e2e8f0,#cbd5e1 55%,#94a3b8)",
};

export const DEFAULT_AVATAR = "/gray-logo.png";

export type MockSource = "upload" | "options" | "music" | "youtube" | "text";

export const SRC_LABEL: Record<MockSource, string> = {
  upload: "사진 업로드",
  options: "선택지",
  music: "음악 검색",
  youtube: "유튜브 링크",
  text: "텍스트",
};

export type MockQuestion = {
  n: number;
  label: string;
  src: MockSource;
  ratio: string;
  options?: Array<string | { label: string; img?: string | null }>;
};

export type MockTemplate = {
  id: string;
  kind?: "default" | "journey";
  title: string;
  by: string;
  count: string;
  badge?: string;
  cells: Array<string>;
  tags: Array<string>;
  desc: string;
  blank?: string; // "___" 빈칸 라벨 — 있으면 세션 만들기에서 채운다
  questions: Array<MockQuestion>;
};

const BASIC_QUESTIONS: Array<MockQuestion> = [
  { n: 1, label: "입덕", src: "upload", ratio: "1:1" },
  { n: 2, label: "최애 직캠", src: "youtube", ratio: "16:9" },
  {
    n: 3,
    label: "첫인상",
    src: "options",
    ratio: "1:1",
    options: ["냉미남", "온미남", "무대천재", "분위기", "귀여움"],
  },
  {
    n: 4,
    label: "현인상",
    src: "options",
    ratio: "1:1",
    options: ["냉미남", "온미남", "무대천재", "분위기", "귀여움"],
  },
  {
    n: 5,
    label: "모에화",
    src: "options",
    ratio: "1:1",
    options: ["강아지", "고양이", "토끼", "여우", "햄스터"],
  },
  { n: 6, label: "노래", src: "music", ratio: "1:1" },
  { n: 7, label: "셀카", src: "upload", ratio: "1:1" },
  { n: 8, label: "남찍사", src: "upload", ratio: "1:1" },
];

export const TEMPLATES: Array<MockTemplate> = [
  {
    id: "official-basic",
    title: "2026 하반기 ___ 취향표",
    by: "@moonrise_psd",
    count: "참여 1,247",
    badge: "official",
    cells: ["g1", "g2", "g3", "g4", "g5", "g6", "g2", "g1", "g4"],
    tags: ["취향표", "2026하반기"],
    desc: "멤버·장르 상관없이 빈칸만 채우면 되는 양식이에요",
    blank: "누구의 취향표인가요?",
    questions: BASIC_QUESTIONS,
  },
  {
    id: "journey",
    kind: "journey",
    title: "우리는 어디를 건너 하나가 되었는가",
    by: "official",
    count: "참여 8,932",
    badge: "journey",
    cells: ["g6", "g5", "g6", "g5", "g6", "g5", "g6", "g5", "g6"],
    tags: ["덕질여정", "연대기"],
    desc: '지나온 덕질을 순서대로 — 마지막 항목이 "현재"가 돼요',
    questions: [
      { n: 1, label: "덕질 여정 (순서 목록)", src: "upload", ratio: "1:1" },
    ],
  },
  {
    id: "cp",
    title: "최애 CP 외견 고찰표",
    by: "@yozora_39",
    count: "참여 402",
    cells: ["g3", "g1", "g2", "g4"],
    tags: ["CP", "하이큐"],
    desc: "빈칸이 있어도 괜찮아요 — 외견 포인트만 채우면 완성",
    questions: [
      { n: 1, label: "공식 일러", src: "upload", ratio: "3:4" },
      { n: 2, label: "최애 컷", src: "upload", ratio: "3:4" },
      { n: 3, label: "외견 포인트", src: "text", ratio: "2:1" },
      { n: 4, label: "입덕 계기", src: "text", ratio: "2:1" },
    ],
  },
  {
    id: "band",
    title: "밴드 라이브 취향표",
    by: "@ampsound_",
    count: "참여 96",
    cells: ["g5", "g3", "g6", "g2"],
    tags: ["밴드", "라이브"],
    desc: "최고의 라이브 순간을 모아 보세요",
    questions: [
      { n: 1, label: "인생 라이브", src: "youtube", ratio: "16:9" },
      { n: 2, label: "이 곡", src: "music", ratio: "1:1" },
      { n: 3, label: "현장 셀카", src: "upload", ratio: "3:4" },
      { n: 4, label: "한 줄 평", src: "text", ratio: "2:1" },
    ],
  },
  {
    id: "riize-fancam",
    title: "라이즈 첫직캠 표",
    by: "@shot_day",
    count: "참여 240",
    cells: ["g2", "g1", "g4", "g5", "g3", "g6"],
    tags: ["라이즈", "첫직캠"],
    desc: "처음 본 직캠으로 시작하는 입덕 기록",
    questions: [
      { n: 1, label: "첫직캠", src: "youtube", ratio: "16:9" },
      {
        n: 2,
        label: "그때의 최애",
        src: "options",
        ratio: "1:1",
        options: ["쇼타로", "은석", "성찬", "원빈", "소희", "앤톤"],
      },
      {
        n: 3,
        label: "지금의 최애",
        src: "options",
        ratio: "1:1",
        options: ["쇼타로", "은석", "성찬", "원빈", "소희", "앤톤"],
      },
      { n: 4, label: "입덕 곡", src: "music", ratio: "1:1" },
    ],
  },
  {
    id: "yearend",
    title: "연말 노래 결산표",
    by: "@trackloop",
    count: "참여 188",
    cells: ["g4", "g6", "g1", "g3"],
    tags: ["연말결산", "노래"],
    desc: "올해 제일 많이 들은 노래로 채우는 결산",
    questions: [
      { n: 1, label: "올해의 노래", src: "music", ratio: "1:1" },
      { n: 2, label: "숨은 명곡", src: "music", ratio: "1:1" },
      { n: 3, label: "내년 기대", src: "music", ratio: "1:1" },
      { n: 4, label: "한 줄 평", src: "text", ratio: "2:1" },
    ],
  },
];

export function getTemplate(id: string): MockTemplate | null {
  return TEMPLATES.find((t) => t.id === id) ?? null;
}

/* ---------- 세션 (localStorage) ---------- */

export type MockAnswer =
  | { kind: "img"; v: string }
  | {
      kind: "label";
      v: string;
      g?: string;
      img?: string;
      subtitle?: string;
      sourceId?: string;
    }
  | { kind: "empty" }; // 텅 — 명시적 선택 안 함

export type MockResponse = {
  name: string;
  avatar?: string | null;
  at: number;
  answers: Record<number, MockAnswer | undefined>;
  journey?: {
    items: Array<{ name: string; imageUrl: string }>;
    destination?: { name: string; imageUrl: string } | null;
  };
};

export type MockSession = {
  code: string;
  templateId: string;
  title: string;
  titleAccent?: {
    text: string;
    color: string;
  };
  mode: "single" | "multi";
  closed: boolean;
  createdAt: number;
  responses: Array<MockResponse>;
};

const SESSIONS_KEY = "ducktility-sessions";
const SESSION_DB = "ducktility-mock-db";
const SESSION_STORE = "sessions";

function compactSession(session: MockSession): MockSession {
  return {
    ...session,
    responses: session.responses.map((response) => ({
      name: response.name,
      avatar: null,
      at: response.at,
      answers: {},
      journey: response.journey
        ? {
            items: response.journey.items.map((item) => ({
              name: item.name,
              imageUrl: "",
            })),
            destination: response.journey.destination
              ? { name: response.journey.destination.name, imageUrl: "" }
              : null,
          }
        : undefined,
    })),
  };
}

function openSessionDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(SESSION_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SESSION_STORE)) {
        db.createObjectStore(SESSION_STORE, { keyPath: "code" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idbPutSession(session: MockSession) {
  const db = await openSessionDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(SESSION_STORE, "readwrite");
    tx.objectStore(SESSION_STORE).put(session);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function idbGetSession(code: string): Promise<MockSession | null> {
  const db = await openSessionDb();
  const result = await new Promise<MockSession | undefined>(
    (resolve, reject) => {
      const tx = db.transaction(SESSION_STORE, "readonly");
      const request = tx.objectStore(SESSION_STORE).get(code);
      request.onsuccess = () =>
        resolve(request.result as MockSession | undefined);
      request.onerror = () => reject(request.error);
    },
  );
  db.close();
  return result ?? null;
}

async function idbGetAllSessions(): Promise<Record<string, MockSession>> {
  const db = await openSessionDb();
  const sessions = await new Promise<Array<MockSession>>((resolve, reject) => {
    const tx = db.transaction(SESSION_STORE, "readonly");
    const request = tx.objectStore(SESSION_STORE).getAll();
    request.onsuccess = () => resolve(request.result as Array<MockSession>);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return Object.fromEntries(sessions.map((session) => [session.code, session]));
}

export function loadSessions(): Record<string, MockSession> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(SESSIONS_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function saveSession(session: MockSession) {
  const all = loadSessions();
  all[session.code] = compactSession(session);
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(all));
    return;
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== "QuotaExceededError")
      throw error;
  }

  const compact = Object.fromEntries(
    Object.entries(all)
      .sort(([, a], [, b]) => b.createdAt - a.createdAt)
      .filter(([code], index) => code === session.code || index < 4),
  );
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(compact));
  } catch {
    localStorage.setItem(
      SESSIONS_KEY,
      JSON.stringify({ [session.code]: compactSession(session) }),
    );
  }
}

export function getSession(code: string): MockSession | null {
  return loadSessions()[code] ?? null;
}

export async function loadSessionsAsync(): Promise<
  Record<string, MockSession>
> {
  if (typeof window === "undefined" || !("indexedDB" in window))
    return loadSessions();
  try {
    const fromDb = await idbGetAllSessions();
    return Object.keys(fromDb).length ? fromDb : loadSessions();
  } catch {
    return loadSessions();
  }
}

export async function saveSessionAsync(session: MockSession) {
  if (typeof window !== "undefined" && "indexedDB" in window) {
    await idbPutSession(session);
  }
  saveSession(session);
}

export async function getSessionAsync(
  code: string,
): Promise<MockSession | null> {
  if (typeof window === "undefined" || !("indexedDB" in window))
    return getSession(code);
  try {
    return (await idbGetSession(code)) ?? getSession(code);
  } catch {
    return getSession(code);
  }
}

export function genCode(): string {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++)
    out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function getUser(): { handle: string } | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem("ducktility-user") ?? "null");
  } catch {
    return null;
  }
}

/* 취합 미리보기용 목 응답자 — mockup.html 취합 대시보드의 두리·뽀삐·하키·moni */
export const MOCK_RESPONDERS: Array<MockResponse> = [
  {
    name: "두리",
    at: Date.now() - 5 * 60000,
    answers: {
      1: { kind: "label", v: "", g: "g1" },
      2: { kind: "label", v: "", g: "g2" },
      3: { kind: "label", v: "", g: "g3" },
      4: { kind: "label", v: "", g: "g4" },
      5: { kind: "label", v: "별하", g: "g5" },
    },
  },
  {
    name: "뽀삐",
    at: Date.now() - 22 * 60000,
    answers: {
      1: { kind: "label", v: "", g: "g4" },
      2: { kind: "label", v: "", g: "g1" },
      3: { kind: "label", v: "", g: "g5" },
      4: { kind: "label", v: "", g: "g2" },
      5: { kind: "label", v: "서온", g: "g3" },
    },
  },
  {
    name: "하키",
    at: Date.now() - 60 * 60000,
    answers: {
      1: { kind: "label", v: "", g: "g2" },
      2: { kind: "empty" },
      3: { kind: "label", v: "", g: "g6" },
      4: { kind: "label", v: "", g: "g1" },
      5: { kind: "label", v: "봄눈", g: "g4" },
    },
  },
  {
    name: "moni",
    at: Date.now() - 3 * 3600000,
    answers: {
      1: { kind: "label", v: "", g: "g5" },
      2: { kind: "label", v: "", g: "g3" },
      3: { kind: "label", v: "", g: "g2" },
      4: { kind: "label", v: "", g: "g6" },
      5: { kind: "label", v: "별하", g: "g1" },
    },
  },
];

export const MOCK_TRACKS = [
  { t: "잊을 만하면 (feat. 헤이즈)", a: "지올 팍", g: "g5" },
  { t: "잊을만하면 떠오르는", a: "어떤가요", g: "g3" },
  { t: "Love 119", a: "RIIZE", g: "g2" },
];

/* ---------- 작은 공용 컴포넌트 ---------- */

export function Cell({
  g,
  label,
  ratio,
  img,
  empty,
  className = "",
}: {
  g?: string;
  label?: string;
  ratio?: string;
  img?: string;
  empty?: boolean;
  className?: string;
}) {
  const aspect =
    ratio === "16:9"
      ? "16/9"
      : ratio === "2:1"
        ? "2/1"
        : ratio === "3:4"
          ? "3/4"
          : "1/1";
  return (
    <div
      className={`relative overflow-hidden rounded-lg ${empty ? "border-[1.5px] border-dashed border-grey-200 bg-white" : ""} ${className}`}
      style={{
        aspectRatio: aspect,
        background: img
          ? `url(${img}) center/cover`
          : empty
            ? undefined
            : g
              ? GRADS[g]
              : "#f2f4f6",
      }}
    >
      {empty ? (
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-sub">
          텅
        </span>
      ) : null}
      {label ? (
        <span className="absolute left-1.5 top-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-black text-grey-600">
          {label}
        </span>
      ) : null}
    </div>
  );
}

export function ThumbGrid({
  cells,
  labels,
}: {
  cells: Array<string>;
  labels?: Array<string>;
}) {
  const cols = cells.length > 4 ? "grid-cols-3" : "grid-cols-2";
  return (
    <div className={`grid ${cols} gap-1.5`}>
      {cells.map((g, i) => (
        <Cell key={i} g={g} label={labels?.[i]} />
      ))}
    </div>
  );
}

export function AnswerGrid({
  template,
  answers,
}: {
  template: MockTemplate;
  answers: Record<number, MockAnswer | undefined>;
}) {
  return (
    <div
      className={`grid gap-1.5 ${template.questions.length > 4 ? "grid-cols-3" : "grid-cols-2"}`}
    >
      {template.questions.map((q, i) => {
        const a = answers[q.n];
        if (a?.kind === "img")
          return <Cell key={q.n} img={a.v} label={q.label} />;
        if (a?.kind === "label")
          return (
            <Cell
              key={q.n}
              img={a.img}
              g={a.g ?? `g${(i % 6) + 1}`}
              label={q.label}
            />
          );
        if (a?.kind === "empty")
          return <Cell key={q.n} empty label={q.label} />;
        return (
          <div
            key={q.n}
            className="relative rounded-lg border-[1.5px] border-dashed border-line"
            style={{ aspectRatio: "1/1" }}
          >
            <span className="absolute left-1.5 top-1.5 rounded-full bg-paper px-2 py-0.5 text-[10px] font-black text-sub">
              {q.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function Credit({ by }: { by: string }) {
  return (
    <div className="flex items-center justify-between text-[10.5px] font-bold text-sub">
      <span>template by {by} · ducktility.studio</span>
      <img
        src="/logo_with_typo.svg"
        alt="ducktility"
        className="h-3 opacity-40"
      />
    </div>
  );
}
