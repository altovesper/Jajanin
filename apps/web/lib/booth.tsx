"use client";

import { createContext, use, useCallback, useEffect, useMemo, useState } from "react";
import { useData } from "./data";

// Which booth the console is showing. A tablet at a real counter would be
// signed in to one booth; the demo lets you switch between all seventeen.
const KEY = "jajanin.booth";
const DEFAULT_SLUG = "soto-ayam";

interface BoothState {
  boothId: string;
  setBoothId: (id: string) => void;
}

const BoothContext = createContext<BoothState | null>(null);

export function BoothProvider({ children }: { children: React.ReactNode }) {
  const { catalog } = useData();
  const fallback = catalog.booths.find((b) => b.slug === DEFAULT_SLUG)!.id;
  const [boothId, setState] = useState(fallback);

  useEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    if (saved && catalog.booths.some((b) => b.id === saved)) setState(saved);
  }, [catalog.booths]);

  const setBoothId = useCallback((id: string) => {
    window.localStorage.setItem(KEY, id);
    setState(id);
  }, []);

  const value = useMemo(() => ({ boothId, setBoothId }), [boothId, setBoothId]);
  return <BoothContext value={value}>{children}</BoothContext>;
}

export function useBooth() {
  const ctx = use(BoothContext);
  if (!ctx) throw new Error("useBooth must be used inside BoothProvider");
  const { catalog } = useData();
  const booth = catalog.booths.find((b) => b.id === ctx.boothId)!;
  return { ...ctx, booth };
}
