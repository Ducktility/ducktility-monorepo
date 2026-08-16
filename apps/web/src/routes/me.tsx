import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  GRADS,
  ThumbGrid,
  getUser,
  loadSessionsAsync,
} from "#/features/mock/mock";
import type { MockSession } from "#/features/mock/mock";
import { Tabbar } from "#/features/ui/ds";
import { Page, PageTitle } from "#/features/ui/shell";

export const Route = createFileRoute("/me")({ component: MyPage });

const MY_TEMPLATES = [
  {
    id: "official-basic",
    title: "2026 하반기 ___ 취향표",
    cells: ["g1", "g2", "g3", "g4", "g5", "g6"],
    stats: [
      { v: "1,247", d: "+214", label: "참여" },
      { v: "312", label: "공유" },
      { v: "38", label: "저장된 취향표" },
    ],
  },
  {
    id: "cp",
    title: "최애 CP 외견 고찰표",
    cells: ["g3", "g1", "g2", "g4"],
    stats: [
      { v: "402", d: "+12", label: "참여" },
      { v: "67", label: "공유" },
      { v: "9", label: "저장된 취향표" },
    ],
  },
];

function MyPage() {
  const [sessions, setSessions] = useState<Array<MockSession>>([]);
  const [user, setUser] = useState<{ handle: string } | null>(null);
  const [tab, setTab] = useState<"chart" | "templates" | "sessions">("chart");

  useEffect(() => {
    setUser(getUser());
    void loadSessionsAsync().then((loaded) =>
      setSessions(
        Object.values(loaded).sort((a, b) => b.createdAt - a.createdAt),
      ),
    );
  }, []);

  const handle = user?.handle ?? "nabi_04";

  return (
    <Page
      aside={<AccountAside handle={handle} user={user} sessions={sessions} />}
    >
      <PageTitle
        title="보관함"
        desc="대표 취향표, 내 템플릿, 저장된 취향표를 모아 봅니다."
      />

      <section className="mt-5">
        <Tabbar
          className="max-w-md"
          items={[
            { value: "chart", label: "메인 취향표" },
            { value: "templates", label: `내 템플릿 ${MY_TEMPLATES.length}` },
            { value: "sessions", label: `저장된 취향표 ${sessions.length}` },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === "chart" ? (
          <section className="mt-6">
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_220px] md:items-start">
              <div>
                <div className="flex items-center border-b border-line pb-3">
                  <h2 className="text-title2 text-grey-700">
                    2026 상반기 취향표
                  </h2>
                  <span className="ml-auto rounded-full bg-paper px-3 py-1 text-caption1 text-grey-600">
                    프로필 고정
                  </span>
                </div>
                <div className="mt-4 max-w-md">
                  <ThumbGrid cells={["g2", "g1", "g4", "g5", "g3", "g6"]} />
                </div>
              </div>
              <aside className="border-t border-line pt-4 md:border-t-0 md:pt-0">
                <div className="text-caption1 text-sub">스냅샷</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["2025 하반기", "2025 상반기", "2024 연말"].map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-paper px-3 py-1.5 text-caption1 text-grey-600"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-body4 text-sub">
                  갱신하면 이전 버전은 자동으로 스냅샷에 남습니다.
                </p>
                <button
                  type="button"
                  className="pressable mt-4 w-full rounded-btn bg-paper py-2.5 text-title4 text-grey-600 hover:bg-line"
                >
                  지금 취향으로 갱신하기
                </button>
              </aside>
            </div>
          </section>
        ) : null}

        {tab === "templates" ? (
          <section className="mt-6">
            <div className="border-b border-line pb-3">
              <h2 className="text-title2 text-grey-700">내 템플릿</h2>
              <p className="mt-1 text-body4 text-sub">
                참여·공유 수는 갤러리 카드에도 함께 표시됩니다.
              </p>
            </div>
            <div className="divide-y divide-line">
              {MY_TEMPLATES.map((t) => (
                <TemplateRow key={t.id} template={t} />
              ))}
            </div>
          </section>
        ) : null}

        {tab === "sessions" ? (
          <section className="mt-6">
            <div className="border-b border-line pb-3">
              <h2 className="text-title2 text-grey-700">저장된 취향표</h2>
              <p className="mt-1 text-body4 text-sub">
                혼자 만든 결과와 링크로 모은 응답을 다시 열 수 있습니다.
              </p>
            </div>

            {sessions.length === 0 ? (
              <div className="py-10 text-center">
                <div className="text-title3 text-sub">
                  아직 저장된 취향표가 없어요
                </div>
                <p className="mt-1 text-body4 text-sub">
                  혼자 만들기나 다인용 링크 만들기를 완료하면 여기에 남습니다.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {sessions.map((s) => (
                  <SessionRow key={s.code} session={s} />
                ))}
              </div>
            )}
          </section>
        ) : null}
      </section>
    </Page>
  );
}

