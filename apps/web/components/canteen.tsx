"use client";

import { formatTime, slotLoad, toMinutes } from "@jajanin/domain";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "@/components/ui";
import { NOW_MINUTES, demoAt } from "@/lib/clock";

// The canteen drawn from data: a row of kiosks under the canopy, each with
// its dish in the window, today's slips clipped on a string and a plank
// hung across when the slot is full; and the wall clock everyone checks.

export interface Kiosk {
  id: string;
  name: string;
  kind: "food" | "drink";
  /** Cover photo for the window, "/menu/cover-soto-ayam.webp". */
  photo: string | null;
  active: number;
  max: number;
}

const SLIPS_SHOWN = 6;

/**
 * One kiosk front. Sizes are fixed so the row reads as a street, not a grid
 * of cards; `hero` draws them larger on the landing page.
 */
function KioskFront({ k, selected, hero, index, onSelect }: { k: Kiosk; selected: boolean; hero: boolean; index: number; onSelect?: () => void }) {
  const load = slotLoad(k.active, k.max);
  const full = load.level === "full";
  const w = hero ? 196 : 164;
  const shown = Math.min(SLIPS_SHOWN, k.active);
  const label = `${k.name}: ${k.active} dari ${k.max} pesanan${full ? ", penuh" : load.level === "busy" ? ", hampir penuh" : ""}`;
  const Tag = onSelect ? "button" : "div";
  return (
    <Tag
      {...(onSelect ? { type: "button" as const, onClick: onSelect, "aria-pressed": selected } : { role: "img" })}
      aria-label={label}
      data-selected={selected || undefined}
      className={cx("group relative flex shrink-0 flex-col items-stretch text-left outline-offset-4", onSelect && "cursor-pointer")}
      style={{ width: w }}
    >
      {/* Signboard hung from the awning above on two strings; it swings a
          little when pointed at. */}
      <span aria-hidden className={cx("relative z-10 mx-1.5", hero && "hang-in")} style={hero ? { animationDelay: `${120 + index * 70}ms` } : undefined}>
      <span className="sway flex flex-col items-stretch">
      <span className={cx("relative mx-auto flex w-[64%] justify-between", hero ? "h-9" : "h-7")}>
        <span className="h-full w-[2px] bg-ink/60" />
        <span className="h-full w-[2px] bg-ink/60" />
        <span className="absolute -left-[3px] -top-[2px] size-[8px] rounded-[2px] border-2 border-ink bg-sun" />
        <span className="absolute -right-[3px] -top-[2px] size-[8px] rounded-[2px] border-2 border-ink bg-sun" />
      </span>
      <span
        className={cx(
          "signage relative flex items-center justify-center rounded-[3px] border-2 border-ink px-2 text-center leading-[1.05] shadow-hard-sm transition-colors",
          hero ? "h-[46px] text-[17px]" : "h-[40px] text-[15px]",
          selected ? "bg-sun" : "bg-sheet group-hover:bg-sun-soft",
        )}
      >
        <span className="line-clamp-2">{k.name}</span>
      </span>
      </span>
      </span>

      {/* Window with the dish, slips clipped along the top. */}
      <span aria-hidden className="relative mt-2.5 block overflow-hidden rounded-[3px] border-2 border-ink bg-paper-deep" style={{ height: hero ? 116 : 96 }}>
        {k.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={k.photo} alt="" loading="lazy" decoding="async" className={cx("size-full object-cover", full && "grayscale-[60%]")} />
        ) : null}
        <span className="absolute inset-x-0 top-0 h-[22px] bg-gradient-to-b from-ink/45 to-transparent" />
        <span className="absolute inset-x-2 top-[7px] h-[1.5px] bg-sheet/90" />
        <span className="absolute left-2.5 top-[6px] flex gap-[5px]">
          {Array.from({ length: shown }, (_, i) => (
            <span
              key={i}
              className="block h-[17px] w-[11px] rounded-b-[1.5px] border border-ink/60 bg-sheet"
              style={{ transform: `rotate(${((i * 37) % 9) - 4}deg)`, transformOrigin: "top center" }}
            />
          ))}
          {k.active > SLIPS_SHOWN ? (
            <span className="tabular ml-0.5 mt-0.5 rounded-[2px] bg-ink px-1 font-mono text-[10px] leading-[14px] text-sheet">+{k.active - SLIPS_SHOWN}</span>
          ) : null}
        </span>
        {full ? (
          <span className="signage absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-[8deg] rounded-[3px] border-2 border-ink bg-chili px-3 py-0.5 text-[19px] text-ink shadow-hard-sm">
            Penuh
          </span>
        ) : null}
      </span>

      {/* Counter with the load for the slot. */}
      <span
        aria-hidden
        className={cx(
          "mt-[-2px] flex items-center justify-between border-2 border-ink px-2.5",
          hero ? "h-[38px]" : "h-[34px]",
          k.kind === "food" ? "bg-chili-soft" : "bg-sky-soft",
        )}
      >
        <span className="flex h-[8px] flex-1 gap-[2px] pr-3">
          {Array.from({ length: Math.min(k.max, 30) }, (_, i) => (
            <span
              key={i}
              className={cx(
                "flex-1 rounded-[1px]",
                i < Math.round((k.active / Math.max(1, k.max)) * Math.min(k.max, 30))
                  ? full
                    ? "bg-brick"
                    : load.level === "busy"
                      ? "bg-chili"
                      : "bg-leaf"
                  : "bg-ink/15",
              )}
            />
          ))}
        </span>
        <span className="signage tabular text-[15px] leading-none">
          {k.active}/{k.max}
        </span>
      </span>
      <span aria-hidden className="mx-1 h-[10px] border-x-2 border-b-2 border-ink bg-ink/80" />
    </Tag>
  );
}

