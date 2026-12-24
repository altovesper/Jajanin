"use client";

import { loadOrders, loadSales, loadSlotLoads } from "@jajanin/db";
import { REFUNDED, formatCoins, formatNumber, formatPercent, slotLoad } from "@jajanin/domain";
import { Pager, usePaged } from "@/components/pager";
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
      <PageHead title="Laporan kantin" note="Penjualan per booth dan beban tiap slot istirahat hari ini." />
      <div className="px-10 pb-16 pt-7 max-[1100px]:px-6 max-md:px-4 max-md:pt-5">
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
                <div className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-md:gap-3">
                  <Stat label="Pesanan hari ini" value={formatNumber(live.length)} />
                  <Stat label="Diantar driver" value={formatPercent(live.length ? delivery / live.length : 0)} note={`${delivery} pesanan`} />
                  <Stat label="Penjualan pekan lalu" value={formatCoins(totalWeek)} />
                  <Stat label="Booth penuh di Istirahat 1" value={formatNumber(rows.filter((r) => r.slots[0] && slotLoad(r.slots[0].active, r.slots[0].max).level === "full").length)} />
                </div>
                <BoothTable rows={rows} slots={catalog.slots} />
              </>
            );
          })()
        )}
      </div>
    </>
  );
}

type BoothRow = {
  booth: { id: string; name: string; icon: string; kind: "food" | "drink" };
  weekCoins: number;
  weekOrders: number;
  slots: ({ active: number; max: number } | undefined)[];
};

function BoothTable({ rows, slots }: { rows: BoothRow[]; slots: { id: string; name: string }[] }) {
  const paged = usePaged(rows);
  return (
    <div className="panel mt-6 overflow-hidden p-0">
      <ul className="divide-y divide-ink/10 md:hidden">
        {paged.rows.map((r) => (
          <li key={r.booth.id} className="px-4 py-3.5">
            <div className="flex items-center gap-3">
              <BoothMark icon={r.booth.icon} kind={r.booth.kind} size={32} className="!border-[1.5px]" />
              <span className="min-w-0 flex-1 truncate font-semibold">{r.booth.name}</span>
              <span className="tabular shrink-0 font-semibold">{formatCoins(r.weekCoins)}</span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-3 pl-[44px]">
              {r.slots.map((l, i) => {
                const load = slotLoad(l?.active ?? 0, l?.max ?? 0);
                return (
                  <span key={i} className="text-[12.5px] text-muted">
                    {slots[i]?.name}{" "}
                    <span className="tabular font-semibold text-ink">
                      {load.active}/{load.max}
                    </span>
                    <span className="mt-1 block h-2 overflow-hidden rounded-[2px] border border-ink/50 bg-sheet">
                      <span
                        className={cx("block h-full", load.level === "full" ? "bg-brick" : load.level === "busy" ? "bg-chili" : "bg-leaf")}
                        style={{ width: `${load.max ? (load.active / load.max) * 100 : 0}%` }}
                      />
                    </span>
                  </span>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      <table className="w-full text-left text-[14px] max-md:hidden">
        <thead className="border-b border-ink/15 bg-paper/70">
          <tr>
            <th className="label-mono px-5 py-3 font-normal">Booth</th>
            {slots.map((s) => (
              <th key={s.id} className="label-mono w-[190px] px-3 py-3 font-normal">
                {s.name}
              </th>
            ))}
            <th className="label-mono px-3 py-3 text-right font-normal">Pesanan pekan lalu</th>
            <th className="label-mono px-5 py-3 text-right font-normal">Koin pekan lalu</th>
          </tr>
        </thead>
        <tbody>
          {paged.rows.map((r) => (
            <tr key={r.booth.id} className="border-b border-ink/10 last:border-0">
              <td className="h-[52px] px-5">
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
      <Pager paged={paged} label="laporan booth" />
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="panel p-4 max-md:p-3.5">
      <p className="label-mono">{label}</p>
      <p className="mt-1.5 font-display text-[28px] font-extrabold leading-8 tabular max-md:text-[22px] max-md:leading-7">{value}</p>
      {note ? <p className="text-[12.5px] text-muted">{note}</p> : null}
    </div>
  );
}
