"use client";

import { loadMyLedger, loadOrders, loadSales } from "@jajanin/db";
import { REFUNDED, formatCoins, formatCoinsSigned, formatDate, formatNumber, formatRupiah, COIN_VALUE_IDR, LEDGER_KIND_LABEL } from "@jajanin/domain";
import { PageHead } from "@/components/shell";
import { Pager, usePaged } from "@/components/pager";
import { ErrorState, Skeleton, cx } from "@/components/ui";
import { useBooth } from "@/lib/booth";
import { DEMO_DAY, wibTime } from "@/lib/clock";
import { useBoothSession, useQuery } from "@/lib/data";

export default function SalesPage() {
  const { booth } = useBooth();
  const session = useBoothSession(booth.id);
  const query = useQuery(
    session,
    async (tx) => {
      const [sales, today, ledger] = await Promise.all([
        loadSales(tx),
        loadOrders(tx, { serviceDate: DEMO_DAY, boothId: booth.id }),
        loadMyLedger(tx, "booth", booth.id, 12),
      ]);
      return { sales: sales.filter((r) => r.boothId === booth.id), today, ledger };
    },
    [booth.id],
  );

  return (
    <>
      <PageHead eyebrow={`Konsol booth · ${booth.name}`} title="Rekap penjualan" note="Koin masuk ke dompet booth saat pesanan selesai. Pesanan yang ditolak atau batal tidak dihitung." />
      <div className="px-10 pb-16 max-[1100px]:px-6">
        {query.status === "loading" ? (
          <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-5">
            <Skeleton className="h-[340px] rounded-md" />
            <Skeleton className="h-[340px] rounded-md" />
          </div>
        ) : query.status === "error" ? (
          <ErrorState title="Rekap tidak bisa dimuat" error={query.error} onRetry={query.reload} />
        ) : (
          <SalesBody data={query.data} />
        )}
      </div>
    </>
  );
}

function SalesBody({ data }: { data: { sales: { serviceDate: string; orders: number; grossCoins: number }[]; today: import("@jajanin/db").OrderView[]; ledger: import("@jajanin/db").LedgerLine[] } }) {
  const days = data.sales.filter((d) => d.serviceDate !== DEMO_DAY);
  const max = Math.max(1, ...days.map((d) => d.grossCoins));
  const totalCoins = days.reduce((a, d) => a + d.grossCoins, 0);
  const totalOrders = days.reduce((a, d) => a + d.orders, 0);
  const live = data.today.filter((o) => !REFUNDED.has(o.status));
  const settled = data.today.filter((o) => o.status === "completed");
  const pendingCoins = live.filter((o) => o.status !== "completed").reduce((a, o) => a + o.subtotalCoins, 0);
  const refunded = data.today.filter((o) => REFUNDED.has(o.status)).length;
  const ledger = usePaged(data.ledger);

  return (
    <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-5 max-[1180px]:grid-cols-1">
      <section className="card p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-mono">Pekan lalu · {days.length} hari sekolah</p>
            <p className="mt-2 font-display text-[40px] font-extrabold leading-none tabular">{formatCoins(totalCoins)}</p>
            <p className="mt-1.5 text-muted">
              {formatNumber(totalOrders)} pesanan · setara {formatRupiah(totalCoins * COIN_VALUE_IDR)}
            </p>
          </div>
        </div>
        <div className="mt-8 flex h-[200px] items-end gap-4" role="img" aria-label={`Penjualan per hari, tertinggi ${formatCoins(max)}`}>
          {days.map((d) => (
            <div key={d.serviceDate} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="tabular font-mono text-[12px] text-muted">{d.grossCoins}</span>
              <div className="w-full rounded-t-sm border-2 border-b-0 border-ink bg-chili" style={{ height: `${Math.max(4, (d.grossCoins / max) * 150)}px` }} />
            </div>
          ))}
        </div>
        <div className="flex gap-4 border-t-2 border-ink pt-2">
          {days.map((d) => (
            <p key={d.serviceDate} className="flex-1 text-center text-[12.5px] text-muted">
              {formatDate(d.serviceDate, { weekday: true }).split(",")[0]}
              <br />
              <span className="tabular">{formatDate(d.serviceDate).slice(0, 6)}</span>
            </p>
          ))}
        </div>
      </section>

      <section className="card flex flex-col p-6">
        <p className="label-mono">Hari ini · {formatDate(DEMO_DAY, { weekday: true })}</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5">
          <Stat label="Pesanan masuk" value={formatNumber(live.length)} />
          <Stat label="Sudah selesai" value={formatNumber(settled.length)} />
          <Stat label="Koin masih ditahan" value={formatCoins(pendingCoins)} note="masuk saat pesanan selesai" />
          <Stat label="Dikembalikan" value={formatNumber(refunded)} note="ditolak atau batal" />
        </dl>
        <p className="label-mono mt-7">Dompet booth, terakhir</p>
        {data.ledger.length === 0 ? (
          <p className="mt-2 text-muted">Belum ada koin masuk.</p>
        ) : (
          <ul className="mt-2 divide-y divide-ink/10">
            {ledger.rows.map((l) => (
              <li key={l.transactionId} className="flex h-[40px] items-center justify-between gap-3 text-[14px]">
                <span className="min-w-0 truncate">
                  <span className="tabular font-mono text-[12px] text-muted">{formatDate(l.at.slice(0, 10)).slice(0, 6)} {wibTime(l.at)}</span> · {LEDGER_KIND_LABEL[l.kind]}
                </span>
                <span className={cx("tabular font-semibold", l.amountCoins >= 0 ? "text-leaf-deep" : "text-brick")}>{formatCoinsSigned(l.amountCoins)}</span>
              </li>
            ))}
          </ul>
        )}
        <Pager paged={ledger} label="dompet booth" className="-mx-6 -mb-6 mt-auto px-6" />
      </section>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5 font-display text-[26px] font-extrabold leading-8 tabular">{value}</dd>
      {note ? <dd className="text-[12px] text-faint">{note}</dd> : null}
    </div>
  );
}