/**
 * The kiosk row, scrollable sideways on narrow screens. The selected kiosk is
 * scrolled into the middle once the row knows its width.
 */
export function KioskRow({
  kiosks,
  selectedId,
  onSelect,
  hero = false,
  caption,
  className,
}: {
  kiosks: Kiosk[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  hero?: boolean;
  caption?: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    const el = box.current;
    const sel = el?.querySelector<HTMLElement>("[data-selected]");
    if (el && sel && el.scrollWidth > el.clientWidth) {
      el.scrollTo({ left: sel.offsetLeft + sel.offsetWidth / 2 - el.clientWidth / 2, behavior: "smooth" });
    }
    measure();
  }, [selectedId, measure]);
  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);
  const step = (dir: 1 | -1) => box.current?.scrollBy({ left: dir * box.current.clientWidth * 0.7, behavior: "smooth" });
  const arrow = "absolute top-1/2 z-20 flex size-11 -translate-y-1/2 items-center justify-center rounded-sm border-2 border-ink bg-sun text-ink shadow-hard-sm transition-opacity hover:bg-sun-soft max-md:hidden";
  return (
    <figure className={cx("relative", className)}>
      <div className="relative">
        <div
          ref={box}
          onScroll={measure}
          className={cx(
            "no-scrollbar overflow-x-auto overscroll-x-contain",
            !edge.start && !edge.end && "fade-x",
            edge.start && !edge.end && "[mask-image:linear-gradient(to_right,#000_calc(100%-56px),transparent)]",
            !edge.start && edge.end && "[mask-image:linear-gradient(to_right,transparent,#000_56px)]",
          )}
        >
          <div className="flex w-max items-start gap-3 px-[clamp(20px,5vw,96px)]">
            {kiosks.map((k, i) => (
              <KioskFront key={k.id} k={k} index={i} hero={hero} selected={k.id === selectedId} {...(onSelect ? { onSelect: () => onSelect(k.id) } : {})} />
            ))}
          </div>
        </div>
        <button type="button" aria-label="Geser ke booth sebelumnya" onClick={() => step(-1)} className={cx(arrow, "left-4", edge.start && "pointer-events-none opacity-0")}>
          <ChevronLeft size={20} aria-hidden />
        </button>
        <button type="button" aria-label="Geser ke booth berikutnya" onClick={() => step(1)} className={cx(arrow, "right-4", edge.end && "pointer-events-none opacity-0")}>
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>
      {caption ? <figcaption className="mt-3 max-w-[900px] px-[clamp(20px,5vw,96px)] text-[13.5px] leading-5 text-muted">{caption}</figcaption> : null}
    </figure>
  );
}

/**
 * The classroom wall clock. The sun arc runs from now to the moment ordering
 * closes; the chili arc from there to the bell, when kitchens are cooking.
 */
