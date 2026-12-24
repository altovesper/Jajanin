"use client";

import { type TopupView, loadBalances, loadTopups, reviewTopup } from "@jajanin/db";
import { COIN_VALUE_IDR, TOPUP_MAX_PER_DAY, TOPUP_STATUS_LABEL, formatCoins, formatDate, formatRupiah } from "@jajanin/domain";
import { Check, ImageOff, Inbox, QrCode, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pager, usePaged } from "@/components/pager";
import { PageHead } from "@/components/shell";
import { Button, DARK_KBD, EmptyState, ErrorState, Kbd, Skeleton, cx } from "@/components/ui";
import { DEMO_DAY, demoAt, wibDate, wibTime } from "@/lib/clock";
import { useMutation, usePersonaSession, useQuery } from "@/lib/data";

const REJECT_REASONS = ["Bukti transfer tidak terbaca", "Nominal di bukti tidak sama", "Kode referensi tidak ada di catatan QRIS"];

export default function TopupPage() {
  const admin = usePersonaSession("Pak Dimas Prasetyo", "admin");
  const mutate = useMutation();
  const query = useQuery(admin, async (tx) => {
    const [pending, recent, balances] = await Promise.all([
      loadTopups(tx, { statuses: ["pending_review"] }),
      loadTopups(tx, { statuses: ["approved", "rejected"], limit: 8 }),
      loadBalances(tx),
    ]);
    return { pending, recent, cash: balances.find((b) => b.ownerType === "school_cash")?.balanceCoins ?? 0 };
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState(REJECT_REASONS[0]!);
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const pending = query.data?.pending ?? [];
  const selected = useMemo(() => pending.find((t) => t.id === selectedId) ?? pending[0] ?? null, [pending, selectedId]);
  const queue = usePaged(pending);
  const recent = usePaged(query.data?.recent ?? []);
  // J/K can move the selection past this page; follow it.
  const selectedIndex = selected ? pending.indexOf(selected) : -1;
  const { size: queueSize, setPage: setQueuePage } = queue;
  useEffect(() => {
    if (selectedIndex >= 0) setQueuePage(Math.floor(selectedIndex / queueSize));
  }, [selectedIndex, queueSize, setQueuePage]);

  async function decide(t: TopupView, approve: boolean) {
    setBusy(true);
    try {
      await mutate(admin, (tx, s) => reviewTopup(tx, s, t.id, approve ? { approve: true } : { approve: false, reason }, demoAt()));
      const idx = pending.findIndex((p) => p.id === t.id);
      setSelectedId(pending[idx + 1]?.id ?? pending[idx - 1]?.id ?? null);
      setRejecting(false);
      setFlash({
        ok: approve,
        text: approve
          ? `${formatCoins(t.amountCoins)} masuk ke dompet ${t.userName}. Kas QRIS dan dompetnya tercatat di buku besar.`
          : `Isi ulang ${t.referenceCode} ditolak. ${t.userName.split(" ")[0]} melihat alasannya di ponsel.`,
      });
    } catch (e) {
      setFlash({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  // A approves, R opens the reason, J/K moves through the queue.
  const decideRef = useRef(decide);
  decideRef.current = decide;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest("input, textarea, select")) return;
      if (!selected || busy) return;
      const idx = pending.findIndex((p) => p.id === selected.id);
      if (e.key === "a" && !rejecting) void decideRef.current(selected, true);
      else if (e.key === "r") setRejecting(true);
      else if (e.key === "j") setSelectedId(pending[Math.min(pending.length - 1, idx + 1)]?.id ?? null);
      else if (e.key === "k") setSelectedId(pending[Math.max(0, idx - 1)]?.id ?? null);
      else if (e.key === "Escape") setRejecting(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, pending, rejecting, busy]);

  const pendingCoins = pending.reduce((a, t) => a + t.amountCoins, 0);

  return (
    <>
      <PageHead
        title="Isi ulang koin"
        note={
          query.data
            ? pending.length === 0
              ? "Semua isi ulang sudah divalidasi."
              : `${pending.length} menunggu validasi, ${formatCoins(pendingCoins)} (${formatRupiah(pendingCoins * COIN_VALUE_IDR)}). Cocokkan bukti dengan mutasi QRIS sekolah.`
            : "Memuat antrean…"
        }
        actions={
          <p className="hidden text-[12.5px] text-sheet/60 min-[1240px]:block">
            <Kbd className={DARK_KBD}>A</Kbd> setujui, <Kbd className={DARK_KBD}>R</Kbd> tolak, <Kbd className={DARK_KBD}>J</Kbd> <Kbd className={DARK_KBD}>K</Kbd> pindah
          </p>
        }
      />
      <div className="px-10 pb-16 pt-7 max-[1100px]:px-6 max-md:px-4 max-md:pt-5">
        {flash ? (
          <p role="status" className={cx("mb-5 flex items-start justify-between gap-3 rounded-md border-2 px-4 py-3", flash.ok ? "border-leaf bg-leaf-soft" : "border-brick bg-brick-soft")}>
            {flash.text}
            <button type="button" onClick={() => setFlash(null)} aria-label="Tutup pesan">
              <X size={18} />
            </button>
          </p>
        ) : null}
        {query.status === "loading" ? (
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-5 max-md:grid-cols-1">
            <Skeleton className="h-[480px] rounded-md" />
            <Skeleton className="h-[480px] rounded-md max-md:hidden" />
          </div>
        ) : query.status === "error" ? (
          <ErrorState title="Antrean isi ulang tidak bisa dimuat" error={query.error} onRetry={query.reload} />
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-stretch gap-5 max-[1180px]:grid-cols-1">
            <section className="panel flex flex-col overflow-hidden p-0" aria-label="Antrean validasi">
              <header className="flex items-center justify-between border-b-2 border-ink bg-sun px-5 py-3">
                <h2 className="font-display text-[18px] font-extrabold">Menunggu validasi</h2>
                <span className="tabular font-mono text-[13px]">{pending.length}</span>
              </header>
              {pending.length === 0 ? (
                <div className="p-5">
                  <EmptyState icon={Inbox} title="Antrean kosong" body="Isi ulang baru muncul di sini begitu siswa mengirim bukti transfer QRIS." />
                </div>
              ) : (
                <ul>
                  {queue.rows.map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(t.id);
                          setRejecting(false);
                          setSheet(true);
                        }}
                        aria-current={selected?.id === t.id}
                        className={cx(
                          "flex h-[72px] w-full items-center gap-4 border-b border-ink/10 px-5 text-left max-md:gap-3 max-md:px-4",
                          selected?.id === t.id ? "bg-sun-soft" : "hover:bg-paper/70",
                        )}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{t.userName}</span>
                          <span className="block truncate text-[13px] text-muted">
                            {t.userClass}, <span className="font-mono">{t.referenceCode}</span>, {wibTime(t.paidAt ?? t.createdAt)}
                          </span>
                        </span>
                        {!t.hasProof ? <span className="tag text-brick">Tanpa bukti</span> : null}
                        <span className="tabular font-display text-[19px] font-extrabold">{formatCoins(t.amountCoins)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <Pager paged={queue} label="antrean validasi" className="mt-auto" />
            </section>

            {selected ? (
              <>
              {sheet ? <button type="button" aria-label="Tutup bukti" onClick={() => setSheet(false)} className="fixed inset-0 z-40 bg-ink/50 md:hidden" /> : null}
              <section
                className={cx(
                  "panel p-6",
                  sheet
                    ? "max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-50 max-md:max-h-[90dvh] max-md:overflow-y-auto max-md:rounded-b-none max-md:rounded-t-[10px] max-md:p-4 max-md:pb-[calc(16px+env(safe-area-inset-bottom))]"
                    : "max-md:hidden",
                )}
                aria-label={`Bukti isi ulang ${selected.referenceCode}`}
              >
                <div className="mb-3 flex items-center justify-between md:hidden">
                  <span className="text-[13.5px] font-semibold text-muted">Bukti isi ulang</span>
                  <button type="button" onClick={() => setSheet(false)} className="h-11 px-2 font-semibold text-chili-deep">
                    Tutup
                  </button>
                </div>
                <p className="eyebrow">{selected.referenceCode}</p>
                <h2 className="mt-1.5 text-[26px] font-extrabold leading-8">
                  {formatCoins(selected.amountCoins)} untuk {selected.userName}
                </h2>
                <p className="mt-1 text-muted">
                  {selected.userClass}, dibayar {formatDate(wibDate(selected.paidAt ?? selected.createdAt))} {wibTime(selected.paidAt ?? selected.createdAt)},{" "}
                  {formatRupiah(selected.amountCoins * COIN_VALUE_IDR)}
                </p>
                <ProofReceipt topup={selected} />
                <p className="mt-4 text-[13px] text-muted">Batas isi ulang {TOPUP_MAX_PER_DAY} koin per siswa per hari. Melewati batas ditolak otomatis.</p>
                {rejecting ? (
                  <form
                    className="mt-5 space-y-2 rounded-md border-2 border-brick bg-brick-soft/50 p-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void decide(selected, false);
                    }}
                  >
                    <p className="font-semibold">Kenapa ditolak?</p>
                    {REJECT_REASONS.map((r) => (
                      <label key={r} className="flex cursor-pointer items-center gap-2.5">
                        <input type="radio" name="topup-reason" checked={reason === r} onChange={() => setReason(r)} className="accent-chili" />
                        {r}
                      </label>
                    ))}
                    <div className="flex justify-end gap-2 pt-2">
                      <Button onClick={() => setRejecting(false)}>Batal</Button>
                      <Button type="submit" variant="danger" disabled={busy} className="!bg-brick !text-white">
                        Tolak isi ulang
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-5 flex gap-2.5">
                    <Button variant="danger" size="lg" disabled={busy} onClick={() => setRejecting(true)}>
                      <X size={17} aria-hidden /> Tolak
                    </Button>
                    <Button variant="go" size="lg" disabled={busy} className="flex-1" onClick={() => void decide(selected, true)}>
                      <Check size={18} aria-hidden /> Setujui {formatCoins(selected.amountCoins)}
                    </Button>
                  </div>
                )}
              </section>
              </>
            ) : (
              <section className="panel p-6">
                <p className="label-mono">Kas QRIS sekolah</p>
                <p className="mt-2 font-display text-[36px] font-extrabold tabular">{formatCoins(-query.data.cash)}</p>
                <p className="text-muted">sudah diterima lewat QRIS dan beredar sebagai koin.</p>
              </section>
            )}

            <section className="panel col-span-full p-0">
              <h2 className="border-b border-ink/15 px-5 py-3 font-display text-[18px] font-extrabold max-md:px-4">Baru diproses</h2>
              <ul className="divide-y divide-ink/10 md:hidden">
                {recent.rows.map((t) => (
                  <li key={t.id} className="flex h-[68px] items-center gap-3 px-4 text-[14px]">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{t.userName}</span>
                      <span className="block truncate text-[13px] text-muted">
                        <span className={t.status === "approved" ? "text-leaf-deep" : "text-brick"}>{TOPUP_STATUS_LABEL[t.status]}</span>
                        {t.reviewedAt ? `, ${wibTime(t.reviewedAt)}` : ""}, <span className="font-mono">{t.referenceCode}</span>
                      </span>
                    </span>
                    <span className="tabular font-semibold">{formatCoins(t.amountCoins)}</span>
                  </li>
                ))}
              </ul>
              <table className="w-full text-left text-[14px] max-md:hidden">
                <thead>
                  <tr className="border-b border-ink/15">
                    <th className="label-mono px-5 py-2 font-normal">Referensi</th>
                    <th className="label-mono px-3 py-2 font-normal">Siswa</th>
                    <th className="label-mono px-3 py-2 font-normal">Diproses</th>
                    <th className="label-mono px-3 py-2 font-normal">Status</th>
                    <th className="label-mono px-5 py-2 text-right font-normal">Koin</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.rows.map((t) => (
                    <tr key={t.id} className="border-b border-ink/10 last:border-0">
                      <td className="h-[46px] px-5 font-mono">{t.referenceCode}</td>
                      <td className="px-3 py-2.5">
                        {t.userName} <span className="text-muted">{t.userClass}</span>
                      </td>
                      <td className="tabular px-3 py-2.5 text-muted">
                        {t.reviewedAt ? `${wibDate(t.reviewedAt) === DEMO_DAY ? "Hari ini" : formatDate(wibDate(t.reviewedAt))} ${wibTime(t.reviewedAt)}` : "–"}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={cx("font-semibold", t.status === "approved" ? "text-leaf-deep" : "text-brick")}>{TOPUP_STATUS_LABEL[t.status]}</span>
                        {t.rejectReason ? <span className="text-muted">, {t.rejectReason}</span> : null}
                      </td>
                      <td className="tabular px-5 py-2.5 text-right font-semibold">{formatCoins(t.amountCoins)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pager paged={recent} label="isi ulang yang baru diproses" />
            </section>
          </div>
        )}
      </div>
    </>
  );
}

/** A drawn QRIS payment receipt, the kind a buyer screenshots from a mobile bank. Sample only. */
function ProofReceipt({ topup }: { topup: TopupView }) {
  if (!topup.hasProof) {
    return (
      <div className="mt-5 flex items-center gap-3 rounded-md border-2 border-dashed border-brick/60 bg-sheet px-4 py-6 text-brick">
        <ImageOff aria-hidden size={22} />
        <span>Siswa menandai sudah bayar tanpa melampirkan bukti. Cek mutasi QRIS dengan kode referensi, atau tolak.</span>
      </div>
    );
  }
  return (
    <figure className="mt-5 grid grid-cols-[120px_minmax(0,1fr)] gap-5 rounded-md border-2 border-ink bg-paper/70 p-4 max-md:grid-cols-[76px_minmax(0,1fr)] max-md:gap-3 max-md:p-3">
      <div className="flex aspect-square items-center justify-center rounded-sm border-2 border-ink bg-sheet">
        <QrCode aria-hidden className="size-[72px] max-md:size-12" strokeWidth={1.4} />
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] content-start gap-x-4 gap-y-1 text-[13.5px]">
        <dt className="text-muted">Penerima</dt>
        <dd className="truncate font-semibold">Kantin SMA Negeri 12 Nusantara</dd>
        <dt className="text-muted">Nominal</dt>
        <dd className="tabular font-semibold">{formatRupiah(topup.amountCoins * COIN_VALUE_IDR)}</dd>
        <dt className="text-muted">Catatan</dt>
        <dd className="font-mono font-medium">{topup.referenceCode}</dd>
        <dt className="text-muted">Waktu</dt>
        <dd className="tabular">{wibTime(topup.paidAt ?? topup.createdAt)} WIB</dd>
        <dt className="text-muted">Status</dt>
        <dd className="font-semibold text-leaf-deep">Berhasil</dd>
      </dl>
      <figcaption className="col-span-full text-[12px] text-muted">Bukti bayar QRIS dari aplikasi bank siswa (gambar contoh).</figcaption>
    </figure>
  );
}