function AccountAside({
  handle,
  user,
  sessions,
}: {
  handle: string;
  user: { handle: string } | null;
  sessions: Array<MockSession>;
}) {
  return (
    <aside>
      <div className="flex items-center gap-3 border-b border-line pb-5">
        <span
          className="flex size-12 items-center justify-center rounded-full text-title2 text-white"
          style={{ background: GRADS.g2 }}
        >
          {handle.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-title1">@{handle}</div>
          <div className="mt-0.5 text-caption2 text-sub">
            스냅샷 3개 · 내 템플릿 {MY_TEMPLATES.length}개 · 저장된 취향표{" "}
            {sessions.length}개
          </div>
        </div>
      </div>

      {!user ? (
        <Link
          to="/login"
          className="pressable-btn mt-5 inline-flex h-10 w-full items-center justify-center rounded-btn bg-ink px-4 text-title3 text-white"
        >
          로그인
        </Link>
      ) : null}

      <div className="mt-6 border-t border-line pt-4">
        <div className="text-caption1 text-sub">설정</div>
        <div className="mt-2 divide-y divide-line">
          <div className="flex items-center justify-between py-3 text-title3 text-grey-600">
            언어
            <span className="rounded-full bg-paper px-3 py-1 text-caption1 text-grey-600">
              한국어
            </span>
          </div>
          <div className="flex items-center justify-between py-3 text-title3 text-grey-600">
            로그아웃
            <span className="text-caption1 text-destructive">탈퇴</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

function TemplateRow({
  template,
}: {
  template: (typeof MY_TEMPLATES)[number];
}) {
  return (
    <div className="grid gap-4 py-4 md:grid-cols-[72px_minmax(0,1fr)_240px] md:items-center">
      <Link
        to="/t/$id"
        params={{ id: template.id }}
        className="pressable block w-18 rounded-thumb border border-line bg-white p-1"
      >
        <ThumbGrid cells={template.cells} />
      </Link>
      <div className="min-w-0">
        <Link
          to="/t/$id"
          params={{ id: template.id }}
          className="block truncate text-title3 hover:text-brand"
        >
          {template.title}
        </Link>
        <div className="mt-1 text-caption2 text-sub">전체 공개 · 수정</div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {template.stats.map((stat) => (
          <div key={stat.label} className="rounded-btn bg-grey-25 px-2 py-2">
            <div className="text-title3 text-grey-700">
              {stat.v}
              {stat.d ? (
                <span className="ml-0.5 text-caption3 text-positive">
                  {stat.d}
                </span>
              ) : null}
            </div>
            <div className="text-caption4 text-sub">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SessionRow({ session }: { session: MockSession }) {
  const status =
    session.mode === "single" ? "1인용" : session.closed ? "마감" : "모집 중";
  const active = session.mode !== "single" && !session.closed;

  return (
    <div className="py-4">
      <div className="flex items-center gap-3">
        <Link
          to={session.mode === "single" ? "/result/$code" : "/s/$code"}
          params={{ code: session.code }}
          className="min-w-0 flex-1 truncate text-title3 hover:text-brand"
        >
          {session.title}
        </Link>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-caption1 ${
            active ? "bg-positive-weak text-positive" : "bg-paper text-sub"
          }`}
        >
          {status}
        </span>
      </div>
      <div className="mt-1.5 flex items-center text-caption2 text-sub">
        응답 {session.responses.length} ·{" "}
        {new Date(session.createdAt).toLocaleDateString("ko-KR")}
        <Link
          to={session.mode === "single" ? "/result/$code" : "/s/$code"}
          params={{ code: session.code }}
          className="ml-auto text-caption1 text-brand"
        >
          {session.mode === "single" ? "이미지 다시 받기" : "대시보드"}
        </Link>
      </div>
    </div>
  );
}
