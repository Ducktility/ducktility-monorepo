import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from "react";
import { Pencil, Plus } from "lucide-react";
import iconProfile from "./assets/icon-profile.svg";
import iconProfile2A from "./assets/icon-profile2-a.svg";
import iconProfile2B from "./assets/icon-profile2-b.svg";
import snsGoogle from "./assets/sns-google.svg";

/**
 * 디자인 시스템 컴포넌트 — Figma 덕틸리티 "컴포넌트" 섹션(46:1992) 구현.
 * 색은 styles.css @theme 토큰(bg-paper, text-grey-700, bg-brand …)만 쓴다.
 */

/** CTA 버튼 — Figma `button` (point=파랑, active=다크, unactive=비활성) */
type CtaButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "point" | "active" | "unactive";
  /** 라벨 왼쪽에 붙는 아이콘 (예: <SnsIcon provider="x" />) */
  icon?: ReactNode;
};

const ctaVariantClass = {
  point: "bg-brand hover:bg-brand-600",
  active: "bg-grey-700 hover:bg-grey-900",
  unactive: "bg-grey-200",
} as const;

/** CTA 버튼 클래스 — Link/a 등 버튼이 아닌 요소에 같은 룩을 입힐 때 쓴다 */
export function ctaClass(variant: keyof typeof ctaVariantClass = "point") {
  return `pressable-btn inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-btn px-[30px] text-title2 text-grey-50 disabled:bg-grey-200 ${ctaVariantClass[variant]}`;
}

