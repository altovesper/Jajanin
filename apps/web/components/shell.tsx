"use client";

import { loadApplications, loadTopups } from "@jajanin/db";
import { formatDate, formatTime } from "@jajanin/domain";
import {
  BookOpen,
  ChartColumn,
  ClipboardList,
  Gauge,
  Image as ImageIcon,
  Landmark,
  LayoutGrid,
  type LucideIcon,
  Menu as MenuIcon,
  MonitorSmartphone,
  RotateCcw,
  UserCheck,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { BoothMark, JajaninMark, Kbd, ScriptaLogo, cx } from "@/components/ui";
import { useBooth } from "@/lib/booth";
import { DEMO_DAY, NOW_MINUTES } from "@/lib/clock";
import { resetDemoData, useData, usePersonaSession, useQuery } from "@/lib/data";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  count?: number;
  keys?: string;
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cx(
        "group flex h-10 items-center gap-3 rounded-sm border-2 px-2.5 text-[14px] font-semibold transition-colors",
        active ? "border-ink bg-sun text-ink shadow-hard-sm" : "border-transparent text-sheet/85 hover:bg-white/10 hover:text-sheet",
      )}
    >
      <item.icon aria-hidden size={18} strokeWidth={2.1} />
      <span className="flex-1 truncate">{item.label}</span>
      {item.count ? (
        <span className={cx("tabular rounded-xs px-1.5 font-mono text-[11.5px] leading-5", active ? "bg-ink text-sun" : "bg-chili text-ink")}>
          {item.count}
        </span>
      ) : item.keys ? (
        <span aria-hidden className={cx("gap-1", active ? "flex" : "hidden group-hover:flex group-focus-visible:flex")}>
          {item.keys.split(" ").map((k, i) => (
            <span
              key={i}
              className={cx(
                "flex h-[18px] min-w-[18px] items-center justify-center rounded-[3px] border px-1 font-mono text-[10.5px] font-medium leading-none",
                active ? "border-ink/35 text-ink/70" : "border-sheet/25 text-sheet/60",
              )}
            >
              {k}
            </span>
          ))}
        </span>
      ) : null}
    </Link>
  );
}

function NavGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-6">
      <p className="label-mono mb-2 px-2.5 !text-sheet/50">{title}</p>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

/** G then a letter jumps between screens, like the mail apps people already know. */
function useGoKeys(routes: Record<string, string>) {
  const router = useRouter();
  const pending = useRef<number | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [contenteditable]")) return;
      const key = e.key.toLowerCase();
      if (pending.current !== null) {
        window.clearTimeout(pending.current);
        pending.current = null;
        const to = routes[key];
        if (to) {
          e.preventDefault();
          router.push(to);
        }
        return;
      }
      if (key === "g") pending.current = window.setTimeout(() => (pending.current = null), 900);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, routes]);
}

