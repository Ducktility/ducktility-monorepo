import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { mountMockupEditor } from "#/features/editor/mockupEngine";

export const Route = createFileRoute("/editor")({ component: EditorRoute });

/** 에디터 — 실제 UI/동작은 mockupEngine(명령형 DOM 엔진)이 전담하고 React는 mount만 담당한다. */
function EditorRoute() {
  const navigate = useNavigate();
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const mounted = mountMockupEditor(host, {
      onNavigate: (to) => navigate({ to: to as never }),
    });
    return () => mounted.destroy();
  }, [navigate]);

  return <div ref={hostRef} />;
}
