// Top-ups are paid with a sample QRIS image and checked by the school admin.
// No money moves in the demo; approving posts a ledger transaction.

export const topupStatuses = ["awaiting_payment", "pending_review", "approved", "rejected", "expired"] as const;
export type TopupStatus = (typeof topupStatuses)[number];

export const TOPUP_STATUS_LABEL: Record<TopupStatus, string> = {
  awaiting_payment: "Menunggu pembayaran",
  pending_review: "Menunggu validasi",
  approved: "Disetujui",
  rejected: "Ditolak",
  expired: "Kedaluwarsa",
};

export const TOPUP_AMOUNTS = [10, 20, 50, 100] as const;
export const TOPUP_MAX_PER_DAY = 200;

export const driverApplicationStatuses = ["submitted", "approved", "rejected"] as const;
export type DriverApplicationStatus = (typeof driverApplicationStatuses)[number];

export const DRIVER_APPLICATION_LABEL: Record<DriverApplicationStatus, string> = {
  submitted: "Menunggu persetujuan",
  approved: "Disetujui",
  rejected: "Ditolak",
};

/** The driver's availability switch, same words on web and phone. */
export const DRIVER_AVAILABILITY_LABEL = { online: "Siap antar", offline: "Istirahat" } as const;

/** "JJN-7K2Q": what the buyer writes in the QRIS note so the admin can match it. */
export function topupReference(sequence: number): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let n = (sequence * 7919 + 104_729) % alphabet.length ** 4;
  let out = "";
  for (let i = 0; i < 4; i++) {
    out = alphabet[n % alphabet.length] + out;
    n = Math.floor(n / alphabet.length);
  }
  return `JJN-${out}`;
}

export class TopupError extends Error {
  override name = "TopupError";
}

export function assertTopupAmount(amount: number, approvedToday: number): void {
  if (!Number.isInteger(amount) || amount <= 0) throw new TopupError("Pilih nominal isi ulang");
  if (approvedToday + amount > TOPUP_MAX_PER_DAY) {
    throw new TopupError(`Batas isi ulang ${TOPUP_MAX_PER_DAY} koin per hari. Sisa hari ini ${TOPUP_MAX_PER_DAY - approvedToday} koin.`);
  }
}

/** Admin can only review what the buyer says is paid. */
export function nextTopupStatus(status: TopupStatus, action: "mark_paid" | "approve" | "reject" | "expire"): TopupStatus {
  const table: Record<typeof action, [TopupStatus, TopupStatus]> = {
    mark_paid: ["awaiting_payment", "pending_review"],
    approve: ["pending_review", "approved"],
    reject: ["pending_review", "rejected"],
    expire: ["awaiting_payment", "expired"],
  };
  const [from, to] = table[action];
  if (status !== from) throw new TopupError(`Isi ulang berstatus ${TOPUP_STATUS_LABEL[status]}, tidak bisa diproses`);
  return to;
}
