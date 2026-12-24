"use client";

import { type OrderView, type Session, applyOrderAction, loadOrders, loadSlotLoads } from "@jajanin/db";
import {
  type BoardColumn,
  FULFILLMENT_LABEL,
  ORDER_RULES,
  type OrderAction,
  availableActions,
  boardColumn,
  formatCoins,
  formatTime,
  slotLoad,
  slotState,
} from "@jajanin/domain";
import { AnimatePresence, motion } from "motion/react";
import { Bike, CircleCheck, Footprints, MapPin, Timer, X } from "lucide-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, ErrorState, Kbd, Skeleton, StatusTag, cx } from "@/components/ui";
import { type DemoMessage, chime, useDemoBus } from "@/lib/bus";
import { DEMO_DAY, NOW_MINUTES, demoAt, wibTime } from "@/lib/clock";
import { useData, useMutation, useQuery } from "@/lib/data";

const COLUMNS: { key: BoardColumn; title: string; hint: string; head: string }[] = [
  { key: "new", title: "Baru", hint: "Terima atau tolak", head: "bg-sun" },
  { key: "preparing", title: "Disiapkan", hint: "Masak, lalu tandai siap", head: "bg-chili-soft" },
  { key: "ready", title: "Siap", hint: "Serahkan atau tunggu driver", head: "bg-leaf-soft" },
];

const REJECT_REASONS = ["Bahan habis untuk slot ini", "Dapur kewalahan", "Booth tutup lebih awal"];

/** The booth's primary next step for an order, if it has one. */
function primaryAction(o: OrderView): OrderAction | null {
  const actions = availableActions(o, "booth").filter((a) => a !== "reject");
  return actions[0] ?? null;
}

export function useBoardData(session: Session) {
  return useQuery(
    session,
    async (tx) => {
      const [orders, loads] = await Promise.all([
        loadOrders(tx, { serviceDate: DEMO_DAY, boothId: session.boothId! }),
        loadSlotLoads(tx, DEMO_DAY),
      ]);
      return { orders, loads: loads.filter((l) => l.boothId === session.boothId) };
    },
    [session.boothId],
  );
}

/**
 * Three columns, one tap per step, big targets for wet hands. Used full size
 * in the console and compact inside the tablet frame of Mode Demo 3 Layar.
 */
