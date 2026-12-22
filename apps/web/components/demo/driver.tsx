"use client";

import { type OrderView, type Session, applyOrderAction, claimDelivery, loadMyLedger, loadOrders, setDriverOnline } from "@jajanin/db";
import { formatCoins } from "@jajanin/domain";
import { sql } from "drizzle-orm";
import { Bike, KeyRound, MapPin, PackageCheck } from "lucide-react";
import { useState } from "react";
import { BoothMark, Button, cx } from "@/components/ui";
import { useDemoBus } from "@/lib/bus";
import { DEMO_DAY, demoAt, wibDate } from "@/lib/clock";
import { useData, useMutation, useQuery } from "@/lib/data";

/** Raka's phone in driver mode: claim a run, pick it up, walk it over, close it with the buyer's code. */
export function DriverPane({ session }: { session: Session }) {
  const { catalog } = useData();
  const mutate = useMutation();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const query = useQuery(session, async (tx, s) => {
    const [open, mine, ledger, online] = await Promise.all([
      loadOrders(tx, { serviceDate: DEMO_DAY, awaitingDriverOnly: true }),
      loadOrders(tx, { serviceDate: DEMO_DAY, driverId: s.userId }),
      loadMyLedger(tx, "user", s.userId, 50),
      tx.execute<{ is_online: boolean }>(
        // Own profile only, by RLS.
        sql`SELECT is_online FROM driver_profiles WHERE user_id = ${s.userId}`,
      ),
    ]);
    return { open, mine, ledger, online: online.rows[0]?.is_online ?? false };
  });
  const post = useDemoBus(() => query.reload());

  const active = (query.data?.mine ?? []).filter((o) => ["awaiting_driver", "picked_up", "arrived"].includes(o.status));
  const doneToday = (query.data?.mine ?? []).filter((o) => o.status === "completed");
  const earned = (query.data?.ledger ?? []).filter((l) => l.kind === "order_settle" && wibDate(l.at) === DEMO_DAY).reduce((a, l) => a + l.amountCoins, 0);
  // Newest order first: in the demo that is the one just released.
  const available = (query.data?.open ?? []).filter((o) => !o.driverId).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const point = (o: OrderView) => catalog.points.find((p) => p.id === o.deliveryPointId)?.name ?? "titik antar";
  const boothOf = (o: OrderView) => catalog.booths.find((b) => b.id === o.boothId)!;

  async function act(fn: () => Promise<unknown>, orderId: string, status: string) {
    setError(null);
    try {
      await fn();
      post({ type: "order.changed", orderId, status, by: "driver" });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <header className="border-b-2 border-ink bg-sheet px-4 pb-3 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[12px] text-muted">Mode driver · Raka</p>
            <p className="font-display text-[17px] font-extrabold leading-5">Tugas antar</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={query.data?.online ?? false}
            onClick={() => void mutate(session, (tx, s) => setDriverOnline(tx, s, !query.data?.online, demoAt()))}
            className={cx("flex h-8 items-center gap-2 rounded-sm border-2 border-ink px-2 text-[12px] font-bold", query.data?.online ? "bg-leaf text-white" : "bg-sheet")}
          >
            <Bike size={14} aria-hidden />
            {query.data?.online ? "Siap antar" : "Istirahat"}
          </button>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11.5px]">
          <p className="rounded-sm border-2 border-ink/20 px-2 py-1">
            <span className="text-muted">Ongkir hari ini</span>
            <strong className="tabular block text-[15px]">{formatCoins(earned)}</strong>
          </p>
          <p className="rounded-sm border-2 border-ink/20 px-2 py-1">
            <span className="text-muted">Selesai diantar</span>
            <strong className="tabular block text-[15px]">{doneToday.length}</strong>
          </p>
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {error ? (
          <p role="alert" className="rounded-sm bg-brick-soft px-2 py-1.5 text-[11.5px] leading-4 text-brick">
            {error}
          </p>
        ) : null}

        {active.map((o) => (
          <article key={o.id} className="rounded-md border-2 border-ink bg-sun-soft p-3 shadow-hard-sm">
            <p className="label-mono !text-chili-deep">Sedang kamu antar</p>
            <p className="mt-1 text-[13px] font-bold">
              {boothOf(o).name} → {point(o)}
            </p>
            <p className="text-[12px] text-muted">
              Untuk {o.buyerName} · {o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
            </p>
            {o.status === "awaiting_driver" ? (
              <Button size="sm" variant="primary" className="mt-2.5 w-full" onClick={() => void act(() => mutate(session, (tx, s) => applyOrderAction(tx, s, o.id, "driver_pickup", { at: demoAt() })), o.id, "picked_up")}>
                <PackageCheck size={15} aria-hidden /> Sudah diambil dari booth
              </Button>
            ) : o.status === "picked_up" ? (
              <Button size="sm" variant="primary" className="mt-2.5 w-full" onClick={() => void act(() => mutate(session, (tx, s) => applyOrderAction(tx, s, o.id, "driver_arrive", { at: demoAt() })), o.id, "arrived")}>
                <MapPin size={15} aria-hidden /> Sudah tiba di {point(o)}
              </Button>
            ) : (
              <form
                className="mt-2.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void act(
                    () => mutate(session, (tx, s) => applyOrderAction(tx, s, o.id, "driver_handover", { at: demoAt(), code })).then(() => setCode("")),
                    o.id,
                    "completed",
                  );
                }}
              >
                <label className="text-[11.5px] font-semibold" htmlFor={`code-${o.id}`}>
                  Minta {o.buyerName.split(" ")[0]} membacakan kode serah
                </label>
                <div className="mt-1 flex gap-1.5">
                  <input
                    id={`code-${o.id}`}
                    inputMode="numeric"
                    maxLength={4}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="0000"
                    className="tabular h-8 w-20 rounded-sm border-2 border-ink bg-sheet px-2 text-center font-mono text-[15px] tracking-[0.25em] outline-none"
                  />
                  <Button type="submit" size="sm" variant="go" className="flex-1" disabled={code.length !== 4}>
                    <KeyRound size={14} aria-hidden /> Serahkan
                  </Button>
                </div>
              </form>
            )}
          </article>
        ))}

        <p className="label-mono px-1">Tugas tersedia · {available.length}</p>
        {available.length === 0 ? (
          <p className="rounded-sm border-2 border-dashed border-ink/20 px-3 py-5 text-center text-[12px] text-muted">
            Belum ada pesanan antar yang siap. Tugas muncul begitu booth menandai siap.
          </p>
        ) : (
          available.map((o) => (
            <article key={o.id} className="rounded-md border-2 border-ink bg-sheet p-3">
              <div className="flex items-center gap-2.5">
                <BoothMark icon={boothOf(o).icon} kind={boothOf(o).kind} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold">{boothOf(o).name}</p>
                  <p className="truncate text-[11.5px] text-muted">
                    {boothOf(o).location} → {point(o)}
                  </p>
                </div>
                <span className="tabular text-[13px] font-bold text-leaf-deep">+{formatCoins(o.deliveryFeeCoins)}</span>
              </div>
              <Button
                size="sm"
                className="mt-2.5 w-full"
                disabled={!query.data?.online}
                onClick={() => void act(() => mutate(session, (tx, s) => claimDelivery(tx, s, o.id, demoAt())), o.id, "awaiting_driver")}
              >
                {query.data?.online ? "Ambil tugas" : "Nyalakan Siap antar dulu"}
              </Button>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