export function CtaButton({
  variant = "point",
  icon,
  className = "",
  children,
  ...props
}: CtaButtonProps) {
  return (
    <button
      type="button"
      className={`${ctaClass(variant)} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}

/** 세그먼트 탭 — Figma `tapbar` (흰 썸이 선택 항목 위로 이동) */
export function Tabbar<T extends string>({
  items,
  value,
  onChange,
  className = "",
}: {
  items: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`flex h-11 items-stretch gap-1 rounded-lg bg-grey-400/10 p-1.5 ${className}`}
    >
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.value)}
            className={`pressable flex-1 rounded-md ${
              selected
                ? "bg-white text-title3 text-grey-700 shadow-[0px_1px_2px_0px_rgba(158,164,170,0.3)]"
                : "text-body3 text-grey-400/80 hover:text-grey-500"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

/** 필터 칩 — 완전한 pill. 선택=브랜드 틴트+보더, 비선택=흰 배경+헤어라인 */
export function Chip({
  selected = false,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      className={`pressable inline-flex h-9 shrink-0 items-center rounded-full border px-4 ${
        selected
          ? "border-brand bg-brand-50 text-title3 text-brand"
          : "border-line bg-white text-body3 text-muted hover:bg-paper"
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/** 인풋 필드 — Figma `inputfield` (md=폼 인풋, sm=연필 아이콘이 붙는 인라인 이름 편집) */
type InputFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  fieldSize?: "sm" | "md";
};

export function InputField({
  fieldSize = "md",
  className = "",
  ...props
}: InputFieldProps) {
  if (fieldSize === "sm") {
    return (
      <label
        className={`inline-flex items-center gap-1 rounded-[4px] bg-paper px-3 py-1.5 ${className}`}
      >
        <input
          className="w-full min-w-0 bg-transparent text-center text-[16px] font-semibold leading-[1.4] tracking-[-0.1px] text-grey-900 outline-none placeholder:text-grey-400"
          {...props}
        />
        <Pencil size={16} className="shrink-0 text-grey-700" />
      </label>
    );
  }
  return (
    <input
      className={`h-[46px] w-full rounded-field border border-transparent bg-paper p-3 text-body2 text-grey-900 outline-none placeholder:text-grey-400 focus:border-brand ${className}`}
      {...props}
    />
  );
}

/** 아이돌 카드 — Figma `idol`/`idol/small` (unfilled=빈 슬롯, filled=이미지, selected=파랑 테두리) */
export function IdolCard({
  label,
  image,
  size = "md",
  selected = false,
  className = "",
  onClick,
}: {
  label: string;
  /** 없으면 빈 슬롯(+ 아이콘)으로 그린다 */
  image?: string | null;
  size?: "md" | "sm";
  selected?: boolean;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`pressable flex flex-col items-center gap-2 ${className}`}
    >
      <span
        className={`relative flex items-center justify-center rounded-[4px] ${
          size === "md" ? "size-[107px]" : "size-[76px]"
        } ${image ? "" : "bg-paper"}`}
      >
        {image ? (
          <img
            src={image}
            alt=""
            className="absolute inset-0 size-full rounded-[4px] object-cover"
          />
        ) : (
          <Plus size={36} strokeWidth={1.6} className="text-grey-200" />
        )}
        {selected ? (
          <span className="absolute inset-0 rounded-[4px] border-[3px] border-brand" />
        ) : null}
      </span>
      <span
        className={`w-full text-center text-title3 ${
          selected ? "text-brand" : "text-grey-700"
        }`}
      >
        {label}
      </span>
    </button>
  );
}

/** 프로필 아이콘 — Figma `icon` profile(1인)/profile-2(2인, 파랑+검정) */
export function ProfileIcon({
  variant = "single",
  className = "size-12",
}: {
  variant?: "single" | "double";
  className?: string;
}) {
  return (
    <span className={`relative inline-block shrink-0 ${className}`} aria-hidden>
      {variant === "single" ? (
        <span className="absolute inset-[8.33%_14.58%_6.25%_14.58%]">
          <img src={iconProfile} alt="" className="block size-full" />
        </span>
      ) : (
        <>
          <span className="absolute inset-[18.75%_40.15%_19.13%_8.33%]">
            <img src={iconProfile2A} alt="" className="block size-full" />
          </span>
          <span className="absolute inset-[18.75%_8.33%_19.13%_40.15%]">
            <img src={iconProfile2B} alt="" className="block size-full" />
          </span>
        </>
      )}
    </span>
  );
}

/** 선택 카드 버튼 — Figma `button1` (개인용 취향표 등 큰 선택지) */
export function ChoiceCard({
  title,
  description,
  icon = "single",
  className = "",
  onClick,
}: {
  title: string;
  description: ReactNode;
  icon?: "single" | "double";
  className?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`pressable flex w-[168px] flex-col items-center gap-5 rounded-card bg-paper px-[21px] py-5 hover:bg-grey-100 ${className}`}
    >
      <span className="flex w-full flex-col items-center gap-3">
        <span className="text-center text-heading4 text-grey-700">
          {title}
        </span>
        <ProfileIcon variant={icon} className="size-12" />
      </span>
      <span className="text-center text-body3 text-grey-500">
        {description}
      </span>
    </button>
  );
}

/** 작은 액션 버튼 — Figma `button2` (+ 사람 추가하기) */
export function AddButton({
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`pressable-btn inline-flex items-center gap-1 rounded-btn-sm bg-brand py-[5px] pl-2 pr-2.5 text-title3 text-white hover:bg-brand-600 ${className}`}
      {...props}
    >
      <Plus size={20} strokeWidth={2.2} />
      {children}
    </button>
  );
}

/** 섹션 디바이더 — Figma `divider/L`(4px)·`divider/S`(2px) */
export function Divider({
  size = "sm",
  className = "",
}: {
  size?: "sm" | "lg";
  className?: string;
}) {
  return (
    <hr
      className={`border-0 bg-paper ${size === "lg" ? "h-1" : "h-0.5"} ${className}`}
    />
  );
}

/** SNS 아이콘 — Figma `sns` (X·카카오는 currentColor, 구글은 원본 컬러) */
export function SnsIcon({
  provider,
  className = "size-4",
}: {
  provider: "x" | "kakao" | "google";
  className?: string;
}) {
  if (provider === "google") {
    return <img src={snsGoogle} alt="" className={`shrink-0 ${className}`} />;
  }
  if (provider === "kakao") {
    return (
      <svg
        viewBox="0 0 16 14.9334"
        fill="none"
        aria-hidden
        className={`shrink-0 ${className}`}
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M8.00005 0C3.5815 0 0 2.76708 0 6.17983C0 8.30228 1.38525 10.1733 3.4947 11.2862L2.60715 14.5285C2.52873 14.815 2.85638 15.0433 3.10798 14.8773L6.99856 12.3096C7.32688 12.3412 7.66054 12.3597 8.00005 12.3597C12.4182 12.3597 16 9.59276 16 6.17983C16 2.76708 12.4182 0 8.00005 0"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 16 14.4625"
      fill="none"
      aria-hidden
      className={`shrink-0 ${className}`}
    >
      <path
        d="M12.6009 0H15.0544L9.69434 6.12617L16 14.4625H11.0627L7.19566 9.40657L2.77087 14.4625H0.31595L6.04904 7.90989L0 0H5.06262L8.55811 4.62133L12.6009 0ZM11.7399 12.994H13.0993L4.32392 1.39137H2.86506L11.7399 12.994Z"
        fill="currentColor"
      />
    </svg>
  );
}
