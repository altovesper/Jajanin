"use client";

import { loadOrders, loadSales, loadSlotLoads } from "@jajanin/db";
import { REFUNDED, formatCoins, formatNumber, formatPercent, slotLoad } from "@jajanin/domain";
import { PageHead } from "@/components/shell";
import { BoothMark, ErrorState, Skeleton, cx } from "@/components/ui";
import { DEMO_DAY } from "@/lib/clock";
import { useData, usePersonaSession, useQuery } from "@/lib/data";

export default function ReportPage() {
  const admin = usePersonaSession("Pak Dimas Prasetyo", "admin");
  const { catalog } = useData();
  const query = useQuery(admin, async (tx) => {
    const [sales, loads, today] = await Promise.all([loadSales(tx), loadSlotLoads(tx, DEMO_DAY), loadOrders(tx, { serviceDate: DEMO_DAY })]);
    return { sales, loads, today };
  });

  return (
    <>
      <PageHead eyebrow="Admin sekolah · Pak Dimas Prasetyo" title="Laporan kantin" note="Penjualan per booth dan beban tiap slot istirahat hari ini." />
      <div className="px-10 pb-16 max-[1100px]:px-6">
        {query.status === "loading" ? (
          <Skeleton className="h-[560px] rounded-md" />
        ) : query.status === "error" ? (
          <ErrorState title="Laporan tidak bisa dimuat" error={query.error} onRetry={query.reload} />
        ) : (
          (() => {
            const { sales, loads, today } = query.data;
            const live = today.filter((o) => !REFUNDED.has(o.status));
            const delivery = live.filter((o) => o.fulfillment === "delivery").length;
            const rows = catalog.booths
              .map((b) => {
                const week = sales.filter((r) => r.boothId === b.id && r.serviceDate !== DEMO_DAY);
                return {
                  booth: b,
                  weekCoins: week.reduce((a, r) => a + r.grossCoins, 0),
                  weekOrders: week.reduce((a, r) => a + r.orders, 0),
                  slots: catalog.slots.map((s) => loads.find((l) => l.boothId === b.id && l.breakSlotId === s.id)),
                };
              })
              .sort((a, b) => b.weekCoins - a.weekCoins);
            const totalWeek = rows.reduce((a, r) => a + r.weekCoins, 0);
            return (
              <>
                <div className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2">
                  <Stat label="Pesanan hari ini" value={formatNumber(live.length)} />
                  <Stat label="Diantar driver" value={formatPercent(live.length ? delivery / live.length : 0)} note={`${delivery} pesanan`} />
                  <Stat label="Penjualan pekan lalu" value={formatCoins(totalWeek)} />
                  <Stat label="Booth penuh di Istirahat 1" value={formatNumber(rows.filter((r) => r.slots[0] && slotLoad(r.slots[0].active, r.slots[0].max).level === "full").length)} />
                </div>
                <div className="card mt-6 overflow-hidden p-0">
                  <table className="w-full text-left text-[14px]">
                    <thead className="border-b-2 border-ink bg-paper-deep/60">
                      <tr>
                        <th className="label-mono px-5 py-3 font-normal">Booth</th>
                        {catalog.slots.map((s) => (
                          <th key={s.id} className="label-mono w-[190px] px-3 py-3 font-normal">
                            {s.name}
                          </th>
                        ))}
                        <th className="label-mono px-3 py-3 text-right font-normal">Pesanan pekan lalu</th>
                        <th className="label-mono px-5 py-3 text-right font-normal">Koin pekan lalu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.booth.id} className="border-b border-ink/10 last:border-0">
                          <td className="px-5 py-2.5">
                            <span className="flex items-center gap-3">
                              <BoothMark icon={r.booth.icon} kind={r.booth.kind} size={30} className="!border-[1.5px]" />
                              <span className="font-semibold">{r.booth.name}</span>
                            </span>
                          </td>
                          {r.slots.map((l, i) => {
                            const load = slotLoad(l?.active ?? 0, l?.max ?? 0);
                            return (
                              <td key={i} className="px-3 py-2.5">
                                <span className="flex items-center gap-2.5">
                                  <span className="h-2.5 w-20 overflow-hidden rounded-[2px] border border-ink/60 bg-sheet">
                                    <span
                                      className={cx("block h-full", load.level === "full" ? "bg-brick" : load.level === "busy" ? "bg-chili" : "bg-leaf")}
                                      style={{ width: `${load.max ? (load.active / load.max) * 100 : 0}%` }}
                                    />
                                  </span>
                                  <span className="tabular text-[13px] text-muted">
                                    {load.active}/{load.max}
                                  </span>
                                </span>
                              </td>
                            );
                          })}
                          <td className="tabular px-3 py-2.5 text-right">{formatNumber(r.weekOrders)}</td>
                          <td className="tabular px-5 py-2.5 text-right font-semibold">{formatCoins(r.weekCoins)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            );
          })()
        )}
      </div>
    </>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card p-4">
      <p className="label-mono">{label}</p>
      <p className="mt-1.5 font-display text-[28px] font-extrabold tabular">{value}</p>
      {note ? <p className="text-[12.5px] text-muted">{note}</p> : null}
    </div>
  );
}