export function Board({ session, compact = false, onAction }: { session: Session; compact?: boolean; onAction?: (orderId: string, status: string) => void }) {
  const { catalog } = useData();
  const mutate = useMutation();
  const query = useBoardData(session);
  const nextSlot = catalog.slots.find((s) => slotState(s, NOW_MINUTES).phase !== "over") ?? catalog.slots[0]!;
  const [slotId, setSlotId] = useState(nextSlot.id);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  // Inside the demo tablet each column pages instead of growing past the frame.
  const [colPage, setColPage] = useState<Record<string, number>>({});
  // Orders that arrived or were touched while this screen was open stay on top of their column.
  const [pinned, setPinned] = useState<string[]>([]);
  const [rejecting, setRejecting] = useState<OrderView | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // On phones one column shows at a time.
  const [phoneCol, setPhoneCol] = useState<BoardColumn>("new");

  const post = useDemoBus((m: DemoMessage) => {
    if (m.type === "order.placed" && m.boothIds.includes(session.boothId!)) {
      chime();
      setFresh((f) => new Set([...f, ...m.orderIds]));
      setPinned((p) => [...m.orderIds, ...p]);
      query.reload();
    } else if (m.type === "order.changed" || m.type === "delivery.claimed") {
      query.reload();
    }
  });

  const slot = catalog.slots.find((s) => s.id === slotId)!;
  const orders = useMemo(() => (query.data?.orders ?? []).filter((o) => o.breakSlotId === slotId), [query.data, slotId]);
  const byColumn = useMemo(() => {
    const map: Record<BoardColumn, OrderView[]> = { new: [], preparing: [], ready: [] };
    // Oldest first so the queue is fair, but what just arrived or was just handled sits on top.
    const rank = (o: OrderView) => {
      const i = pinned.indexOf(o.id);
      return i === -1 ? Number.MAX_SAFE_INTEGER : i;
    };
    const sorted = [...orders].sort((a, b) => rank(a) - rank(b) || (a.createdAt < b.createdAt ? -1 : 1));
    for (const o of sorted) {
      const col = boardColumn(o.status);
      if (col) map[col].push(o);
    }
    return map;
  }, [orders, pinned]);
  const done = orders.filter((o) => boardColumn(o.status) === null);
  const flat = [...byColumn.new, ...byColumn.preparing, ...byColumn.ready];

  async function run(o: OrderView, action: OrderAction, reason?: string) {
    setBusy(o.id);
    setError(null);
    try {
      const status = await mutate(session, (tx, s) => applyOrderAction(tx, s, o.id, action, { at: demoAt(), ...(reason ? { reason } : {}) }));
      post({ type: "order.changed", orderId: o.id, status, by: "booth" });
      onAction?.(o.id, status);
      setPinned((p) => [o.id, ...p.filter((x) => x !== o.id)]);
      setFresh((f) => {
        const next = new Set(f);
        next.delete(o.id);
        return next;
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  // J/K to move, Enter for the next step, X to reject, 1/2 for the slot.
  const runRef = useRef(run);
  runRef.current = run;
  useEffect(() => {
    if (compact) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, dialog")) return;
      const idx = flat.findIndex((o) => o.id === selected);
      if (e.key === "j" || e.key === "k") {
        e.preventDefault();
        const next = flat[Math.min(flat.length - 1, Math.max(0, idx + (e.key === "j" ? 1 : -1)))];
        if (next) setSelected(next.id);
      } else if (e.key === "Enter" && idx >= 0) {
        const o = flat[idx]!;
        const a = primaryAction(o);
        if (a) {
          e.preventDefault();
          void runRef.current(o, a);
        }
      } else if (e.key === "x" && idx >= 0 && flat[idx]!.status === "paid") {
        setRejecting(flat[idx]!);
      } else if (e.key === "1" || e.key === "2") {
        const s = catalog.slots[Number(e.key) - 1];
        if (s) setSlotId(s.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [compact, flat, selected, catalog.slots]);

  if (query.status === "loading") return <BoardSkeleton compact={compact} />;
  if (query.status === "error") return <ErrorState title="Papan pesanan tidak bisa dimuat" error={query.error} onRetry={query.reload} />;

  const loadRow = query.data.loads.find((l) => l.breakSlotId === slotId);
  const load = slotLoad(loadRow?.active ?? 0, loadRow?.max ?? 0);
  const state = slotState(slot, NOW_MINUTES);
  const portions = new Map<string, number>();
  for (const o of orders) if (boardColumn(o.status)) for (const i of o.items) portions.set(i.name, (portions.get(i.name) ?? 0) + i.qty);

  const COMPACT_PAGE = 2;
  const pageOf = (key: BoardColumn) => {
    const all = byColumn[key];
    if (!compact) return { rows: all, page: 0, pages: 1 };
    const pages = Math.max(1, Math.ceil(all.length / COMPACT_PAGE));
    const page = Math.min(colPage[key] ?? 0, pages - 1);
    return { rows: all.slice(page * COMPACT_PAGE, page * COMPACT_PAGE + COMPACT_PAGE), page, pages };
  };

  return (
    <div className={cx("flex flex-col", compact ? "gap-3" : "gap-6 max-md:gap-4")}>
      <div className={cx("grid gap-4", compact ? "grid-cols-1" : "grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-[1180px]:grid-cols-1 max-md:order-3")}>
        <div className={cx("panel", compact ? "p-3" : "p-5 max-md:p-4")}>
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Slot istirahat">
            {catalog.slots.map((s, i) => {
              const row = query.data.loads.find((l) => l.breakSlotId === s.id);
              const active = s.id === slotId;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSlotId(s.id)}
                  className={cx(
                    "flex h-9 items-center gap-2 rounded-sm border-2 px-3 text-[13.5px] font-bold",
                    active ? "border-ink bg-sun shadow-hard-sm" : "border-ink/25 bg-sheet text-muted hover:border-ink",
                  )}
                >
                  {s.name}
                  <span className="tabular font-mono text-[11.5px] font-medium">
                    {row?.active ?? 0}/{row?.max ?? 0}
                  </span>
                  {!compact ? <Kbd className="ml-0.5">{i + 1}</Kbd> : null}
                </button>
              );
            })}
          </div>
          <div className={cx("flex items-end justify-between gap-4", compact ? "mt-3" : "mt-5")}>
            <div>
              <p className={cx("font-display font-extrabold leading-none tabular", compact ? "text-[26px]" : "text-[38px]")}>
                {load.active}
                <span className="text-muted"> / {load.max}</span>
              </p>
              <p className="mt-1.5 text-[13.5px] text-muted">
                pesanan aktif untuk {formatTime(slot.startsAt)}–{formatTime(slot.endsAt)}
              </p>
            </div>
            <div className="text-right">
              <p className={cx("font-bold", load.level === "full" ? "text-brick" : load.level === "busy" ? "text-chili-deep" : "text-leaf-deep")}>
                {load.label}
              </p>
              <p className="text-[13px] text-muted">
                {state.headline}
                {state.phase === "open" || state.phase === "closing_soon" ? `, ${state.detail}` : ""}
              </p>
            </div>
          </div>
          <div className="mt-3 flex h-3 gap-[3px]" aria-hidden>
            {Array.from({ length: load.max }, (_, i) => (
              <span
                key={i}
                className={cx(
                  "flex-1 rounded-[2px] border border-ink/70",
                  i < load.active ? (load.level === "full" ? "bg-brick" : load.level === "busy" ? "bg-chili" : "bg-leaf") : "bg-sheet",
                )}
              />
            ))}
          </div>
        </div>
        {!compact ? (
          <div className="panel p-5 max-md:p-4">
            <p className="font-display text-[17px] font-extrabold">Rekap porsi untuk {slot.name}</p>
            {portions.size === 0 ? (
              <p className="mt-3 text-muted">Belum ada porsi yang harus disiapkan untuk slot ini.</p>
            ) : (
              <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5">
                {[...portions]
                  .sort((a, b) => b[1] - a[1])
                  .map(([name, qty]) => (
                    <li key={name} className="flex items-baseline justify-between gap-3 border-b border-dashed border-ink/15 pb-1 max-[420px]:col-span-2">
                      <span className="truncate">{name}</span>
                      <span className="tabular font-display text-[18px] font-extrabold">{qty}</span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      {error ? (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-md border-2 border-brick bg-brick-soft px-4 py-3 text-[14px]">
          <span>
            <strong className="text-brick">Belum bisa diproses.</strong> {error}
          </span>
          <button type="button" onClick={() => setError(null)} aria-label="Tutup pesan" className="text-brick">
            <X size={18} />
          </button>
        </div>
      ) : null}

      {!compact ? (
        <div role="tablist" aria-label="Kolom papan" className="sticky top-14 z-20 order-1 grid grid-cols-3 gap-1.5 rounded-md bg-tile-deep p-1.5 md:hidden">
          {COLUMNS.map((col) => (
            <button
              key={col.key}
              type="button"
              role="tab"
              aria-selected={phoneCol === col.key}
              onClick={() => setPhoneCol(col.key)}
              className={cx(
                "flex h-11 items-center justify-center gap-2 rounded-sm text-[14px] font-bold",
                phoneCol === col.key ? cx("border-2 border-ink shadow-hard-sm", col.head) : "text-ink-soft",
              )}
            >
              {col.title}
              <span className="tabular font-mono text-[12px] font-medium">{byColumn[col.key].length}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div className={cx("grid grid-cols-3", compact ? "gap-2.5" : "gap-5 max-md:order-2 max-md:block")}>
        {COLUMNS.map((col) => (
          <section key={col.key} aria-label={col.title} className={cx("min-w-0", !compact && phoneCol !== col.key && "max-md:hidden")}>
            <header className={cx("flex items-center justify-between rounded-sm border-2 border-ink px-3", col.head, compact ? "h-9" : "h-11 max-md:hidden")}>
              <h2 className={cx("font-display font-extrabold", compact ? "text-[15px]" : "text-[18px]")}>{col.title}</h2>
              <span className="tabular font-mono text-[13px] font-medium">{byColumn[col.key].length}</span>
            </header>
            {!compact ? <p className="mb-3 mt-1.5 px-1 text-[12.5px] text-muted">{col.hint}</p> : <div className="h-2" />}
            <div className={cx(compact ? "space-y-2" : "space-y-3")}>
              <AnimatePresence initial={false}>
                {pageOf(col.key).rows.map((o) => (
                  <motion.div
                    key={o.id}
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.18 }}
                  >
                    <OrderCard
                      order={o}
                      compact={compact}
                      fresh={fresh.has(o.id)}
                      selected={selected === o.id}
                      busy={busy === o.id}
                      pointName={catalog.points.find((p) => p.id === o.deliveryPointId)?.name ?? null}
                      onSelect={() => setSelected(o.id)}
                      onRun={(a) => (a === "reject" ? setRejecting(o) : void run(o, a))}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
              {byColumn[col.key].length === 0 ? (
                <p className={cx("rounded-sm border-2 border-dashed border-ink/20 text-center text-muted", compact ? "px-2 py-4 text-[12px]" : "px-3 py-8 text-[13.5px]")}>
                  {col.key === "new" ? "Belum ada pesanan baru." : col.key === "preparing" ? "Dapur sedang lowong." : "Belum ada yang siap."}
                </p>
              ) : null}
              {compact && pageOf(col.key).pages > 1 ? (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    aria-label={`${col.title}: halaman sebelumnya`}
                    disabled={pageOf(col.key).page === 0}
                    onClick={() => setColPage((p) => ({ ...p, [col.key]: pageOf(col.key).page - 1 }))}
                    className="flex size-8 items-center justify-center rounded-sm border-2 border-ink bg-sheet disabled:border-ink/20 disabled:text-ink/30"
                  >
                    <ChevronLeft size={16} aria-hidden />
                  </button>
                  <span className="tabular text-[12px] font-semibold text-muted">
                    {pageOf(col.key).page + 1}/{pageOf(col.key).pages}
                  </span>
                  <button
                    type="button"
                    aria-label={`${col.title}: halaman berikutnya`}
                    disabled={pageOf(col.key).page >= pageOf(col.key).pages - 1}
                    onClick={() => setColPage((p) => ({ ...p, [col.key]: pageOf(col.key).page + 1 }))}
                    className="flex size-8 items-center justify-center rounded-sm border-2 border-ink bg-sheet disabled:border-ink/20 disabled:text-ink/30"
                  >
                    <ChevronRight size={16} aria-hidden />
                  </button>
                </div>
              ) : null}
            </div>
          </section>
        ))}
      </div>

      {!compact && done.length > 0 ? (
        <details className="panel p-0 max-md:order-4">
          <summary className="flex min-h-12 cursor-pointer items-center justify-between px-5 py-3.5 font-semibold max-md:px-4">
            <span>Sudah keluar dari papan untuk {slot.name}</span>
            <span className="tabular font-mono text-[13px] text-muted">{done.length}</span>
          </summary>
          <ul className="border-t border-ink/15">
            {done.map((o) => (
              <li key={o.id} className="flex items-center gap-4 border-b border-ink/10 px-5 py-2.5 text-[14px] last:border-0 max-md:gap-3 max-md:px-4">
                <span className="w-14 shrink-0 font-mono font-medium">{o.pickupCode}</span>
                <span className="min-w-0 flex-1 truncate">
                  {o.buyerName}: {o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
                </span>
                <StatusTag status={o.status} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {rejecting ? (
        <RejectDialog
          order={rejecting}
          onClose={() => setRejecting(null)}
          onConfirm={(reason) => {
            const o = rejecting;
            setRejecting(null);
            void run(o, "reject", reason);
          }}
        />
      ) : null}
    </div>
  );
}

function OrderCard({
  order: o,
  compact,
  fresh,
  selected,
  busy,
  pointName,
  onSelect,
  onRun,
}: {
  order: OrderView;
  compact: boolean;
  fresh: boolean;
  selected: boolean;
  busy: boolean;
  pointName: string | null;
  onSelect: () => void;
  onRun: (a: OrderAction) => void;
}) {
  const action = primaryAction(o);
  const canReject = o.status === "paid";
  return (
    <article
      onClick={onSelect}
      className={cx(
        "slip relative",
        compact ? "p-2.5" : "p-4 pt-5",
        fresh && "arrive",
        selected && !compact && "outline-3 outline-offset-2 outline-sky",
      )}
    >
      {!compact ? <span aria-hidden className="absolute inset-x-3 top-[7px] border-t-2 border-dotted border-ink/25" /> : null}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={cx("signage leading-none tracking-[0.06em]", compact ? "text-[19px]" : "text-[30px]")}>{o.pickupCode}</p>
          <p className={cx("mt-1.5 truncate font-semibold", compact ? "text-[12.5px]" : "text-[14.5px]")}>
            {o.buyerName} <span className="font-normal text-muted">{o.buyerClass}</span>
          </p>
        </div>
        <span className={cx("tabular shrink-0 font-mono text-muted", compact ? "text-[11px]" : "text-[12px]")}>{wibTime(o.createdAt)}</span>
      </div>
      <ul className={cx("mt-2 space-y-0.5", compact ? "text-[12.5px]" : "text-[14.5px]")}>
        {o.items.map((i) => (
          <li key={i.name} className="flex gap-2">
            <span className="tabular w-6 shrink-0 font-bold">{i.qty}×</span>
            <span className="min-w-0 truncate">{i.name}</span>
          </li>
        ))}
      </ul>
      <p className={cx("mt-2 flex items-center gap-1.5 text-muted", compact ? "text-[11.5px]" : "text-[13px]")}>
        {o.fulfillment === "pickup" ? <Footprints size={14} aria-hidden /> : <MapPin size={14} aria-hidden />}
        <span className="truncate">{o.fulfillment === "pickup" ? FULFILLMENT_LABEL.pickup : `Antar ke ${pointName ?? "titik antar"}`}</span>
      </p>
      {o.status === "awaiting_driver" ? (
        <p className={cx("mt-2.5 flex items-center gap-1.5 rounded-sm bg-sky-soft px-2 py-1.5 font-semibold text-sky-deep", compact ? "text-[11.5px]" : "text-[13px]")}>
          {o.driverName ? <Bike size={15} aria-hidden /> : <Timer size={15} aria-hidden />}
          {o.driverName ? `${o.driverName.split(" ")[0]} menuju booth` : "Menunggu driver mengambil"}
        </p>
      ) : null}
      {action || canReject ? (
        <div className={cx("flex gap-2", compact ? "mt-2" : "mt-3.5")}>
          {canReject ? (
            <Button
              size={compact ? "sm" : "md"}
              variant="danger"
              disabled={busy}
              onClick={(e) => {
                e.stopPropagation();
                onRun("reject");
              }}
              className={compact ? "px-2" : ""}
            >
              Tolak
            </Button>
          ) : null}
          {action ? (
            <Button
              size={compact ? "sm" : "lg"}
              variant={action === "hand_to_buyer" ? "go" : "primary"}
              disabled={busy}
              className={cx("min-w-0 flex-1", compact && "px-2")}
              onClick={(e) => {
                e.stopPropagation();
                onRun(action);
              }}
            >
              {action === "hand_to_buyer" ? <CircleCheck size={17} aria-hidden /> : null}
              {action === "hand_to_buyer" ? (compact ? "Serahkan" : `Serahkan ${o.pickupCode}`) : ORDER_RULES[action].label}
            </Button>
          ) : null}
        </div>
      ) : null}
      {!compact ? <p className="sr-only">{formatCoins(o.subtotalCoins)}</p> : null}
    </article>
  );
}

function RejectDialog({ order, onClose, onConfirm }: { order: OrderView; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState(REJECT_REASONS[0]!);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[min(460px,calc(100vw-32px))] rounded-md border-2 border-ink bg-sheet p-0 shadow-hard-lg backdrop:bg-ink/40"
      aria-labelledby="reject-title"
    >
      <form
        method="dialog"
        className="p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (reason.trim()) onConfirm(reason.trim());
        }}
      >
        <p className="text-[13.5px] font-semibold text-brick">Tolak pesanan {order.pickupCode}</p>
        <h2 id="reject-title" className="mt-2 text-[24px] font-extrabold leading-8">
          {formatCoins(order.subtotalCoins + order.deliveryFeeCoins)} kembali ke {order.buyerName.split(" ")[0]}
        </h2>
        <p className="mt-1.5 text-muted">Koin yang ditahan langsung dikembalikan utuh. Alasanmu tampil di ponsel pembeli.</p>
        <fieldset className="mt-5 space-y-2">
          <legend className="mb-2 text-[13.5px] font-semibold">Alasan</legend>
          {REJECT_REASONS.map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-2.5 rounded-sm border-2 border-ink/20 px-3 py-2 has-checked:border-ink has-checked:bg-sun-soft">
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-chili" />
              {r}
            </label>
          ))}
          <input
            aria-label="Alasan lain"
            placeholder="Alasan lain…"
            value={REJECT_REASONS.includes(reason) ? "" : reason}
            onChange={(e) => setReason(e.target.value)}
            className="h-10 w-full rounded-sm border-2 border-ink/30 bg-sheet px-3 outline-none focus:border-ink"
          />
        </fieldset>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button onClick={onClose}>Batal</Button>
          <Button type="submit" variant="danger" className="!bg-brick !text-white">
            Tolak dan kembalikan koin
          </Button>
        </div>
      </form>
    </dialog>
  );
}

function BoardSkeleton({ compact }: { compact: boolean }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat papan pesanan">
      <Skeleton className={cx("w-full rounded-md", compact ? "h-28" : "h-40")} />
      <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1">
        {[3, 2, 1].map((n, c) => (
          <div key={c} className={cx("space-y-3", c > 0 && "max-md:hidden")}>
            <Skeleton className="h-10 w-full" />
            {Array.from({ length: n }, (_, i) => (
              <Skeleton key={i} className={cx("w-full rounded-md", compact ? "h-24" : "h-40")} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

