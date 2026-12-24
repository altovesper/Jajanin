"use client";

import { type OrderView, loadLedgerTransactions, loadOrders } from "@jajanin/db";
import { LEDGER_KIND_LABEL, WALLET_OWNER_LABEL, formatCoinsSigned } from "@jajanin/domain";
import { ArrowLeft, Check, RotateCcw } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { Board } from "@/components/board";
import { BootFailure } from "@/components/boot";
import { BuyerPane } from "@/components/demo/buyer";
import { DriverPane } from "@/components/demo/driver";
import { BoothMark, JajaninMark, ScriptaLogo, Skeleton, cx } from "@/components/ui";
import { DEMO_DAY, wibTime } from "@/lib/clock";
import { DataProvider, resetDemoData, useBoothSession, useData, usePersonaSession, useQuery } from "@/lib/data";

export default function DemoPage() {
  return (
    <DataProvider fallback={<DemoSkeleton />} failure={(error, retry) => <BootFailure error={error} retry={retry} />}>
      <Demo />
    </DataProvider>
  );
}

const STEPS = [
  { title: "Nadia memesan", body: "Pilih menu, slot, antar ke kelas, bayar koin" },
  { title: "Booth menerima", body: "Pesanan berbunyi di tablet, ketuk Terima" },
  { title: "Disiapkan, lalu siap", body: "Begitu siap, tugas antar terbit untuk driver" },
  { title: "Raka mengantar", body: "Ambil tugas, ambil di booth, tiba di kelas" },
  { title: "Kode serah", body: "Nadia membacakan 4 angka, Raka mengetiknya" },
  { title: "Koin cair", body: "Booth dan driver dibayar dari koin yang ditahan" },
];

function stepOf(o: OrderView | undefined): number {
  if (!o) return 0;
  switch (o.status) {
    case "paid":
      return 1;
    case "accepted":
    case "preparing":
      return 2;
    case "ready":
    case "awaiting_driver":
    case "picked_up":
      return 3;
    case "arrived":
      return 4;
    case "completed":
      return 6;
    default:
      return 0;
  }
}

