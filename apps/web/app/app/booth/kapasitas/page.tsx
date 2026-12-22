"use client";

import { loadSlotLoads, setSlotCapacity } from "@jajanin/db";
import { formatTime, slotLoad, slotState } from "@jajanin/domain";
import { Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { PageHead } from "@/components/shell";
import { Button, ErrorState, Skeleton, cx } from "@/components/ui";
import { useBooth } from "@/lib/booth";
import { DEMO_DAY, NOW_MINUTES, demoAt } from "@/lib/clock";
import { useBoothSession, useData, useMutation, useQuery } from "@/lib/data";

export default function CapacityPage() {
  const { booth } = useBooth();
  const { catalog } = useData();
  const session = useBoothSession(booth.id);
  const mutate = useMutation();
  const query = useQuery(session, async (tx) => (await loadSlotLoads(tx, DEMO_DAY)).filter((l) => l.boothId === booth.id), [booth.id]);
  const [draft, setDraft] = useState<Record<string, number>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => setDraft({}), [booth.id]);

  return (
    <>
      <PageHead
        eyebrow={`Konsol booth · ${booth.name}`}
        title="Kapasitas slot"
        note="Berapa pesanan yang sanggup disiapkan dapurmu per istirahat. Saat penuh, pembeli diarahkan ke slot lain, bukan ke antrean."
      />
      <div className="max-w-[1100px] px-10 pb-16 max-[1100px]:px-6">
        {message ? (
          <p role="status" className={cx("mb-5 rounded-md border-2 px-4 py-3", message.ok ? "border-leaf bg-leaf-soft" : "border-brick bg-brick-soft")}>
            {message.text}
          </p>
        ) : null}
        {query.status === "loading" ? (
          <div className="grid grid-cols-2 gap-5">
            <Skeleton className="h-[260px] rounded-md" />
            <Skeleton className="h-[260px] rounded-md" />
          </div>
        ) : query.status === "error" ? (
          <ErrorState title="Kapasitas tidak bisa dimuat" error={query.error} onRetry={query.reload} />
        ) : (
          <div className="grid grid-cols-2 gap-5 max-[1180px]:grid-cols-1">
            {catalog.slots.map((slot) => {
              const row = query.data.find((l) => l.breakSlotId === slot.id)!;
              const value = draft[slot.id] ?? row.max;
              const load = slotLoad(row.active, value);
              const state = slotState(slot, NOW_MINUTES);
              const changed = value !== row.max;
              const tooLow = value < row.active;
              return (
                <section key={slot.id} className="card p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-[24px] font-extrabold">{slot.name}</h2>
                      <p className="text-muted">
                        {formatTime(slot.startsAt)}–{formatTime(slot.endsAt)} · pesan ditutup {formatTime(state.cutoffAt)}
                      </p>
                    </div>
                    <p className={cx("text-right font-bold", load.level === "full" ? "text-brick" : load.level === "busy" ? "text-chili-deep" : "text-leaf-deep")}>
                      {load.label}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center gap-3">
                    <Button aria-label="Kurangi kapasitas" size="lg" className="w-12 px-0" onClick={() => setDraft({ ...draft, [slot.id]: Math.max(0, value - 1) })}>
                      <Minus size={18} />
                    </Button>
                    <label className="flex-1 text-center">
                      <span className="sr-only">Kapasitas {slot.name}</span>
                      <input
                        inputMode="numeric"
                        value={value}
                        onChange={(e) => setDraft({ ...draft, [slot.id]: Math.min(99, Number(e.target.value.replace(/\D/g, "")) || 0) })}
                        className="tabular w-full bg-transparent text-center font-display text-[52px] font-extrabold leading-none outline-none"
                      />
                      <span className="text-[13px] text-muted">pesanan per slot</span>
                    </label>
                    <Button aria-label="Tambah kapasitas" size="lg" className="w-12 px-0" onClick={() => setDraft({ ...draft, [slot.id]: Math.min(99, value + 1) })}>
                      <Plus size={18} />
                    </Button>
                  </div>
                  <p className="mt-5 text-[14px] text-muted">
                    Sudah dipesan <strong className="tabular text-ink">{row.active}</strong> untuk hari ini.
                    {tooLow ? <span className="text-brick"> Kapasitas di bawah pesanan yang sudah masuk; pesanan lama tetap jalan, yang baru ditolak.</span> : null}
                  </p>
                  <div className="mt-5 flex justify-end gap-2.5">
                    {changed ? (
                      <Button onClick={() => setDraft({ ...draft, [slot.id]: row.max })}>Batalkan perubahan</Button>
                    ) : null}
                    <Button
                      variant="primary"
                      disabled={!changed}
                      onClick={async () => {
                        try {
                          await mutate(session, (tx, s) => setSlotCapacity(tx, s, slot.id, value, demoAt()));
                          setDraft((d) => {
                            const { [slot.id]: _, ...rest } = d;
                            return rest;
                          });
                          setMessage({ ok: true, text: `Kapasitas ${slot.name} sekarang ${value} pesanan. Ponsel pembeli langsung memakai angka ini.` });
                        } catch (e) {
                          setMessage({ ok: false, text: (e as Error).message });
                        }
                      }}
                    >
                      Simpan kapasitas
                    </Button>
                  </div>
                </section>
              );
            })}
          </div>
        )}
        <aside className="mt-8 rounded-md border-2 border-dashed border-ink/35 bg-sun-soft/70 px-5 py-4 text-[14.5px] leading-6">
          <strong>Kenapa per slot, bukan per hari?</strong> Istirahat hanya 20 menit. Dapur yang sanggup 60 porsi sehari belum tentu sanggup 30
          porsi dalam 15 menit sebelum bel. Batas per slot menjaga pesanan tetap matang tepat waktu, dan menahan koin pembeli tetap adil karena
          pesanan yang tidak sanggup dibuat tidak pernah diterima.
        </aside>
      </div>
    </>
  );
}
