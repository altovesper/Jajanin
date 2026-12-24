"use client";

import { loadSlotLoads } from "@jajanin/db";
import { cutoffMinutes, formatTime, slotState } from "@jajanin/domain";
import { Board } from "@/components/board";
import { type Kiosk, KioskRow, LiveSchoolClock, NowText, TimeLeft } from "@/components/canteen";
import { PageHead } from "@/components/shell";
import { Kbd } from "@/components/ui";
import { useBooth } from "@/lib/booth";
import { DEMO_DAY, NOW_MINUTES } from "@/lib/clock";
import { useBoothSession, useData, useQuery } from "@/lib/data";

const coverOf = (url: string | null) => (url ? url.replace("/menu/", "/menu/cover-") : null);

export default function BoardPage() {
  const { booth, setBoothId } = useBooth();
  const { catalog } = useData();
  const session = useBoothSession(booth.id);
  const slot = catalog.slots.find((s) => slotState(s, NOW_MINUTES).phase !== "over") ?? catalog.slots[0]!;
  const state = slotState(slot, NOW_MINUTES);
  const loads = useQuery(session, (tx) => loadSlotLoads(tx, DEMO_DAY), [booth.id]);
  const kiosks: Kiosk[] = catalog.booths.map((b) => {
    const row = loads.data?.find((l) => l.boothId === b.id && l.breakSlotId === slot.id);
    return { id: b.id, name: b.name, kind: b.kind, photo: coverOf(b.photoUrl), active: row?.active ?? 0, max: row?.max ?? 0 };
  });
  return (
    <>
      <PageHead
        title="Papan pesanan"
        note={`${booth.name}, dijaga ${booth.keeperName} di ${booth.location.replace(" · ", " nomor ")}. Pesanan baru berbunyi dan menyala kuning.`}
        actions={
          <p className="hidden items-center gap-1.5 text-[12.5px] text-sheet/60 min-[1240px]:flex">
            <Kbd className="!border-sheet/30 !bg-transparent !text-sheet/70">J</Kbd>
            <Kbd className="!border-sheet/30 !bg-transparent !text-sheet/70">K</Kbd> pilih,
            <Kbd className="!border-sheet/30 !bg-transparent !text-sheet/70">Enter</Kbd> langkah berikutnya,
            <Kbd className="!border-sheet/30 !bg-transparent !text-sheet/70">X</Kbd> tolak
          </p>
        }
        aside={
          <div className="flex items-center gap-4 max-md:gap-2.5">
            <LiveSchoolClock cutoff={cutoffMinutes(slot)} bell={slot.startsAt} size={96} className="shrink-0 max-md:size-9" />
            <div className="max-md:flex max-md:flex-wrap max-md:items-baseline max-md:gap-x-2">
              <p className="text-[13px] text-sheet/60 max-md:hidden">Sekarang <NowText /> WIB</p>
              <p className="font-display text-[22px] font-extrabold leading-7 text-sun max-md:text-[16px] max-md:leading-5">{state.headline}</p>
              <p className="text-[14px] text-sheet/80 max-md:text-[13px]">
                {state.phase === "open" || state.phase === "closing_soon" ? <><TimeLeft to={cutoffMinutes(slot)} /> lagi</> : state.detail}, bel {slot.name} {formatTime(slot.startsAt)}
              </p>
            </div>
          </div>
        }
        below={
          loads.status === "ready" ? (
            <KioskRow
              className="pt-0"
              kiosks={kiosks}
              selectedId={booth.id}
              onSelect={setBoothId}
              caption={`Lorong kantin untuk ${slot.name}. Kertas di jendela adalah pesanan aktif; ketuk booth untuk membuka papannya.`}
            />
          ) : (
            <div className="h-[226px]" aria-hidden />
          )
        }
      />
      <div className="px-10 pb-16 pt-7 max-[1100px]:px-6 max-md:px-4 max-md:pt-5">
        <Board key={booth.id} session={session} />
      </div>
    </>
  );
}
