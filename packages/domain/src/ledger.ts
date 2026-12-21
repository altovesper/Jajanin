// School coins are never stored as an editable balance. Every change is a
// ledger transaction whose entries sum to zero (double-entry); a balance is
// always the sum of a wallet's entries. A mistake is fixed with a reversal.

export const walletOwnerTypes = ["user", "booth", "school_escrow", "school_cash"] as const;
export type WalletOwnerType = (typeof walletOwnerTypes)[number];

export const ledgerKinds = ["topup", "order_hold", "order_settle", "order_refund", "reversal"] as const;
export type LedgerKind = (typeof ledgerKinds)[number];

export interface LedgerEntryInput {
  walletId: string;
  amountCoins: number;
}

export interface LedgerPosting {
  kind: LedgerKind;
  entries: LedgerEntryInput[];
}

/** Interface text for every kind, shared by web and mobile. */
export const LEDGER_KIND_LABEL: Record<LedgerKind, string> = {
  topup: "Isi ulang",
  order_hold: "Bayar pesanan (ditahan)",
  order_settle: "Pesanan selesai",
  order_refund: "Koin dikembalikan",
  reversal: "Koreksi",
};

export const WALLET_OWNER_LABEL: Record<WalletOwnerType, string> = {
  user: "Dompet pengguna",
  booth: "Dompet booth",
  school_escrow: "Koin ditahan sekolah",
  school_cash: "Kas QRIS sekolah",
};

export class LedgerError extends Error {
  override name = "LedgerError";
}

/** Throws unless the posting is well formed: integer coins, no zero lines, sum zero. */
export function assertBalanced(posting: LedgerPosting): void {
  if (posting.entries.length < 2) throw new LedgerError("Transaksi butuh minimal dua baris");
  let sum = 0;
  for (const e of posting.entries) {
    if (!Number.isInteger(e.amountCoins)) throw new LedgerError("Koin harus bilangan bulat");
    if (e.amountCoins === 0) throw new LedgerError("Baris buku besar tidak boleh nol");
    sum += e.amountCoins;
  }
  if (sum !== 0) throw new LedgerError(`Transaksi tidak seimbang (selisih ${sum} koin)`);
}

function posting(kind: LedgerKind, entries: LedgerEntryInput[]): LedgerPosting {
  const p = { kind, entries: entries.filter((e) => e.amountCoins !== 0) };
  assertBalanced(p);
  return p;
}

/** Approved top-up: coins leave the school cash account and land in the buyer's wallet. */
export function topupPosting(input: { cashWalletId: string; userWalletId: string; amountCoins: number }): LedgerPosting {
  if (input.amountCoins <= 0) throw new LedgerError("Nominal isi ulang harus lebih dari nol");
  return posting("topup", [
    { walletId: input.cashWalletId, amountCoins: -input.amountCoins },
    { walletId: input.userWalletId, amountCoins: input.amountCoins },
  ]);
}

/** Paying for an order: the full amount moves into escrow until the order ends. */
export function holdPosting(input: { buyerWalletId: string; escrowWalletId: string; totalCoins: number }): LedgerPosting {
  if (input.totalCoins <= 0) throw new LedgerError("Total pesanan harus lebih dari nol");
  return posting("order_hold", [
    { walletId: input.buyerWalletId, amountCoins: -input.totalCoins },
    { walletId: input.escrowWalletId, amountCoins: input.totalCoins },
  ]);
}

/** Order completed: escrow pays the booth its subtotal and the driver the delivery fee. */
export function settlePosting(input: {
  escrowWalletId: string;
  boothWalletId: string;
  subtotalCoins: number;
  driverWalletId: string | null;
  deliveryFeeCoins: number;
}): LedgerPosting {
  if (input.deliveryFeeCoins > 0 && !input.driverWalletId) throw new LedgerError("Ongkir hanya untuk pesanan yang diantar driver");
  return posting("order_settle", [
    { walletId: input.escrowWalletId, amountCoins: -(input.subtotalCoins + input.deliveryFeeCoins) },
    { walletId: input.boothWalletId, amountCoins: input.subtotalCoins },
    ...(input.driverWalletId ? [{ walletId: input.driverWalletId, amountCoins: input.deliveryFeeCoins }] : []),
  ]);
}

/** Rejected, cancelled or expired: every held coin goes back to the buyer. */
export function refundPosting(input: { buyerWalletId: string; escrowWalletId: string; totalCoins: number }): LedgerPosting {
  return posting("order_refund", [
    { walletId: input.escrowWalletId, amountCoins: -input.totalCoins },
    { walletId: input.buyerWalletId, amountCoins: input.totalCoins },
  ]);
}

/** Mirror image of an earlier posting. */
export function reversalPosting(original: LedgerPosting): LedgerPosting {
  return posting(
    "reversal",
    original.entries.map((e) => ({ walletId: e.walletId, amountCoins: -e.amountCoins })),
  );
}

/** Balances per wallet from entries; wallets with no entries are absent. */
export function balances(entries: readonly LedgerEntryInput[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of entries) out.set(e.walletId, (out.get(e.walletId) ?? 0) + e.amountCoins);
  return out;
}

export function balanceOf(entries: readonly LedgerEntryInput[], walletId: string): number {
  let sum = 0;
  for (const e of entries) if (e.walletId === walletId) sum += e.amountCoins;
  return sum;
}

/**
 * Driver commission paid by the buyer as the delivery fee: 10% of the
 * subtotal rounded up, never less than 2 coins (AGENTS.md open decision,
 * taken for the demo).
 */
export function deliveryFee(subtotalCoins: number): number {
  return Math.max(2, Math.ceil(subtotalCoins * 0.1));
}
