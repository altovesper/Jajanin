"use client";

import { Button } from "@/components/ui";

export function BootFailure({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-24" role="alert">
      <p className="eyebrow">Gagal memulai</p>
      <h1 className="mt-3 text-[34px] font-extrabold leading-10">Basis data di browser tidak bisa dibuka.</h1>
      <p className="mt-3 text-[15px] leading-6 text-muted">
        Jajanin menjalankan Postgres langsung di tab ini. Biasanya ini terjadi di mode penyamaran atau saat penyimpanan browser penuh.
        Coba lagi, atau buka di jendela biasa.
      </p>
      <p className="mt-4 rounded-sm border-2 border-dashed border-ink/30 bg-sheet px-3 py-2 font-mono text-[12px] text-muted">{error.message}</p>
      <Button className="mt-6" variant="primary" size="lg" onClick={retry}>
        Coba buka lagi
      </Button>
    </div>
  );
}

