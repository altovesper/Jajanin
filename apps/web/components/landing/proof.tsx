"use client";

import {
  type BreakSlot,
  LEDGER_KIND_LABEL,
  type LedgerPosting,
  WALLET_OWNER_LABEL,
  balances,
  deliveryFee,
  formatCoinsSigned,
  formatTime,
  holdPosting,
  refundPosting,
  settlePosting,
  slotState,
} from "@jajanin/domain";
import { useState } from "react";
import { Button, cx } from "@/components/ui";

const SLOTS: BreakSlot[] = [
  { id: "s1", name: "Istirahat 1", startsAt: "09:45", endsAt: "10:05", orderCutoffMinutes: 15 },
  { id: "s2", name: "Istirahat 2", startsAt: "12:00", endsAt: "12:30", orderCutoffMinutes: 20 },
];

const PHASE_TONE: Record<string, string> = {
  open: "bg-leaf-soft text-leaf-deep",
  closing_soon: "bg-sun text-ink",
  closed: "bg-paper-deep text-muted",
  serving: "bg-sky-soft text-sky-deep",
  over: "bg-sheet text-faint",
};

/** Drag the clock and watch both breaks open, close and serve, using the same function the app uses. */
export function SlotClock() {
  const [now, setNow] = useState(9 * 60 + 12);
  return (
    <div className="card p-6">
      <p className="label-mono">Coba geser jamnya</p>
      <div className="mt-3 flex items-end justify-between gap-4">
        <p className="tabular font-display text-[52px] font-extrabold leading-none">{formatTime(now)}</p>
        <p className="pb-1 text-[13px] text-muted">WIB, Senin</p>
      </div>
      <input
        type="range"
        min={6 * 60 + 30}
        max={13 * 60}
        step={1}
        value={now}
        onChange={(e) => setNow(Number(e.target.value))}
        aria-label="Jam sekarang"
        className="mt-4 w-full accent-chili"
      />
      <div className="mt-1 flex justify-between font-mono text-[11px] text-faint">
        <span>06.30</span>
        <span>13.00</span>
      </div>
      <ul className="mt-5 space-y-2.5">
        {SLOTS.map((s) => {
          const st = slotState(s, now);
          return (
            <li key={s.id} className="flex items-center justify-between gap-3 rounded-sm border-2 border-ink px-3 py-2.5">
              <span>
                <span className="block font-bold">{s.name}</span>
                <span className="tabular block text-[12.5px] text-muted">
                  {formatTime(s.startsAt)}–{formatTime(s.endsAt)}
                </span>
              </span>
              <span className={cx("rounded-sm px-2 py-1 text-right text-[13px] font-semibold leading-4", PHASE_TONE[st.phase])}>
                {st.headline}
                <span className="block text-[11.5px] font-normal">{st.detail}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-[13px] leading-5 text-muted">
        Pemesanan ditutup 15 menit sebelum Istirahat 1 dan 20 menit sebelum Istirahat 2, supaya dapur selesai tepat saat bel.
      </p>
    </div>
  );
}

type Stage = "start" | "paid" | "completed" | "refunded";
const W = { buyer: "nadia", escrow: "escrow", booth: "booth", driver: "raka" };
const NAMES: Record<string, [string, keyof typeof WALLET_OWNER_LABEL]> = {
  nadia: ["Nadia", "user"],
  escrow: ["Sekolah", "school_escrow"],
  booth: ["Roti Bakar 88", "booth"],
  raka: ["Raka (driver)", "user"],
};

/** Pay, then complete or refund, and watch every posting balance to zero. Same posting functions as the app. */
export function LedgerToy() {
  const subtotal = 14;
  const fee = deliveryFee(subtotal);
  const [stage, setStage] = useState<Stage>("start");
  const [log, setLog] = useState<LedgerPosting[]>([]);

  const pay = () => {
    setLog([holdPosting({ buyerWalletId: W.buyer, escrowWalletId: W.escrow, totalCoins: subtotal + fee })]);
    setStage("paid");
  };
  const complete = () => {
    setLog((l) => [...l, settlePosting({ escrowWalletId: W.escrow, boothWalletId: W.booth, subtotalCoins: subtotal, driverWalletId: W.driver, deliveryFeeCoins: fee })]);
    setStage("completed");
  };
  const refund = () => {
    setLog((l) => [...l, refundPosting({ buyerWalletId: W.buyer, escrowWalletId: W.escrow, totalCoins: subtotal + fee })]);
    setStage("refunded");
  };
  const totals = balances(log.flatMap((p) => p.entries));

  return (
    <div className="card p-6">
      <p className="label-mono">Pesanan roti bakar, diantar</p>
      <p className="mt-2 text-[14.5px] leading-6">
        {subtotal} koin untuk booth, {fee} koin ongkir untuk driver.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="primary" disabled={stage !== "start"} onClick={pay}>
          Bayar {subtotal + fee} koin
        </Button>
        <Button variant="go" disabled={stage !== "paid"} onClick={complete}>
          Pesanan selesai
        </Button>
        <Button variant="danger" disabled={stage !== "paid"} onClick={refund}>
          Booth menolak
        </Button>
        {stage !== "start" ? (
          <Button
            variant="ghost"
            onClick={() => {
              setLog([]);
              setStage("start");
            }}
          >
            Ulangi
          </Button>
        ) : null}
      </div>

      <div className="mt-5 min-h-[188px] rounded-sm border-2 border-ink/20 bg-paper/60">
        {log.length === 0 ? (
          <p className="px-4 py-14 text-center text-[13.5px] text-muted">Belum ada catatan. Tekan Bayar.</p>
        ) : (
          <ul className="divide-y-2 divide-ink/10">
            {log.map((p, i) => (
              <li key={i} className="px-4 py-2.5 text-[13px]">
                <p className="font-bold">{LEDGER_KIND_LABEL[p.kind]}</p>
                {p.entries.map((e, j) => (
                  <p key={j} className="flex justify-between">
                    <span className="text-muted">{NAMES[e.walletId]![0]}</span>
                    <span className={cx("tabular font-semibold", e.amountCoins >= 0 ? "text-leaf-deep" : "text-brick")}>{formatCoinsSigned(e.amountCoins)}</span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
        )}
      </div>
      <dl className="mt-4 grid grid-cols-4 gap-2 text-center text-[12px]">
        {Object.keys(NAMES).map((id) => (
          <div key={id} className="rounded-sm border-2 border-ink/15 px-1 py-1.5">
            <dt className="truncate text-muted">{NAMES[id]![0]}</dt>
            <dd className={cx("tabular text-[15px] font-bold", (totals.get(id) ?? 0) < 0 && "text-brick")}>{formatCoinsSigned(totals.get(id) ?? 0)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] text-muted">
        Jumlah semua dompet: <strong className="tabular text-ink">{formatCoinsSigned([...totals.values()].reduce((a, b) => a + b, 0))}</strong>. Selalu nol, di
        setiap langkah.
      </p>
    </div>
  );
}