const GO = { b: "/app/booth", m: "/app/booth/menu", i: "/app/admin", l: "/app/admin/buku-besar", p: "/app/panduan" };

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { catalog } = useData();
  const { booth, setBoothId } = useBooth();
  const admin = usePersonaSession("Pak Dimas Prasetyo", "admin");
  const counts = useQuery(admin, async (tx) => ({
    topups: (await loadTopups(tx, { statuses: ["pending_review"] })).length,
    drivers: (await loadApplications(tx)).filter((a) => a.status === "submitted").length,
  }));
  useGoKeys(GO);

  const boothNav: NavItem[] = [
    { href: "/app/booth", label: "Papan pesanan", icon: LayoutGrid, keys: "G B" },
    { href: "/app/booth/menu", label: "Menu dan stok", icon: UtensilsCrossed, keys: "G M" },
    { href: "/app/booth/kapasitas", label: "Kapasitas slot", icon: Gauge },
    { href: "/app/booth/rekap", label: "Rekap penjualan", icon: ChartColumn },
  ];
  const adminNav: NavItem[] = [
    { href: "/app/admin", label: "Isi ulang", icon: Wallet, keys: "G I", ...(counts.data?.topups ? { count: counts.data.topups } : {}) },
    { href: "/app/admin/persetujuan", label: "Driver baru", icon: UserCheck, ...(counts.data?.drivers ? { count: counts.data.drivers } : {}) },
    { href: "/app/admin/buku-besar", label: "Buku besar", icon: Landmark, keys: "G L" },
    { href: "/app/admin/laporan", label: "Laporan", icon: ClipboardList },
  ];

  const boothPicker = (dark: boolean) => (
    <label className="block">
      <span className="sr-only">Pilih booth</span>
      <span
        className={cx(
          "flex items-center gap-2 rounded-sm border-2 py-1 pl-1.5 pr-1 focus-within:border-sun",
          dark ? "border-sheet/25 bg-white/5" : "border-ink/20 bg-sheet",
        )}
      >
        <BoothMark icon={booth.icon} kind={booth.kind} size={28} className="!border-[1.5px]" />
        <select
          value={booth.id}
          onChange={(e) => setBoothId(e.target.value)}
          className={cx(
            "h-8 min-w-0 flex-1 cursor-pointer truncate bg-transparent text-[13.5px] font-semibold outline-none [&_optgroup]:bg-sheet [&_optgroup]:text-muted [&_option]:bg-sheet [&_option]:text-ink",
            dark ? "text-sheet" : "text-ink",
          )}
        >
          <optgroup label="Makanan">
            {catalog.booths
              .filter((b) => b.kind === "food")
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
          </optgroup>
          <optgroup label="Minuman">
            {catalog.booths
              .filter((b) => b.kind === "drink")
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
          </optgroup>
        </select>
      </span>
    </label>
  );

  const navBody = (
    <>
      <NavGroup title="Konsol booth">
        <div className="mb-2 px-1">{boothPicker(true)}</div>
        {boothNav.map((item) => (
          <NavLink key={item.href} item={item} active={pathname === item.href} />
        ))}
      </NavGroup>

      <NavGroup title="Admin sekolah">
        {adminNav.map((item) => (
          <NavLink key={item.href} item={item} active={pathname === item.href} />
        ))}
      </NavGroup>

      <NavGroup title="Lainnya">
        <NavLink item={{ href: "/app/panduan", label: "Panduan", icon: BookOpen, keys: "G P" }} active={pathname === "/app/panduan"} />
        <NavLink item={{ href: "/demo", label: "Mode Demo 3 Layar", icon: MonitorSmartphone }} active={false} />
        <NavLink item={{ href: "/kredit", label: "Foto dan lisensi", icon: ImageIcon }} active={false} />
      </NavGroup>
    </>
  );

  const navFoot = (
    <>
      <button
        type="button"
        onClick={() => {
          if (window.confirm("Kembalikan semua data ke awal? Pesanan, isi ulang, dan perubahan menu yang kamu buat akan hilang.")) {
            void resetDemoData();
          }
        }}
        className="flex h-10 w-full items-center gap-2.5 rounded-sm px-2.5 text-[13px] font-semibold text-sheet/65 hover:bg-white/10 hover:text-sheet"
      >
        <RotateCcw aria-hidden size={16} /> Kembalikan data awal
      </button>
      <p className="mt-2 px-2.5 text-[11.5px] leading-4 text-sheet/45 max-lg:hidden">
        Pintasan: <Kbd className="!h-4 !border-sheet/30 !bg-transparent !text-sheet/60">G</Kbd> lalu huruf menu
      </p>
      <a href="https://scripta.web.id" className="mt-4 flex items-center gap-2.5 rounded-sm px-2 py-1.5 hover:bg-white/5">
        <ScriptaLogo size={24} bare />
        <span className="text-[12px] leading-4 text-sheet/70">
          Dibuat oleh
          <br />
          <span className="font-semibold text-sheet">SCRIPTA Team</span>
        </span>
      </a>
    </>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)] max-[1100px]:lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="sticky top-0 flex h-dvh flex-col overflow-y-auto bg-ink px-3 pb-4 pt-5 text-sheet max-lg:hidden">
        <Link href="/" className="flex items-center gap-2.5 px-1.5" aria-label="Jajanin, ke halaman depan">
          <JajaninMark size={36} />
          <span className="font-display text-[23px] font-extrabold leading-none tracking-tight">Jajanin</span>
        </Link>
        <p className="mt-3 px-2 text-[12.5px] leading-5 text-sheet/60">
          {catalog.school.name}
          <br />
          <span className="tabular">
            {formatDate(DEMO_DAY, { weekday: true })}, {formatTime(NOW_MINUTES)} WIB
          </span>
        </p>
        {navBody}
        <div className="mt-auto pt-6">{navFoot}</div>
      </aside>

      <PhoneBar boothPicker={boothPicker(true)} />

      <main id="isi" className="min-w-0 max-lg:pb-[calc(84px+env(safe-area-inset-bottom))]">
        {children}
      </main>

      <PhoneTabs
        pathname={pathname}
        topups={counts.data?.topups ?? 0}
        more={
          <>
            <p className="px-1 text-[12.5px] leading-5 text-sheet/60">
              {catalog.school.name}, <span className="tabular">{formatDate(DEMO_DAY, { weekday: true })}, {formatTime(NOW_MINUTES)} WIB</span>
            </p>
            {navBody}
            <div className="mt-6 border-t border-sheet/15 pt-4">{navFoot}</div>
          </>
        }
      />
    </div>
  );
}

