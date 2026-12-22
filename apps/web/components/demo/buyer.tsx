"use client";

import { CheckoutError, type OrderView, type Session, applyOrderAction, loadOrders, loadSlotLoads, myBalance, placeCheckout } from "@jajanin/db";
import {
  ORDER_STATUS_LABEL,
  REFUNDED,
  TERMINAL,
  canOrderFor,
  deliveryFee,
  describeProblem,
  formatCoins,
  slotLoad,
  slotState,
  timelineFor,
} from "@jajanin/domain";
import { Footprints, MapPin, Minus, Plus, ShoppingBag, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, MenuArt, StatusTag, cx } from "@/components/ui";
import { type DemoMessage, useDemoBus } from "@/lib/bus";
import { DEMO_DAY, NOW_MINUTES, demoAt, wibTime } from "@/lib/clock";
import { useData, useMutation, useQuery } from "@/lib/data";

const START_BOOTH = "nasi-ayam-geprek";
const NADIA_POINT = "Kelas XI IPA 2";

/** Nadia's phone: pick from one booth or several, choose the break, pay with coins, watch it move. */
export function BuyerPane({ session, onPlaced }: { session: Session; onPlaced: (orderIds: string[], boothIds: string[]) => void }) {
  const { catalog } = useData();
  const mutate = useMutation();
  const [tab, setTab] = useState<"order" | "mine">("order");
  const [boothId, setBoothId] = useState(catalog.booths.find((b) => b.slug === START_BOOTH)!.id);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [delivery, setDelivery] = useState(true);
  const open = catalog.slots.filter((s) => canOrderFor(s, NOW_MINUTES));
  const [slotId, setSlotId] = useState(open[0]?.id ?? catalog.slots[0]!.id);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pointId = catalog.points.find((p) => p.name === NADIA_POINT)?.id ?? catalog.points[0]!.id;

  const query = useQuery(session, async (tx, s) => {
    const [balance, loads, orders] = await Promise.all([myBalance(tx, s), loadSlotLoads(tx, DEMO_DAY), loadOrders(tx, { serviceDate: DEMO_DAY, buyerId: s.userId })]);
    return { balance, loads, orders };
  });
  const post = useDemoBus((m: DemoMessage) => {
    if (m.type !== "order.placed") query.reload();
  });

  const lines = Object.entries(cart).filter(([, q]) => q > 0);
  const menuById = useMemo(() => new Map(catalog.menu.map((m) => [m.id, m])), [catalog.menu]);
  const byBooth = new Map<string, number>();
  for (const [id, q] of lines) {
    const m = menuById.get(id)!;
    byBooth.set(m.boothId, (byBooth.get(m.boothId) ?? 0) + m.priceCoins * q);
  }
  const subtotal = [...byBooth.values()].reduce((a, b) => a + b, 0);
  const fees = delivery ? [...byBooth.values()].reduce((a, sub) => a + deliveryFee(sub), 0) : 0;
  const total = subtotal + fees;
  const booth = catalog.booths.find((b) => b.id === boothId)!;
  const loadOf = (bId: string, sId: string) => {
    const row = query.data?.loads.find((l) => l.boothId === bId && l.breakSlotId === sId);
    return slotLoad(row?.active ?? 0, row?.max ?? 0);
  };
  const active = (query.data?.orders ?? []).filter((o) => !TERMINAL.has(o.status)).length;

  async function pay() {
    setBusy(true);
    setProblem(null);
    try {
      const result = await mutate(session, (tx, s) =>
        placeCheckout(tx, s, {
          lines: lines.map(([menuItemId, qty]) => ({ menuItemId, qty })),
          breakSlotId: slotId,
          fulfillment: delivery ? "delivery" : "pickup",
          deliveryPointId: delivery ? pointId : null,
          serviceDate: DEMO_DAY,
          nowMinutes: NOW_MINUTES,
          at: demoAt(),
        }),
      );
      const ids = result.orders.map((o) => o.id);
      post({ type: "order.placed", orderIds: ids, boothIds: result.orders.map((o) => o.boothId), checkoutId: result.checkoutId });
      onPlaced(ids, result.orders.map((o) => o.boothId));
      setCart({});
      setTab("mine");
    } catch (e) {
      if (e instanceof CheckoutError) setProblem(e.problems.map((p) => describeProblem(p, (id) => catalog.booths.find((b) => b.id === id)?.name ?? "Booth")).join(" "));
      else setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <header className="border-b-2 border-ink bg-sheet px-4 pb-3 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[12px] text-muted">Hai, Nadia</p>
            <p className="font-display text-[17px] font-extrabold leading-5">Mau jajan apa?</p>
          </div>
          <p className="flex items-center gap-1.5 rounded-sm border-2 border-ink bg-sun px-2 py-1 text-[13px] font-bold">
            <Wallet size={14} aria-hidden />
            <span className="tabular">{query.data ? formatCoins(query.data.balance) : "…"}</span>
          </p>
        </div>
        <div className="mt-2.5 grid grid-cols-2 rounded-sm border-2 border-ink text-[13px] font-bold" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "order"} onClick={() => setTab("order")} className={cx("h-8", tab === "order" ? "bg-ink text-sheet" : "")}>
            Pesan
          </button>
          <button type="button" role="tab" aria-selected={tab === "mine"} onClick={() => setTab("mine")} className={cx("h-8 border-l-2 border-ink", tab === "mine" ? "bg-ink text-sheet" : "")}>
            Pesananku{active ? ` · ${active}` : ""}
          </button>
        </div>
      </header>

      {tab === "order" ? (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="flex gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
              {catalog.booths.map((b) => {
                const full = loadOf(b.id, slotId).level === "full";
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBoothId(b.id)}
                    aria-pressed={b.id === boothId}
                    className={cx("flex w-[64px] shrink-0 flex-col items-center gap-1 text-center", full && "opacity-55")}
                  >
                    <MenuArt photoUrl={b.photoUrl} icon={b.icon} kind={b.kind} size={46} className={b.id === boothId ? "shadow-hard-sm outline-3 outline-sun" : ""} />
                    <span className="line-clamp-2 text-[10.5px] leading-3 font-semibold">{b.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="px-4">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-[16px] font-extrabold">{booth.name}</h3>
                <span className={cx("text-[11.5px] font-semibold", loadOf(boothId, slotId).level === "full" ? "text-brick" : loadOf(boothId, slotId).level === "busy" ? "text-chili-deep" : "text-leaf-deep")}>
                  {loadOf(boothId, slotId).label}
                </span>
              </div>
              <p className="text-[11.5px] text-muted">{booth.tagline}</p>
              <ul className="mt-2 divide-y divide-ink/10 pb-3">
                {catalog.menu
                  .filter((m) => m.boothId === boothId)
                  .map((m) => {
                    const q = cart[m.id] ?? 0;
                    return (
                      <li key={m.id} className={cx("flex items-center gap-2.5 py-2", !m.isAvailable && "opacity-50")}>
                        <MenuArt photoUrl={m.photoUrl} icon={booth.icon} kind={booth.kind} size={44} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold">{m.name}</p>
                          <p className="tabular text-[12px] text-muted">{m.isAvailable ? formatCoins(m.priceCoins) : "Habis hari ini"}</p>
                        </div>
                        {m.isAvailable ? (
                          q === 0 ? (
                            <button
                              type="button"
                              aria-label={`Tambah ${m.name}`}
                              onClick={() => setCart({ ...cart, [m.id]: 1 })}
                              className="btn size-8 bg-sun shadow-hard-sm"
                            >
                              <Plus size={15} />
                            </button>
                          ) : (
                            <span className="flex items-center gap-1.5">
                              <button type="button" aria-label={`Kurangi ${m.name}`} onClick={() => setCart({ ...cart, [m.id]: q - 1 })} className="btn size-7 bg-sheet">
                                <Minus size={13} />
                              </button>
                              <span className="tabular w-4 text-center text-[13px] font-bold">{q}</span>
                              <button type="button" aria-label={`Tambah ${m.name}`} onClick={() => setCart({ ...cart, [m.id]: q + 1 })} className="btn size-7 bg-sun">
                                <Plus size={13} />
                              </button>
                            </span>
                          )
                        ) : null}
                      </li>
                    );
                  })}
              </ul>
            </div>
          </div>
          <footer className="border-t-2 border-ink bg-sheet px-4 pb-4 pt-3">
            <div className="grid grid-cols-2 gap-1.5">
              {catalog.slots.map((s) => {
                const st = slotState(s, NOW_MINUTES);
                const can = canOrderFor(s, NOW_MINUTES);
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!can}
                    onClick={() => setSlotId(s.id)}
                    className={cx("rounded-sm border-2 px-2 py-1 text-left", s.id === slotId ? "border-ink bg-sun-soft" : "border-ink/20")}
                  >
                    <span className="block text-[12px] font-bold">{s.name}</span>
                    <span className="block text-[10.5px] leading-3 text-muted">{can ? `${st.headline} · ${st.detail}` : st.headline}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-[12px] font-semibold">
              <button type="button" onClick={() => setDelivery(false)} className={cx("flex h-8 items-center justify-center gap-1.5 rounded-sm border-2", !delivery ? "border-ink bg-sun-soft" : "border-ink/20")}>
                <Footprints size={14} aria-hidden /> Ambil sendiri
              </button>
              <button type="button" onClick={() => setDelivery(true)} className={cx("flex h-8 items-center justify-center gap-1.5 rounded-sm border-2", delivery ? "border-ink bg-sun-soft" : "border-ink/20")}>
                <MapPin size={14} aria-hidden /> Antar ke kelas
              </button>
            </div>
            {problem ? (
              <p role="alert" className="mt-2 rounded-sm bg-brick-soft px-2 py-1.5 text-[11.5px] leading-4 text-brick">
                {problem}
              </p>
            ) : null}
            <Button variant="primary" className="mt-2 w-full" disabled={busy || lines.length === 0} onClick={() => void pay()}>
              <ShoppingBag size={16} aria-hidden />
              {lines.length === 0 ? "Pilih menu dulu" : `Bayar ${formatCoins(total)}`}
            </Button>
            {lines.length > 0 ? (
              <p className="mt-1 text-center text-[11px] text-muted">
                {byBooth.size} booth · {delivery ? `ongkir ${formatCoins(fees)} ke ${NADIA_POINT}` : "tanpa ongkir"}
              </p>
            ) : null}
          </footer>
        </>
      ) : (
        <MyOrders session={session} orders={query.data?.orders ?? []} onChanged={(id, status) => post({ type: "order.changed", orderId: id, status, by: "buyer" })} />
      )}
    </div>
  );
}

function MyOrders({ session, orders, onChanged }: { session: Session; orders: OrderView[]; onChanged: (id: string, status: string) => void }) {
  const { catalog } = useData();
  const mutate = useMutation();
  const sorted = [...orders].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  if (sorted.length === 0) return <p className="p-6 text-center text-[13px] text-muted">Belum ada pesanan hari ini.</p>;
  return (
    <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
      {sorted.map((o) => {
        const booth = catalog.booths.find((b) => b.id === o.boothId)!;
        const steps = timelineFor(o.fulfillment);
        const at = steps.indexOf(o.status === "ready" ? "ready" : o.status);
        const showCode = o.handoverCode && ["awaiting_driver", "picked_up", "arrived"].includes(o.status) && o.driverName;
        return (
          <li key={o.id} className="rounded-md border-2 border-ink bg-sheet p-3 shadow-hard-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold">{booth.name}</p>
                <p className="text-[11.5px] text-muted">
                  {catalog.slots.find((s) => s.id === o.breakSlotId)?.name} · {wibTime(o.createdAt)}
                </p>
              </div>
              <StatusTag status={o.status} />
            </div>
            <p className="mt-1.5 truncate text-[12px]">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
            {!REFUNDED.has(o.status) ? (
              <div className="mt-2 flex gap-[3px]" aria-label={`Langkah ${Math.max(0, at) + 1} dari ${steps.length}`}>
                {steps.map((s, i) => (
                  <span key={s} title={ORDER_STATUS_LABEL[s]} className={cx("h-1.5 flex-1 rounded-[1px]", i <= at ? "bg-chili" : "bg-paper-deep")} />
                ))}
              </div>
            ) : null}
            <div className="mt-2 flex items-center justify-between gap-2 text-[12px]">
              {o.fulfillment === "pickup" ? (
                <span>
                  Kode ambil <strong className="font-mono text-[15px] tracking-wider">{o.pickupCode}</strong>
                </span>
              ) : showCode ? (
                <span>
                  Kode serah untuk {o.driverName!.split(" ")[0]} <strong className="font-mono text-[15px] tracking-[0.2em]">{o.handoverCode}</strong>
                </span>
              ) : (
                <span className="text-muted">{o.status === "awaiting_driver" ? "Mencari driver…" : `Antar ke kelas · ${formatCoins(o.deliveryFeeCoins)} ongkir`}</span>
              )}
              {o.status === "paid" ? (
                <button
                  type="button"
                  className="font-semibold text-brick underline-offset-2 hover:underline"
                  onClick={async () => {
                    const status = await mutate(session, (tx, s) => applyOrderAction(tx, s, o.id, "cancel", { at: demoAt(), reason: "Dibatalkan pembeli" }));
                    onChanged(o.id, status);
                  }}
                >
                  Batalkan
                </button>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
