import { ORDER_STATUS_LABEL, ORDER_STATUS_TONE, type OrderStatus, type StatusTone, formatCoins } from "@jajanin/domain";
import {
  Beef,
  Citrus,
  Coffee,
  Cookie,
  CookingPot,
  CupSoda,
  Drumstick,
  EggFried,
  Fish,
  Flame,
  GlassWater,
  type LucideIcon,
  Milk,
  Salad,
  Sandwich,
  Soup,
  Utensils,
  Wheat,
} from "lucide-react";
import Image from "next/image";
import type { ComponentProps, ReactNode } from "react";

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

type ButtonVariant = "primary" | "sun" | "secondary" | "ghost" | "danger" | "go";
type ButtonSize = "sm" | "md" | "lg";

// Chili with ink text passes AA (5.3:1); white on chili would not.
const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-chili text-ink shadow-hard-sm hover:bg-[#ec6a44]",
  sun: "bg-sun text-ink shadow-hard-sm hover:bg-[#ffcd33]",
  go: "bg-leaf text-white shadow-hard-sm hover:bg-leaf-deep",
  secondary: "bg-sheet text-ink hover:bg-paper",
  ghost: "border-transparent text-ink hover:bg-paper-deep active:!translate-0",
  danger: "bg-sheet text-brick border-brick hover:bg-brick-soft",
};
const SIZE: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-[14px]",
  lg: "h-12 px-5 text-[16px]",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", className?: string) {
  return cx("btn", VARIANT[variant], SIZE[size], className);
}

export function Button({
  variant = "secondary",
  size = "md",
  className,
  children,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} {...props}>
      {children}
    </button>
  );
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cx(
        "inline-flex h-[19px] min-w-[19px] items-center justify-center rounded-xs border border-ink/40 bg-sheet px-1 font-mono text-[10.5px] leading-none text-muted",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

/** Keyboard hint drawn on the ink canopy. */
export const DARK_KBD = "!border-sheet/30 !bg-transparent !text-sheet/70";

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("eyebrow", className)}>{children}</p>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx("skeleton", className)} />;
}

export function EmptyState({ title, body, action, icon: Icon }: { title: string; body: string; action?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="rounded-md border-2 border-dashed border-ink/35 bg-sheet/80 px-6 py-9 text-center">
      {Icon ? <Icon aria-hidden className="mx-auto mb-3 size-7 text-muted" strokeWidth={1.8} /> : null}
      <p className="font-display text-[20px] font-bold leading-7">{title}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-[14.5px] leading-6 text-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title, error, onRetry }: { title: string; error: Error; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-md border-2 border-brick bg-brick-soft px-5 py-4">
      <p className="font-display text-[17px] font-bold text-brick">{title}</p>
      <p className="mt-1 text-ink-soft">{error.message}</p>
      {onRetry ? (
        <Button className="mt-3" size="sm" onClick={onRetry}>
          Coba lagi
        </Button>
      ) : null}
    </div>
  );
}

export const TONE_CLASS: Record<StatusTone, string> = {
  new: "text-chili-deep bg-sun-soft",
  progress: "text-ink bg-paper-deep",
  ready: "text-leaf-deep bg-leaf-soft",
  moving: "text-sky-deep bg-sky-soft",
  done: "text-muted bg-sheet",
  refunded: "text-brick bg-brick-soft",
};

/** Square status tag. Same words as the phone, from @jajanin/domain. */
export function StatusTag({ status, className }: { status: OrderStatus; className?: string }) {
  return <span className={cx("tag", TONE_CLASS[ORDER_STATUS_TONE[status]], className)}>{ORDER_STATUS_LABEL[status]}</span>;
}

export function Coins({ value, className }: { value: number; className?: string }) {
  return <span className={cx("tabular", className)}>{formatCoins(value)}</span>;
}

/** Booth marks are Lucide icons (ISC licence), drawn the same on web and mobile. */
export const BOOTH_ICONS: Record<string, LucideIcon> = {
  flame: Flame,
  soup: Soup,
  "cooking-pot": CookingPot,
  utensils: Utensils,
  drumstick: Drumstick,
  "egg-fried": EggFried,
  salad: Salad,
  fish: Fish,
  sandwich: Sandwich,
  cookie: Cookie,
  wheat: Wheat,
  beef: Beef,
  "cup-soda": CupSoda,
  citrus: Citrus,
  coffee: Coffee,
  milk: Milk,
  "glass-water": GlassWater,
};