/** Below 1024 px the sidebar folds into a slim canopy bar with the booth picker. */
function PhoneBar({ boothPicker }: { boothPicker: ReactNode }) {
  return (
    <div className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-ink px-4 text-sheet lg:hidden">
      <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Jajanin, ke halaman depan">
        <JajaninMark size={30} />
        <span className="font-display text-[20px] font-extrabold leading-none tracking-tight max-[360px]:hidden">Jajanin</span>
      </Link>
      <div className="ml-auto w-[min(240px,calc(100vw-150px))]">{boothPicker}</div>
    </div>
  );
}

/** Thumb-reach tabs for the screens used most, the rest behind Lainnya. */
function PhoneTabs({ pathname, topups, more }: { pathname: string; topups: number; more: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const tabs: { href: string; label: string; icon: LucideIcon; count?: number }[] = [
    { href: "/app/booth", label: "Papan", icon: LayoutGrid },
    { href: "/app/booth/menu", label: "Menu", icon: UtensilsCrossed },
    { href: "/app/admin", label: "Isi ulang", icon: Wallet, count: topups },
    { href: "/app/admin/buku-besar", label: "Buku besar", icon: Landmark },
  ];
  return (
    <>
      <nav
        aria-label="Menu utama"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t-[3px] border-chili bg-ink pb-[env(safe-area-inset-bottom)] text-sheet lg:hidden"
      >
        {tabs.map((t) => {
          const active = pathname === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cx("flex h-[80px] flex-col items-center justify-center gap-[7px] pb-1 pt-2 text-[12px] font-semibold", active ? "text-sun" : "text-sheet/80")}
            >
              <span className={cx("relative flex h-8 w-14 items-center justify-center rounded-[6px] transition-colors", active ? "bg-sun text-ink" : "")}>
                <t.icon aria-hidden size={21} strokeWidth={active ? 2.4 : 2} />
                {t.count ? (
                  <span className="tabular absolute -top-1.5 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-[4px] bg-chili px-1 text-[11.5px] font-extrabold leading-none text-sheet ring-2 ring-ink">
                    {t.count}
                  </span>
                ) : null}
              </span>
              {t.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          className="flex h-[80px] flex-col items-center justify-center gap-[7px] pb-1 pt-2 text-[12px] font-semibold text-sheet/80"
        >
          <span className="flex h-8 w-14 items-center justify-center">
            <MenuIcon aria-hidden size={21} strokeWidth={2} />
          </span>
          Lainnya
        </button>
      </nav>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Semua menu">
          <button type="button" aria-label="Tutup menu" className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-[10px] bg-ink px-3 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3 text-sheet">
            <div className="flex items-center justify-between px-1">
              <span aria-hidden className="mx-auto h-1 w-10 rounded-[2px] bg-sheet/25" />
            </div>
            <div className="mt-2 flex items-center justify-between px-1">
              <p className="font-display text-[19px] font-extrabold">Semua menu</p>
              <button type="button" onClick={() => setOpen(false)} className="flex size-11 items-center justify-center rounded-sm hover:bg-white/10" aria-label="Tutup">
                <X size={20} aria-hidden />
              </button>
            </div>
            {more}
          </div>
        </div>
      ) : null}
    </>
  );
}

/**
 * The canopy every app screen opens with: title and a plain line on the ink
 * roof, an optional aside on the right, then the striped valance. Whatever
 * is passed as `below` (the kiosk row) hangs under the valance.
 */
export function PageHead({
  title,
  note,
  actions,
  aside,
  below,
}: {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  below?: ReactNode;
}) {
  return (
    <>
      <header className="canopy">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 px-10 pb-7 pt-9 max-[1100px]:px-6 max-md:gap-y-2.5 max-md:px-4 max-md:pb-3.5 max-md:pt-3.5">
          <div className="min-w-0 max-w-[620px]">
            <h1 className="text-[36px] font-extrabold leading-[1.1] max-md:text-[22px]">{title}</h1>
            {note ? <p className="mt-2 text-[15.5px] leading-6 text-sheet/75 max-md:hidden">{note}</p> : null}
            {actions ? <div className="mt-4 flex flex-wrap items-center gap-2.5 max-md:mt-2.5">{actions}</div> : null}
          </div>
          {aside ? <div className="shrink-0 max-md:w-full">{aside}</div> : null}
        </div>
      </header>
      <div aria-hidden className="valance max-md:h-4 max-md:bg-[length:36px_16px]" />
      {below ? <div className="max-md:hidden">{below}</div> : null}
    </>
  );
}