function Demo() {
  const { catalog } = useData();
  const nadia = usePersonaSession("Nadia Putri", "buyer");
  const raka = usePersonaSession("Raka Aditya", "driver");
  const admin = usePersonaSession("Pak Dimas Prasetyo", "admin");
  const [boothId, setBoothId] = useState(catalog.booths.find((b) => b.slug === "nasi-ayam-geprek")!.id);
  const [tracked, setTracked] = useState<string[]>([]);
  // On phones one device shows at a time.
  const [view, setView] = useState<"buyer" | "booth" | "driver">("buyer");
  const booth = useBoothSession(boothId);

  const watch = useQuery(admin, async (tx) => {
    const orders = tracked.length ? (await loadOrders(tx, { serviceDate: DEMO_DAY })).filter((o) => tracked.includes(o.id)) : [];
    const ledger = await loadLedgerTransactions(tx, 5);
    return { orders, ledger };
  }, [tracked.join(",")]);

  const lead = watch.data?.orders.find((o) => o.fulfillment === "delivery") ?? watch.data?.orders[0];
  const step = stepOf(lead);

  return (
    <div className="min-h-dvh">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-ink px-8 py-3 text-sheet max-md:gap-2 max-md:px-4">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Jajanin, ke halaman depan">
            <JajaninMark size={32} />
            <span className="font-display text-[20px] font-extrabold">Jajanin</span>
          </Link>
          <span className="h-6 w-px bg-sheet/25 max-[420px]:hidden" />
          <h1 className="font-display text-[18px] font-bold max-[420px]:text-[16px]">Mode Demo 3 Layar</h1>
          <span className="hidden text-[13px] text-sheet/60 min-[1200px]:inline">
            Satu basis data, tiga orang, tiga sesi dengan hak akses masing-masing
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/app/booth" className="flex h-9 items-center gap-2 rounded-sm px-3 text-[13px] font-semibold text-sheet/80 hover:bg-white/10 max-md:hidden">
            <ArrowLeft size={15} aria-hidden /> Konsol booth dan admin
          </Link>
          <button
            type="button"
            onClick={() => window.confirm("Kembalikan data ke awal? Semua pesanan yang kamu buat di demo akan hilang.") && void resetDemoData()}
            className="flex h-10 items-center gap-2 rounded-sm border-2 border-sheet/30 px-3 text-[13px] font-semibold hover:border-sun"
          >
            <RotateCcw size={15} aria-hidden /> <span className="max-[420px]:sr-only">Ulangi dari awal</span>
          </button>
        </div>
      </header>

      <div aria-hidden className="valance max-md:h-4 max-md:bg-[length:36px_16px]" />
      <ol className="no-scrollbar mx-8 mt-4 grid grid-cols-6 overflow-hidden rounded-md bg-sheet shadow-[0_1px_0_#141f381a] max-[1180px]:mx-5 max-md:mx-0 max-md:mt-2 max-md:flex max-md:overflow-x-auto max-md:rounded-none" aria-label="Alur demo">
        {STEPS.map((s, i) => {
          const done = i < step;
          const now = i === step && step < 6;
          return (
            <li key={s.title} className={cx("border-r border-ink/10 px-4 py-2.5 last:border-r-0 max-md:shrink-0", now && "bg-sun", done && "bg-leaf-soft")}>
              <p className="flex items-center gap-1.5 text-[13px] font-bold">
                <span className={cx("tabular flex size-5 items-center justify-center rounded-xs border-2 border-ink text-[11px]", done ? "bg-leaf text-white" : "bg-sheet")}>
                  {done ? <Check size={12} strokeWidth={3} /> : i + 1}
                </span>
                {s.title}
              </p>
              <p className="mt-0.5 text-[11.5px] leading-4 text-muted max-[1200px]:hidden">{s.body}</p>
            </li>
          );
        })}
      </ol>

      <div role="tablist" aria-label="Layar yang ditampilkan" className="sticky top-0 z-20 grid grid-cols-3 gap-1.5 bg-tile-deep p-1.5 md:hidden">
        {(
          [
            ["buyer", "Nadia, pembeli"],
            ["booth", "Booth"],
            ["driver", "Raka, driver"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={view === k}
            onClick={() => setView(k)}
            className={cx("h-11 rounded-sm text-[13.5px] font-bold", view === k ? "border-2 border-ink bg-sun shadow-hard-sm" : "text-ink-soft")}
          >
            {label}
          </button>
        ))}
      </div>

      <main className="grid grid-cols-[340px_minmax(0,1fr)_340px] gap-6 px-8 pb-6 pt-6 max-[1180px]:grid-cols-2 max-[1180px]:px-5 max-md:block max-md:px-0 max-md:pt-0">
        <div className={cx(view !== "buyer" && "max-md:hidden")}>
        <Device kind="phone" label="Ponsel pembeli" who="Nadia Putri, XI IPA 2">
          <BuyerPane
            session={nadia}
            onPlaced={(ids, boothIds) => {
              setTracked(ids);
              if (boothIds[0]) setBoothId(boothIds[0]);
            }}
          />
        </Device>
        </div>

        <div className={cx("max-[1180px]:col-span-2 max-[1180px]:row-start-2", view !== "booth" && "max-md:hidden")}>
          <Device kind="tablet" label="Tablet booth" who={`${catalog.booths.find((b) => b.id === boothId)!.keeperName}`}>
            <div className="flex h-full flex-col">
              <div className="flex items-center gap-2.5 border-b-2 border-ink bg-sheet px-4 py-2">
                <BoothMark icon={catalog.booths.find((b) => b.id === boothId)!.icon} kind={catalog.booths.find((b) => b.id === boothId)!.kind} size={30} />
                <select
                  aria-label="Booth yang ditampilkan"
                  value={boothId}
                  onChange={(e) => setBoothId(e.target.value)}
                  className="h-8 min-w-0 flex-1 bg-transparent font-display text-[16px] font-extrabold outline-none"
                >
                  {catalog.booths.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                {lead && lead.boothId !== boothId ? (
                  <button type="button" onClick={() => setBoothId(lead.boothId)} className="rounded-sm bg-sun px-2 py-1 text-[12px] font-bold">
                    Lihat booth pesanan Nadia
                  </button>
                ) : null}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                <Board key={boothId} session={booth} compact />
              </div>
            </div>
          </Device>
        </div>

        <div className={cx(view !== "driver" && "max-md:hidden")}>
          <Device kind="phone" label="Ponsel driver" who="Raka Aditya, XII IPS 1">
            <DriverPane session={raka} />
          </Device>
        </div>
      </main>

      <section className="panel mx-8 mb-8 p-0 max-[1180px]:mx-5 max-md:mx-4 max-md:mt-4" aria-label="Buku besar terbaru">
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-ink/15 px-5 py-2.5 max-md:px-4">
          <h2 className="font-display text-[16px] font-extrabold">Buku besar, langsung</h2>
          <p className="text-[12.5px] text-muted">Dilihat dari sesi admin. Setiap baris berpasangan dan jumlahnya nol.</p>
        </header>
        {watch.status !== "ready" ? (
          <Skeleton className="m-4 h-16" />
        ) : (
          <ul className="grid grid-cols-5 divide-x divide-ink/10 max-[1180px]:grid-cols-2 max-md:grid-cols-1 max-md:divide-x-0 max-md:divide-y">
            {watch.data.ledger.map((t) => (
              <li key={t.id} className="px-4 py-3 text-[12.5px]">
                <p className="flex justify-between gap-2">
                  <strong>{LEDGER_KIND_LABEL[t.kind]}</strong>
                  <span className="tabular font-mono text-muted">{wibTime(t.at)}</span>
                </p>
                {t.entries.map((e, i) => (
                  <p key={i} className="flex justify-between gap-2">
                    <span className="truncate text-muted" title={WALLET_OWNER_LABEL[e.ownerType]}>
                      {e.ownerName}
                    </span>
                    <span className={cx("tabular shrink-0 font-semibold", e.amountCoins >= 0 ? "text-leaf-deep" : "text-brick")}>{formatCoinsSigned(e.amountCoins)}</span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="flex items-center justify-center gap-3 pb-8 text-[12.5px] text-muted">
        <ScriptaLogo size={26} /> Proyek SCRIPTA Team,{" "}
        <a className="underline-offset-2 hover:underline" href="https://scripta.web.id">
          scripta.web.id
        </a>
        <Link href="/kredit" className="underline-offset-2 hover:underline">
          Foto dan lisensi
        </Link>
      </footer>
    </div>
  );
}

function Device({ kind, label, who, children }: { kind: "phone" | "tablet"; label: string; who: string; children: ReactNode }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex items-baseline justify-between gap-2 px-1 max-md:hidden">
        <span className="label-mono">{label}</span>
        <span className="truncate text-[12.5px] font-semibold">{who}</span>
      </figcaption>
      <div className={cx("border-[3px] border-ink bg-ink shadow-hard-lg max-md:rounded-none max-md:border-0 max-md:p-0 max-md:shadow-none", kind === "phone" ? "rounded-[30px] p-2" : "rounded-[22px] p-2.5")}>
        <div className={cx("overflow-hidden bg-paper max-md:h-[calc(100dvh-150px)] max-md:rounded-none", kind === "phone" ? "h-[620px] rounded-[22px]" : "h-[620px] rounded-[14px]")}>
          {kind === "phone" ? (
            <div className="flex h-full flex-col">
              <div className="flex h-6 shrink-0 items-center justify-between bg-sheet px-5 text-[11px] font-semibold max-md:hidden">
                <span className="tabular">09.12</span>
                <span className="h-3.5 w-16 rounded-[7px] bg-ink" aria-hidden />
                <span className="tabular">87%</span>
              </div>
              <div className="min-h-0 flex-1">{children}</div>
            </div>
          ) : (
            children
          )}
        </div>
      </div>
    </figure>
  );
}

function DemoSkeleton() {
  return (
    <div aria-busy="true" aria-label="Menyiapkan demo">
      <div className="flex h-[58px] items-center gap-3 border-b-2 border-ink bg-ink px-8">
        <JajaninMark size={32} />
        <span className="font-display text-[20px] font-extrabold text-sheet">Jajanin</span>
        <span className="ml-4 text-[13px] text-sheet/60">Menyiapkan Postgres di browser…</span>
      </div>
      <Skeleton className="h-[58px] w-full !rounded-none" />
      <div className="grid grid-cols-[340px_minmax(0,1fr)_340px] gap-6 px-8 pt-12">
        <Skeleton className="h-[640px] rounded-[30px]" />
        <Skeleton className="h-[640px] rounded-[22px]" />
        <Skeleton className="h-[640px] rounded-[30px]" />
      </div>
    </div>
  );
}
