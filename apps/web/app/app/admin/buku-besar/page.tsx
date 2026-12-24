"use client";

import { loadBalances, loadLedgerTransactions } from "@jajanin/db";
import { LEDGER_KIND_LABEL, WALLET_OWNER_LABEL, formatCoins, formatCoinsSigned, formatDate, type LedgerKind } from "@jajanin/domain";
import { useState } from "react";
import { Pager, usePaged } from "@/components/pager";
import { PageHead } from "@/components/shell";
import { ErrorState, Skeleton, cx } from "@/components/ui";
import { DEMO_DAY, wibDate, wibTime } from "@/lib/clock";
import { usePersonaSession, useQuery } from "@/lib/data";

const FILTERS: (LedgerKind | "all")[] = ["all", "topup", "order_hold", "order_settle", "order_refund"];

export default function LedgerPage() {
  const admin = usePersonaSession("Pak Dimas Prasetyo", "admin");
  const [kind, setKind] = useState<LedgerKind | "all">("all");
  const query = useQuery(admin, async (tx) => {
    const [txs, balances] = await Promise.all([loadLedgerTransactions(tx, 80), loadBalances(tx)]);
    return { txs, balances };
  });

  const txs = (query.data?.txs ?? []).filter((t) => kind === "all" || t.kind === kind);
  const paged = usePaged(txs);
  const sum = (type: string) => (query.data?.balances ?? []).filter((b) => b.ownerType === type).reduce((a, b) => a + b.balanceCoins, 0);

  return (
    <>
      <PageHead
        title="Buku besar koin"
        note="Setiap perpindahan koin dicatat dua sisi dan tidak pernah diedit. Saldo dihitung dari catatan ini, jadi jumlah semua dompet selalu nol."
      />
      <div className="px-10 pb-16 pt-7 max-[1100px]:px-6 max-md:px-4 max-md:pt-5">
        {query.status === "loading" ? (
          <>
            <div className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-[104px] rounded-md" />
              ))}
            </div>
            <Skeleton className="mt-6 h-[420px] rounded-md" />
          </>
        ) : query.status === "error" ? (
          <ErrorState title="Buku besar tidak bisa dimuat" error={query.error} onRetry={query.reload} />
        ) : (
          <>
            <div className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-md:gap-3">
              {(["school_cash", "user", "school_escrow", "booth"] as const).map((type) => (
                <div key={type} className="panel p-4 max-md:p-3.5">
                  <p className="label-mono">{WALLET_OWNER_LABEL[type]}</p>
                  <p className={cx("mt-1.5 font-display text-[28px] font-extrabold leading-8 tabular max-md:text-[21px] max-md:leading-7", sum(type) < 0 && "text-brick")}>{formatCoinsSigned(sum(type))}</p>
                  <p className="text-[12.5px] text-muted">
                    {type === "school_cash"
                      ? "minus = uang QRIS yang sudah jadi koin"
                      : type === "school_escrow"
                        ? "pesanan belum selesai"
                        : type === "user"
                          ? "dipegang pembeli dan driver"
                          : "pendapatan semua booth"}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[13.5px] text-muted">
              Jumlah keempatnya:{" "}
              <strong className="tabular text-ink">{formatCoins(sum("school_cash") + sum("user") + sum("school_escrow") + sum("booth"))}</strong>. Kalau
              bukan nol, ada yang salah; basis data menolak transaksi yang tidak seimbang.
            </p>

            <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Jenis transaksi">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={kind === f}
                  onClick={() => {
                    setKind(f);
                    paged.setPage(0);
                  }}
                  className={cx(
                    "h-8 rounded-sm border-2 px-3 text-[13px] font-semibold max-md:h-10",
                    kind === f ? "border-ink bg-ink text-sheet" : "border-ink/25 bg-sheet hover:border-ink",
                  )}
                >
                  {f === "all" ? "Semua" : LEDGER_KIND_LABEL[f]}
                </button>
              ))}
            </div>

            <div className="panel mt-4 overflow-hidden p-0">
              <ul className="divide-y divide-ink/15 md:hidden">
                {txs.length === 0 ? <li className="px-4 py-8 text-center text-muted">Belum ada transaksi jenis ini.</li> : null}
                {paged.rows.map((t) => (
                  <li key={t.id} className="px-4 py-3.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-semibold">{LEDGER_KIND_LABEL[t.kind]}</span>
                      <span className="tabular shrink-0 font-mono text-[12.5px] text-muted">
                        {wibDate(t.at) === DEMO_DAY ? "Hari ini" : formatDate(wibDate(t.at)).slice(0, 6)} {wibTime(t.at)}
                      </span>
                    </div>
                    <ul className="mt-2 space-y-1 border-l-2 border-ink/15 pl-3 text-[13.5px]">
                      {t.entries.map((e, i) => (
                        <li key={i} className="flex items-baseline justify-between gap-3">
                          <span className="min-w-0 truncate">
                            {e.ownerName} <span className="text-faint">{WALLET_OWNER_LABEL[e.ownerType]}</span>
                          </span>
                          <span className={cx("tabular shrink-0 font-semibold", e.amountCoins >= 0 ? "text-leaf-deep" : "text-brick")}>{formatCoinsSigned(e.amountCoins)}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
              <table className="w-full text-left text-[14px] max-md:hidden">
                <thead className="border-b border-ink/15 bg-paper/70">
                  <tr>
                    <th className="label-mono w-[130px] px-5 py-3 font-normal">Waktu</th>
                    <th className="label-mono px-3 py-3 font-normal">Transaksi</th>
                    <th className="label-mono px-3 py-3 font-normal">Dompet</th>
                    <th className="label-mono w-[110px] px-5 py-3 text-right font-normal">Koin</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-muted">
                        Belum ada transaksi jenis ini.
                      </td>
                    </tr>
                  ) : (
                    paged.rows.map((t) =>
                      t.entries.map((e, i) => (
                        <tr key={`${t.id}-${i}`} className={cx(i === t.entries.length - 1 ? "border-b-2 border-ink/15" : "")}>
                          {i === 0 ? (
                            <>
                              <td rowSpan={t.entries.length} className="tabular px-5 py-2 align-top font-mono text-[12.5px] text-muted">
                                {wibDate(t.at) === DEMO_DAY ? "Hari ini" : formatDate(wibDate(t.at)).slice(0, 6)} {wibTime(t.at)}
                              </td>
                              <td rowSpan={t.entries.length} className="px-3 py-2 align-top">
                                <span className="font-semibold">{LEDGER_KIND_LABEL[t.kind]}</span>
                                <span className="block text-[13px] text-muted">{t.memo}</span>
                              </td>
                            </>
                          ) : null}
                          <td className="px-3 py-1.5">
                            {e.ownerName} <span className="text-[12.5px] text-faint">{WALLET_OWNER_LABEL[e.ownerType]}</span>
                          </td>
                          <td className={cx("tabular px-5 py-1.5 text-right font-semibold", e.amountCoins >= 0 ? "text-leaf-deep" : "text-brick")}>
                            {formatCoinsSigned(e.amountCoins)}
                          </td>
                        </tr>
                      )),
                    )
                  )}
                </tbody>
              </table>
              <Pager paged={paged} label="buku besar" />
            </div>
            <p className="mt-3 text-[13px] text-muted">{txs.length} transaksi terakhir, lima per halaman. Setiap transaksi punya dua baris yang jumlahnya nol.</p>
          </>
        )}
      </div>
    </>
  );
}
