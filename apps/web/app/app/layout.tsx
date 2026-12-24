"use client";

import { Shell } from "@/components/shell";
import { BootFailure } from "@/components/boot";
import { JajaninMark, Skeleton } from "@/components/ui";
import { BoothProvider } from "@/lib/booth";
import { DataProvider } from "@/lib/data";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <DataProvider fallback={<BootScreen />} failure={(error, retry) => <BootFailure error={error} retry={retry} />}>
      <BoothProvider>
        <Shell>{children}</Shell>
      </BoothProvider>
    </DataProvider>
  );
}

/** Shaped like the console it is loading, so nothing jumps when it arrives. */
function BootScreen() {
  return (
    <div className="grid min-h-dvh grid-cols-[248px_minmax(0,1fr)] max-[1100px]:grid-cols-[220px_minmax(0,1fr)] max-lg:block" aria-busy="true" aria-label="Memuat Jajanin">
      <div className="bg-ink px-4 pt-5 max-lg:hidden">
        <div className="flex items-center gap-2.5">
          <JajaninMark size={36} />
          <span className="font-display text-[23px] font-extrabold text-sheet">Jajanin</span>
        </div>
        <p className="mt-4 text-[12.5px] text-sheet/60">Menyiapkan Postgres di browser…</p>
        <div className="mt-8 space-y-2.5">
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} className="h-8 rounded-sm bg-white/8" />
          ))}
        </div>
      </div>
      <div>
        <div className="canopy px-10 pb-7 pt-8 max-[1100px]:px-6 max-md:px-4 max-md:pb-3.5 max-md:pt-3.5">
          <div className="mb-4 flex items-center gap-2.5 lg:hidden">
            <JajaninMark size={30} />
            <span className="text-[13px] text-sheet/70">Menyiapkan Postgres di browser…</span>
          </div>
          <div className="h-9 w-72 max-w-full rounded-sm bg-white/10" />
          <div className="mt-3 h-4 w-[420px] max-w-full rounded-sm bg-white/8 max-md:hidden" />
        </div>
        <div aria-hidden className="valance max-md:h-4 max-md:bg-[length:36px_16px]" />
        <div className="grid grid-cols-3 gap-5 px-10 pt-7 max-[1100px]:px-6 max-md:grid-cols-1 max-md:px-4">
          {Array.from({ length: 3 }, (_, c) => (
            <div key={c} className={c > 0 ? "space-y-4 max-md:hidden" : "space-y-4"}>
              <Skeleton className="h-10 w-full" />
              {Array.from({ length: 3 - (c % 2) }, (_, i) => (
                <Skeleton key={i} className="h-[150px] w-full rounded-md" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
