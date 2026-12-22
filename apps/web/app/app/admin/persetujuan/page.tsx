"use client";

import { loadApplications, loadDrivers, reviewDriverApplication } from "@jajanin/db";
import { DRIVER_APPLICATION_LABEL, formatDate } from "@jajanin/domain";
import { Bike, Check, UserCheck, X } from "lucide-react";
import { useState } from "react";
import { Pager, usePaged } from "@/components/pager";
import { PageHead } from "@/components/shell";
import { Button, EmptyState, ErrorState, Skeleton, cx } from "@/components/ui";
import { demoAt, wibDate } from "@/lib/clock";
import { useData, useMutation, usePersonaSession, useQuery } from "@/lib/data";

export default function DriverApprovalPage() {
  const admin = usePersonaSession("Pak Dimas Prasetyo", "admin");
  const { catalog } = useData();
  const mutate = useMutation();
  const query = useQuery(admin, async (tx) => ({ apps: await loadApplications(tx), drivers: await loadDrivers(tx) }));
  const [flash, setFlash] = useState<string | null>(null);
  const [rejectFor, setRejectFor] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const slotName = (id: string) => catalog.slots.find((s) => s.id === id)?.name ?? id;

  const submitted = query.data?.apps.filter((a) => a.status === "submitted") ?? [];
  const done = query.data?.apps.filter((a) => a.status !== "submitted") ?? [];
  const drivers = usePaged(query.data?.drivers ?? []);
  const history = usePaged(done);

  async function decide(id: string, name: string, approve: boolean) {
    try {
      await mutate(admin, (tx, s) => reviewDriverApplication(tx, s, id, approve ? { approve: true } : { approve: false, reason: reason.trim() || "Belum memenuhi syarat" }, demoAt()));
      setFlash(approve ? `${name} sekarang driver. Tab Tugas muncul di ponselnya saat ia membuka aplikasi.` : `Pendaftaran ${name} ditolak dengan alasan yang bisa ia baca.`);
      setRejectFor(null);
      setReason("");
    } catch (e) {
      setFlash((e as Error).message);
    }
  }

  return (
    <>
      <PageHead
        eyebrow="Admin sekolah · Pak Dimas Prasetyo"
        title="Driver baru"
        note="Siswa mendaftar jadi driver dari ponsel. Admin menyetujui karena driver membawa makanan orang lain dan menerima ongkir."
      />
      <div className="px-10 pb-16 max-[1100px]:px-6">
        {flash ? (
          <p role="status" className="mb-5 rounded-md border-2 border-leaf bg-leaf-soft px-4 py-3">
            {flash}
          </p>
        ) : null}
        {query.status === "loading" ? (
          <div className="grid grid-cols-2 gap-5">
            <Skeleton className="h-[220px] rounded-md" />
            <Skeleton className="h-[220px] rounded-md" />
          </div>
        ) : query.status === "error" ? (
          <ErrorState title="Pendaftaran tidak bisa dimuat" error={query.error} onRetry={query.reload} />
        ) : (
          <div className="space-y-8">
            {submitted.length === 0 ? (
              <EmptyState icon={UserCheck} title="Tidak ada pendaftaran baru" body="Pendaftaran driver dari ponsel siswa muncul di sini." />
            ) : (
              <div className="grid grid-cols-2 gap-5 max-[1180px]:grid-cols-1">
                {submitted.map((a) => (
                  <article key={a.id} className="card flex flex-col p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-[22px] font-extrabold">{a.userName}</h2>
                        <p className="text-muted">
                          {a.userClass} · mendaftar {formatDate(wibDate(a.createdAt))}
                        </p>
                      </div>
                      <span className="tag text-chili-deep">{DRIVER_APPLICATION_LABEL[a.status]}</span>
                    </div>
                    <blockquote className="mt-4 border-l-4 border-sun pl-4 text-[15px] leading-6">{a.motivation}</blockquote>
                    <p className="mt-4 text-[14px]">
                      <span className="text-muted">Siap mengantar:</span> {a.availableSlots.map(slotName).join(" dan ")}
                    </p>
                    {rejectFor === a.id ? (
                      <form
                        className="mt-5 flex gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          void decide(a.id, a.userName, false);
                        }}
                      >
                        <input
                          autoFocus
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Alasan, mis. belum ada izin wali kelas"
                          aria-label="Alasan penolakan"
                          className="h-10 min-w-0 flex-1 rounded-sm border-2 border-ink bg-sheet px-3 outline-none"
                        />
                        <Button onClick={() => setRejectFor(null)}>Batal</Button>
                        <Button type="submit" variant="danger">
                          Tolak
                        </Button>
                      </form>
                    ) : (
                      <div className="mt-auto flex gap-2.5 pt-5">
                        <Button variant="danger" onClick={() => setRejectFor(a.id)}>
                          <X size={16} aria-hidden /> Tolak
                        </Button>
                        <Button variant="go" className="flex-1" onClick={() => void decide(a.id, a.userName, true)}>
                          <Check size={17} aria-hidden /> Setujui jadi driver
                        </Button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 items-stretch gap-5 max-[1180px]:grid-cols-1">
              <section className="card flex flex-col p-0">
                <h2 className="flex h-[52px] items-center justify-between border-b-2 border-ink px-5 font-display text-[18px] font-extrabold">
                  Driver aktif <span className="tabular font-mono text-[13px] font-medium">{query.data.drivers.length}</span>
                </h2>
                <ul>
                  {drivers.rows.map((d) => (
                    <li key={d.userId} className="flex h-[62px] items-center gap-3 border-b border-ink/10 px-5 last:border-0">
                      <Bike aria-hidden size={18} className={d.isOnline ? "text-leaf-deep" : "text-faint"} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{d.name}</span>
                        <span className="block truncate text-[13px] text-muted">{d.classOrTitle}</span>
                      </span>
                      <span className={cx("text-[13px]", d.isOnline ? "font-semibold text-leaf-deep" : "text-muted")}>{d.isOnline ? "Siap antar" : "Istirahat"}</span>
                    </li>
                  ))}
                </ul>
                <Pager paged={drivers} label="driver aktif" className="mt-auto" />
              </section>
              <section className="card flex flex-col p-0">
                <h2 className="flex h-[52px] items-center justify-between border-b-2 border-ink px-5 font-display text-[18px] font-extrabold">
                  Riwayat keputusan <span className="tabular font-mono text-[13px] font-medium">{done.length}</span>
                </h2>
                {done.length === 0 ? (
                  <p className="px-5 py-4 text-muted">Belum ada keputusan.</p>
                ) : (
                  <ul>
                    {history.rows.map((a) => (
                      <li key={a.id} className="flex h-[62px] items-center gap-3 border-b border-ink/10 px-5 last:border-0">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{a.userName}</span>
                          <span className="block truncate text-[13px] text-muted" title={a.rejectReason ?? undefined}>
                            {a.userClass}
                            {a.rejectReason ? ` · ${a.rejectReason}` : ""}
                          </span>
                        </span>
                        <span className={cx("text-[13px] font-semibold", a.status === "approved" ? "text-leaf-deep" : "text-brick")}>{DRIVER_APPLICATION_LABEL[a.status]}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <Pager paged={history} label="riwayat keputusan" className="mt-auto" />
              </section>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