/** Square booth mark: chili for food, sky for drinks. */
export function BoothMark({ icon, kind, size = 40, className }: { icon: string; kind: "food" | "drink"; size?: number; className?: string }) {
  const Icon = BOOTH_ICONS[icon] ?? Utensils;
  return (
    <span
      aria-hidden
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-sm border-2 border-ink",
        kind === "food" ? "bg-chili-soft text-chili-deep" : "bg-sky-soft text-sky-deep",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <Icon size={Math.round(size * 0.52)} strokeWidth={2.1} />
    </span>
  );
}

/**
 * Menu art: the dish photo (same files as the phone, /public/menu) with the
 * ink edge; items without a photo get the booth icon on a plate ring.
 */
export function MenuArt({ icon, kind, size = 88, className, photoUrl }: { icon: string; kind: "food" | "drink"; size?: number; className?: string; photoUrl?: string | null }) {
  if (photoUrl) {
    return (
      // Plain img: the files are already sized and compressed.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photoUrl} alt="" width={size} height={size} loading="lazy" decoding="async" className={cx("shrink-0 rounded-sm border-2 border-ink object-cover", className)} style={{ width: size, height: size }} />
    );
  }
  const Icon = BOOTH_ICONS[icon] ?? Utensils;
  return (
    <span
      aria-hidden
      className={cx(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm border-2 border-ink",
        kind === "food" ? "bg-chili-soft" : "bg-sky-soft",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <svg className="absolute inset-0 size-full" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="35" fill="#FFFDF8" fillOpacity="0.75" stroke="#141F38" strokeOpacity="0.15" strokeWidth="2.5" />
      </svg>
      <Icon className={cx("relative", kind === "food" ? "text-chili-deep" : "text-sky-deep")} size={Math.round(size * 0.42)} strokeWidth={1.9} />
    </span>
  );
}

/**
 * The product mark: a warm bowl of rice with steam rising, on a sun tile with
 * the hard ink shadow. Same geometry as docs/brand/jajanin-mark.svg.
 */
export function JajaninMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 48 48" className={className}>
      <rect x="6" y="6" width="40" height="40" rx="6" fill="#141F38" /><rect x="2" y="2" width="40" height="40" rx="6" fill="#FFC000" stroke="#141F38" strokeWidth="3" /><path d="M17.5 12.5c-1.6-1.6 1.6-3.2 0-5M22.5 11.5c-1.6-1.6 1.6-3.2 0-5M27.5 12.5c-1.6-1.6 1.6-3.2 0-5" fill="none" stroke="#141F38" strokeWidth="2.2" strokeLinecap="round" /><path d="M11.5 24c0-6.5 4.8-9.5 10.5-9.5s10.5 3 10.5 9.5z" fill="#FFFDF8" stroke="#141F38" strokeWidth="2.5" strokeLinejoin="round" /><circle cx="18.5" cy="19.6" r="1.9" fill="#E4572E" stroke="#141F38" strokeWidth="1.2" /><path d="M24 17.6l3.4 2.6" stroke="#2C9A55" strokeWidth="2.6" strokeLinecap="round" /><path d="M7.5 24h29c0 7.2-6 12-14.5 12S7.5 31.2 7.5 24z" fill="#E4572E" stroke="#141F38" strokeWidth="3" strokeLinejoin="round" /><path d="M12 28.5h20" stroke="#141F38" strokeOpacity=".35" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * SCRIPTA Team logo. On cream it sits on an ink tile, like every other boxed
 * element here; on the ink bands (sidebar, closing, footer) the tile would
 * vanish into the ground, so the lime mark stands alone at full size.
 */
export function ScriptaLogo({ size, bare = false }: { size: number; bare?: boolean }) {
  if (bare) {
    return <Image src="/scripta-logo.png" alt="SCRIPTA Team" width={size} height={size} className="shrink-0" />;
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-sm bg-ink"
      style={{ width: size, height: size }}
      role="img"
      aria-label="SCRIPTA Team"
    >
      <Image src="/scripta-logo.png" alt="" width={Math.round(size * 0.72)} height={Math.round(size * 0.72)} />
    </span>
  );
}
