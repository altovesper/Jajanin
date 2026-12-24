"use client";

import { loadCatalog, loadOrders, setMenuAvailable } from "@jajanin/db";
import { REFUNDED, formatCoins } from "@jajanin/domain";
import { Search, UtensilsCrossed } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pager, usePaged } from "@/components/pager";
import { PageHead } from "@/components/shell";
import { EmptyState, ErrorState, Kbd, MenuArt, Skeleton, cx } from "@/components/ui";
import { useBooth } from "@/lib/booth";
import { DEMO_DAY, demoAt } from "@/lib/clock";
import { useBoothSession, useMutation, useQuery } from "@/lib/data";

export default function MenuPage() {
  const { booth } = useBooth();
  const session = useBoothSession(booth.id);
  const mutate = useMutation();
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const query = useQuery(
    session,
    async (tx) => {
      const [catalog, today] = await Promise.all([loadCatalog(tx), loadOrders(tx, { serviceDate: DEMO_DAY, boothId: booth.id })]);
      return { menu: catalog.menu.filter((m) => m.boothId === booth.id), today };
    },
    [booth.id],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !(e.target as HTMLElement).closest("input, textarea, select")) {
        e.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const sold = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of query.data?.today ?? []) {
      if (REFUNDED.has(o.status)) continue;
      for (const i of o.items) map.set(i.name, (map.get(i.name) ?? 0) + i.qty);
    }
    return map;
  }, [query.data]);

  const items = (query.data?.menu ?? []).filter((m) => m.name.toLowerCase().includes(q.trim().toLowerCase()));
  const paged = usePaged(items);
  const soldOut = (query.data?.menu ?? []).filter((m) => !m.isAvailable).length;

  async function toggle(m: { id: string; isAvailable: boolean }) {
    setError(null);
    try {
      await mutate(session, (tx, s) => setMenuAvailable(tx, s, m.id, !m.isAvailable, demoAt()));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <PageHead
        title="Menu dan stok"
        note={
          query.data
            ? `${query.data.menu.length} menu, ${soldOut === 0 ? "semua tersedia" : `${soldOut} sedang habis`}. Menu yang habis langsung hilang dari ponsel pembeli.`
            : "Memuat menu…"
        }
        actions={
          <label className="flex h-11 w-[300px] items-center gap-2 rounded-sm border-2 border-ink bg-sheet px-3 text-ink focus-within:shadow-[3px_3px_0_#FFC000] max-md:w-full">
            <Search size={16} aria-hidden className="text-muted" />
            <input
              ref={search}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                paged.setPage(0);
              }}
              placeholder="Cari menu"
              aria-label="Cari menu"
              className="min-w-0 flex-1 bg-transparent outline-none"
            />
            <Kbd className="max-md:hidden">/</Kbd>
          </label>
        }
      />
      <div className="px-10 pb-16 pt-7 max-[1100px]:px-6 max-md:px-4 max-md:pt-5">
        {error ? (
          <p role="alert" className="mb-4 rounded-md border-2 border-brick bg-brick-soft px-4 py-3">
            {error}
          </p>
        ) : null}
        {query.status === "loading" ? (
          <div className="panel divide-y divide-ink/10">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex items-center gap-4 p-4">
                <Skeleton className="size-16" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-4 w-72" />
                </div>
                <Skeleton className="h-9 w-32" />
              </div>
            ))}
          </div>
        ) : query.status === "error" ? (
          <ErrorState title="Menu tidak bisa dimuat" error={query.error} onRetry={query.reload} />
        ) : items.length === 0 ? (
          <EmptyState icon={UtensilsCrossed} title="Tidak ada menu yang cocok" body={`Tidak ada menu bernama "${q}". Coba kata yang lebih pendek.`} />
        ) : (
          <div className="panel overflow-hidden p-0">
            <ul className="divide-y divide-ink/10 md:hidden">
              {paged.rows.map((m) => (
                <li key={m.id} className={cx("flex h-[104px] items-center gap-3.5 px-4", !m.isAvailable && "bg-paper/60")}>
                  <MenuArt photoUrl={m.photoUrl} icon={booth.icon} kind={booth.kind} size={64} className={cx(!m.isAvailable && "opacity-45 grayscale")} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{m.name}</p>
                    <p className="text-[13.5px] text-muted">
                      <span className="tabular font-display text-[16px] font-bold text-ink">{formatCoins(m.priceCoins)}</span>, terjual {sold.get(m.name) ?? 0} hari ini
                    </p>
                    <div className="mt-1.5">
                      <AvailToggle m={m} onToggle={() => toggle(m)} small />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <table className="w-full text-left max-md:hidden">
              <thead className="border-b border-ink/15 bg-paper/70">
                <tr>
                  <th className="label-mono px-5 py-3 font-normal">Menu</th>
                  <th className="label-mono px-3 py-3 font-normal max-[1180px]:hidden">Penanda</th>
                  <th className="label-mono px-3 py-3 text-right font-normal">Harga</th>
                  <th className="label-mono px-3 py-3 text-right font-normal">Terjual hari ini</th>
                  <th className="label-mono px-5 py-3 text-right font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {paged.rows.map((m) => (
                  <tr key={m.id} className={cx("border-b border-ink/10 last:border-0", !m.isAvailable && "bg-paper/60")}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-4">
                        <MenuArt photoUrl={m.photoUrl} icon={booth.icon} kind={booth.kind} size={56} className={cx(!m.isAvailable && "opacity-45 grayscale")} />
                        <div className="min-w-0">
                          <p className="font-semibold">{m.name}</p>
                          <p className="truncate text-[13.5px] text-muted">{m.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 max-[1180px]:hidden">
                      <div className="flex flex-wrap gap-1.5">
                        {m.tags.map((t) => (
                          <span key={t} className={cx("tag", t === "pedas" ? "text-chili-deep" : "text-ink")}>
                            {t}
                          </span>
                        ))}
                        {m.allergens.map((a) => (
                          <span key={a} className="tag text-muted" title="Mengandung alergen">
                            {a}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="tabular px-3 py-3.5 text-right font-display text-[17px] font-bold">{formatCoins(m.priceCoins)}</td>
                    <td className="tabular px-3 py-3.5 text-right">{sold.get(m.name) ?? 0}</td>
                    <td className="px-5 py-3.5 text-right">
                      <AvailToggle m={m} onToggle={() => toggle(m)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pager paged={paged} label="menu" />
          </div>
        )}
      </div>
    </>
  );
}

/** Available or sold out, one tap. Sold-out dishes disappear from the buyer's phone. */
function AvailToggle({ m, onToggle, small = false }: { m: { name: string; isAvailable: boolean }; onToggle: () => void; small?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={m.isAvailable}
      aria-label={`${m.name} tersedia`}
      onClick={onToggle}
      className={cx(
        "inline-flex items-center justify-between rounded-sm border-2 border-ink px-1 text-[13px] font-bold",
        small ? "h-9 w-[124px]" : "h-9 w-[132px]",
        m.isAvailable ? "bg-leaf-soft" : "bg-sheet",
      )}
    >
      <span className={cx("px-2", m.isAvailable ? "text-leaf-deep" : "text-muted")}>{m.isAvailable ? "Tersedia" : "Habis"}</span>
      <span className={cx("size-6 rounded-xs border-2 border-ink transition-colors", m.isAvailable ? "bg-leaf" : "bg-paper-deep")} />
    </button>
  );
}
