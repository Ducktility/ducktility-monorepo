import { Link } from "@tanstack/react-router";
import { ChevronLeft, Search } from "lucide-react";
import type { ReactNode } from "react";

/**
 * 앱 셸 — 모든 페이지가 같은 폭(max-w-6xl)·같은 헤더/푸터를 쓴다 (index.tsx 기준).
 * 페이지마다 컨테이너를 새로 만들지 말고 <Page>로 감싼다.
 */

export const SHELL = "mx-auto w-full max-w-6xl px-4";
export const PAGE_BODY = `${SHELL} flex-1 py-6`;

export function AppHeader({
  title,
  right,
}: {
  /** 이전 호출부 호환용. 헤더는 전역 뒤로가기를 노출하지 않는다. */
  back?: ReactNode;
  title?: string;
  right?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className={`${SHELL} flex min-h-14 items-center gap-2`}>
        <Link to="/" className="flex shrink-0 items-center">
          <img src="/logo_with_typo.svg" alt="ducktility" className="h-6" />
        </Link>
        {title ? (
          <span className="ml-2 hidden min-w-0 truncate border-l border-line pl-3 text-title3 text-grey-600 sm:block">
            {title}
          </span>
        ) : null}
        {right ?? <DefaultHeaderActions />}
      </div>
    </header>
  );
}

export function BackButton({ to, params }: { to: string; params?: object }) {
  return (
    <Link
      to={to as never}
      params={params as never}
      aria-label="뒤로"
      className="pressable inline-flex size-9 items-center justify-center rounded-full bg-paper text-grey-600 hover:bg-line"
    >
      <ChevronLeft size={18} />
    </Link>
  );
}

function DefaultHeaderActions() {
  return (
    <>
      <div className="ml-auto hidden h-10 w-[300px] max-w-[38vw] items-center gap-2 rounded-field border border-line bg-grey-25 px-3.5 text-body3 text-muted md:flex">
        <Search size={15} strokeWidth={2} className="shrink-0 text-sub" />
        템플릿, 인물, 그룹 검색
      </div>
      <Link
        to="/me"
        className="pressable hidden h-10 items-center rounded-btn px-3 text-title3 text-grey-600 hover:bg-paper md:inline-flex"
      >
        보관함
      </Link>
      <Link
        to="/new"
        className="pressable-btn ml-auto inline-flex h-10 items-center justify-center rounded-btn bg-brand px-4 text-title3 text-white hover:bg-brand-600 md:ml-0"
      >
        만들기
      </Link>
    </>
  );
}

export function AppFooter() {
  return (
    <footer className="mt-12 border-t border-line bg-grey-25">
      <div
        className={`${SHELL} flex flex-col gap-3 py-6 text-caption2 text-sub md:flex-row md:items-center`}
      >
        <span>© Ducktility</span>
        <div className="flex flex-wrap gap-x-4 gap-y-2 md:ml-auto">
          <Link to="/licenses" hash="fonts" className="hover:text-brand">
            폰트 라이선스
          </Link>
          <Link to="/licenses" hash="opensource" className="hover:text-brand">
            오픈소스 라이선스
          </Link>
        </div>
      </div>
    </footer>
  );
}

/**
 * 페이지 본문 — 항상 max-w-6xl.
 * 폼·응답처럼 한 컬럼이 자연스러운 화면은 PC에서 [본문 | 사이드] 2컬럼으로 펼친다.
 */
export function Page({
  children,
  aside,
  header,
  footer = true,
}: {
  children: ReactNode;
  /** PC에서 우측에 고정되는 요약/액션 컬럼 (모바일에서는 본문 아래로 흐른다) */
  aside?: ReactNode;
  header?: ReactNode;
  footer?: boolean;
}) {
  return (
    <main className="flex min-h-screen flex-col bg-white text-ink">
      {header ?? <AppHeader />}
      <div className={PAGE_BODY}>
        {aside ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
            <div className="min-w-0">{children}</div>
            <aside className="lg:sticky lg:top-24">{aside}</aside>
          </div>
        ) : (
          children
        )}
      </div>
      {footer ? <AppFooter /> : null}
    </main>
  );
}

/** 페이지 상단 제목 블록 — 모든 화면이 같은 리듬을 갖도록 */
export function PageTitle({
  eyebrow,
  title,
  desc,
  right,
}: {
  eyebrow?: ReactNode;
  title: string;
  desc?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-line pb-5">
      <div className="min-w-0 flex-1">
        {eyebrow ? (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-caption1 text-grey-600">
            {eyebrow}
          </div>
        ) : null}
        <h1 className="mt-3 text-heading2">{title}</h1>
        {desc ? (
          <p className="mt-1 max-w-2xl text-body3 text-muted">{desc}</p>
        ) : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

/** 카드 — 본문의 기본 그릇 (DESIGN.md: 14–16px 라운드, 헤어라인 보더) */
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-card border border-line bg-white p-5 ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="text-caption1 tracking-wide text-sub">{children}</div>;
}