export function SchoolClock({
  now,
  cutoff,
  bell,
  size = 132,
  seconds,
  className,
}: {
  /** Minutes since midnight. */
  now: number;
  /** Seconds past the minute; draws a second hand when given. */
  seconds?: number;
  cutoff: number;
  bell: string;
  size?: number;
  className?: string;
}) {
  const bellMin = toMinutes(bell);
  const c = 60;
  const minuteAngle = (m: number) => ((m % 60) / 60) * 360;
  const pt = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    // Rounded so server and browser print the same attribute values.
    return [Math.round((c + r * Math.cos(a)) * 100) / 100, Math.round((c + r * Math.sin(a)) * 100) / 100] as const;
  };
  const arc = (from: number, to: number, r: number) => {
    const a0 = minuteAngle(from);
    let a1 = minuteAngle(to);
    if (a1 <= a0) a1 += 360;
    const [x0, y0] = pt(a0, r);
    const [x1, y1] = pt(a1, r);
    return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  const hourDeg = (((now / 60) % 12) / 12) * 360;
  const secDeg = seconds === undefined ? null : (seconds % 60) * 6;
  const [sx, sy] = pt(secDeg ?? 0, 46);
  const [tx, ty] = pt((secDeg ?? 0) + 180, 10);
  const minDeg = minuteAngle(now);
  const [hx, hy] = pt(hourDeg, 27);
  const [mx, my] = pt(minDeg, 40);
  return (
    <svg
      role="img"
      aria-label={`Jam dinding ${formatTime(now)}. Pesan sebelum ${formatTime(cutoff)}, bel istirahat ${formatTime(bellMin)}.`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
    >
      <circle cx={c + 3} cy={c + 3} r="55" fill="#0b1224" />
      <circle cx={c} cy={c} r="55" fill="#FFFDF8" stroke="#141F38" strokeWidth="4" />
      <path d={arc(now, cutoff, 46)} fill="none" stroke="#FFC000" strokeWidth="9" />
      <path d={arc(cutoff, bellMin, 46)} fill="none" stroke="#E4572E" strokeWidth="9" />
      {Array.from({ length: 60 }, (_, i) => {
        const big = i % 5 === 0;
        const [x0, y0] = pt(i * 6, big ? 41 : 44);
        const [x1, y1] = pt(i * 6, 50);
        return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#141F38" strokeWidth={big ? 2.4 : 1} strokeOpacity={big ? 1 : 0.45} />;
      })}
      <line x1={c} y1={c} x2={hx} y2={hy} stroke="#141F38" strokeWidth="5" strokeLinecap="round" />
      <line x1={c} y1={c} x2={mx} y2={my} stroke="#141F38" strokeWidth="3" strokeLinecap="round" />
      {secDeg !== null ? <line x1={tx} y1={ty} x2={sx} y2={sy} stroke="#E4572E" strokeWidth="1.6" strokeLinecap="round" /> : null}
      <circle cx={c} cy={c} r="4.5" fill="#E4572E" stroke="#141F38" strokeWidth="2" />
    </svg>
  );
}

/**
 * The demo clock in seconds since midnight. It starts at the fixed demo time
 * so server and browser render the same first frame, then ticks with real
 * seconds (capped in demoAt, so it never crosses the cutoff).
 */
export function useDemoSeconds(): number {
  const [secs, setSecs] = useState(NOW_MINUTES * 60);
  useEffect(() => {
    const tick = () => {
      const d = demoAt();
      const wib = new Date(d.getTime() + 7 * 3600_000);
      setSecs(wib.getUTCHours() * 3600 + wib.getUTCMinutes() * 60 + wib.getUTCSeconds());
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return secs;
}

/** SchoolClock that runs: the hands and the sun arc move every second. */
export function LiveSchoolClock(props: { cutoff: number; bell: string; size?: number; className?: string }) {
  const secs = useDemoSeconds();
  return <SchoolClock {...props} now={secs / 60} seconds={secs % 60} />;
}

/** "17.42" style countdown to a minute-of-day, ticking every second. */
export function TimeLeft({ to, className }: { to: number; className?: string }) {
  const secs = useDemoSeconds();
  const left = Math.max(0, to * 60 - secs);
  const m = Math.floor(left / 60);
  const sec = left % 60;
  return (
    <span className={cx("tabular", className)} aria-live="off">
      {m} menit {String(sec).padStart(2, "0")} detik
    </span>
  );
}

/** The current demo time as "09.12", ticking. */
export function NowText({ className }: { className?: string }) {
  const secs = useDemoSeconds();
  return <span className={cx("tabular", className)}>{formatTime(Math.floor(secs / 60))}</span>;
}
