"use client";

import { Board } from "@/components/board";
import { PageHead } from "@/components/shell";
import { Kbd } from "@/components/ui";
import { useBooth } from "@/lib/booth";
import { useBoothSession } from "@/lib/data";

export default function BoardPage() {
  const { booth } = useBooth();
  const session = useBoothSession(booth.id);
  return (
    <>
      <PageHead
        eyebrow={`Konsol booth · ${booth.name}`}
        title="Papan pesanan"
        note={`${booth.keeperName} · ${booth.location}. Pesanan baru berbunyi dan menyala kuning.`}
        actions={
          <p className="hidden text-[12.5px] text-muted min-[1240px]:block">
            <Kbd>J</Kbd> <Kbd>K</Kbd> pilih · <Kbd>Enter</Kbd> langkah berikutnya · <Kbd>X</Kbd> tolak
          </p>
        }
      />
      <div className="px-10 pb-16 max-[1100px]:px-6">
        <Board key={booth.id} session={session} />
      </div>
    </>
  );
}
