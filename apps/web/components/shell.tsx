"use client";

import { loadApplications, loadTopups } from "@jajanin/db";
import { formatDate, formatTime } from "@jajanin/domain";
import {
  BookOpen,
  ChartColumn,
  ClipboardList,
  Gauge,
  Landmark,
  LayoutGrid,
  type LucideIcon,
  MonitorSmartphone,
  RotateCcw,
  UserCheck,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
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
        <span className="hidden font-mono text-[10.5px] text-sheet/40 group-hover:inline">{item.keys}</span>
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

  return (
    <div className="grid min-h-dvh grid-cols-[248px_minmax(0,1fr)] max-[1100px]:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="sticky top-0 flex h-dvh flex-col overflow-y-auto border-r-2 border-ink bg-ink px-3 pb-4 pt-5 text-sheet">
        <Link href="/" className="flex items-center gap-2.5 px-1.5" aria-label="Jajanin, ke halaman depan">
          <JajaninMark size={36} />
          <span className="font-display text-[23px] font-extrabold leading-none tracking-tight">Jajanin</span>
        </Link>
        <p className="mt-3 px-2 text-[12.5px] leading-5 text-sheet/60">
          {catalog.school.name}
          <br />
          <span className="tabular">
            {formatDate(DEMO_DAY, { weekday: true })} · {formatTime(NOW_MINUTES)} WIB
          </span>
        </p>

        <NavGroup title="Konsol booth">
          <label className="mb-2 block px-1">
            <span className="sr-only">Pilih booth</span>
            <span className="flex items-center gap-2 rounded-sm border-2 border-sheet/25 bg-white/5 py-1 pl-1.5 pr-1 focus-within:border-sun">
              <BoothMark icon={booth.icon} kind={booth.kind} size={28} className="!border-[1.5px]" />
              <select
                value={booth.id}
                onChange={(e) => setBoothId(e.target.value)}
                className="h-8 min-w-0 flex-1 cursor-pointer truncate bg-transparent text-[13.5px] font-semibold text-sheet outline-none [&>option]:text-ink"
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
        </NavGroup>

        <div className="mt-auto pt-6">
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Kembalikan semua data ke awal? Pesanan, isi ulang, dan perubahan menu yang kamu buat akan hilang.")) {
                void resetDemoData();
              }
            }}
            className="flex h-9 w-full items-center gap-2.5 rounded-sm px-2.5 text-[13px] font-semibold text-sheet/65 hover:bg-white/10 hover:text-sheet"
          >
            <RotateCcw aria-hidden size={16} /> Kembalikan data awal
          </button>
          <p className="mt-2 px-2.5 text-[11.5px] leading-4 text-sheet/45">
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
        </div>
      </aside>
      <main id="isi" className="min-w-0">
        {children}
      </main>
    </div>
  );
}

/** Page heading used by every app screen: eyebrow, title, a quiet line, actions on the right. */
export function PageHead({ eyebrow, title, note, actions }: { eyebrow: string; title: ReactNode; note?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-10 pb-6 pt-9 max-[1100px]:px-6">
      <div className="min-w-0">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-2 text-[34px] font-extrabold leading-10">{title}</h1>
        {note ? <p className="mt-1.5 text-[15px] leading-6 text-muted">{note}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2.5">{actions}</div> : null}
    </header>
  );
}
