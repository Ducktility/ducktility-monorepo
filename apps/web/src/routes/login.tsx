import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useState } from "react";
import { GRADS } from "#/features/mock/mock";
import { CtaButton, SnsIcon } from "#/features/ui/ds";
import { AppHeader, BackButton, Page } from "#/features/ui/shell";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"login" | "handle">("login");
  const [handle, setHandle] = useState("");

  const finish = () => {
    localStorage.setItem(
      "ducktility-user",
      JSON.stringify({ handle: handle.trim() || "moonrise_psd" }),
    );
    navigate({ to: "/me" });
  };

  return (
    <Page header={<AppHeader back={<BackButton to="/" />} title="로그인" />}>
      {step === "login" ? (
        <div className="mx-auto max-w-md py-6">
          <div className="text-center">
            <h1 className="text-heading2">3초 만에 시작해요</h1>
            <p className="mt-1.5 text-sm font-medium text-muted">
              만들고, 모으고, 프로필에 남기려면 계정이 필요해요
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStep("handle")}
            className="mt-7 inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-lg bg-kakao text-[16px] font-semibold tracking-[-0.1px] text-grey-900"
          >
            <SnsIcon provider="kakao" />
            카카오로 계속하기
          </button>
          <button
            type="button"
            onClick={() => setStep("handle")}
            className="mt-2 inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-white text-[16px] font-semibold tracking-[-0.1px] text-grey-700"
          >
            <SnsIcon provider="google" />
            Google로 계속하기
          </button>
          <div className="mt-5 flex flex-col gap-2 rounded-card bg-paper p-4 text-body4 text-grey-600">
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-ok">✓</span>
              응답만 할 거예요 → 로그인 없이 링크로 바로
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-brand">✓</span>
              템플릿 만들기 · 총대 · 공유 링크 → 로그인 필요
            </div>
          </div>
          <p className="mt-4 text-center text-caption2 text-sub">
            계속하면 이용약관과 개인정보처리방침에 동의하게 돼요
            <br />
            작성 중이던 응답 초안은 로그인 후에도 그대로 남아요
          </p>
        </div>
      ) : (
        <div className="mx-auto max-w-md py-6">
          <h1 className="text-heading4">프로필 만들기</h1>
          <div className="mt-5 flex flex-col items-center gap-1.5">
            <span
              className="flex size-16 items-center justify-center rounded-full text-heading4 text-white"
              style={{ background: GRADS.g1 }}
            >
              {(handle || "문").slice(0, 1).toUpperCase()}
            </span>
            <button type="button" className="text-caption1 text-brand">
              사진 바꾸기
            </button>
          </div>
          <div className="mt-5 text-caption1 tracking-wide text-sub">
            핸들 — 크레딧에 이렇게 박혀요
          </div>
          <div className="mt-2 flex items-center gap-1 rounded-btn bg-paper px-4 py-3">
            <span className="text-title3 text-sub">@</span>
            <input
              value={handle}
              onChange={(e) => setHandle(e.target.value.replace(/[^\w.]/g, ""))}
              placeholder="moonrise_psd"
              className="w-full bg-transparent text-body3 outline-none placeholder:text-sub"
            />
            {handle ? (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-caption1 text-ok">
                <Check size={13} />
                사용 가능
              </span>
            ) : null}
          </div>
          <div className="mt-4 text-caption1 tracking-wide text-sub">트위터 (선택)</div>
          <div className="mt-2 flex items-center gap-1 rounded-btn bg-paper px-4 py-3">
            <span className="text-title3 text-sub">x.com/</span>
            <input placeholder="핸들" className="w-full bg-transparent text-body3 outline-none placeholder:text-sub" />
          </div>
          <div className="mt-4 text-caption1 tracking-wide text-sub">크레딧 미리보기</div>
          <div className="mt-2 rounded-card bg-paper px-4 py-3 text-center text-caption2 text-muted">
            template by @{handle.trim() || "moonrise_psd"} · ducktility.studio
          </div>
          <CtaButton onClick={finish} className="mt-6">
            시작하기
          </CtaButton>
        </div>
      )}
    </Page>
  );
}
