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
    <div className="grid min-h-dvh grid-cols-[248px_minmax(0,1fr)] max-[1100px]:grid-cols-[220px_minmax(0,1fr)]" aria-busy="true" aria-label="Memuat Jajanin">
      <div className="border-r-2 border-ink bg-ink px-4 pt-5">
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
      <div className="px-10 pt-9">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="mt-4 h-10 w-80" />
        <Skeleton className="mt-3 h-5 w-[440px]" />
        <div className="mt-10 grid grid-cols-3 gap-5">
          {Array.from({ length: 3 }, (_, c) => (
            <div key={c} className="space-y-4">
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
