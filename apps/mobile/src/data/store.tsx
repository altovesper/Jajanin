import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEMO_DATE, DEMO_NOW, MemoryDb, MemoryError, generateSeed } from "@jajanin/db/memory";
import { type CheckoutProblem, type Fulfillment, type OrderAction, toMinutes } from "@jajanin/domain";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from "react";

// The phone has no Postgres, so its database is MemoryDb on the same seed
// as the web app. Every write is a command; commands are logged to
// AsyncStorage and replayed on start, so the app works offline and keeps
// what you did across restarts. Ids are deterministic, so a replay lands on
// exactly the same rows.

const KEY = "jajanin.log.v1";
export const NOW_MINUTES = toMinutes(DEMO_NOW);
export const DEMO_DAY = DEMO_DATE;
const opened = Date.now();

/** Sen, 21 Des 2026, 09.12 WIB, plus real seconds since launch (capped), so writes get distinct times. */
export function demoAt(): Date {
  const drift = Math.min(15 * 60 * 1000, Date.now() - opened);
  return new Date(new Date(`${DEMO_DATE}T${DEMO_NOW}:00+07:00`).getTime() + drift);
}

type Line = { menuItemId: string; qty: number };
export type Command =
  | { t: "checkout"; buyerId: string; lines: Line[]; breakSlotId: string; fulfillment: Fulfillment; deliveryPointId: string | null; at: string }
  | { t: "action"; actorId: string | null; orderId: string; action: OrderAction; reason?: string; code?: string; at: string }
  | { t: "claim"; driverId: string; orderId: string; at: string }
  | { t: "online"; driverId: string; online: boolean; at: string }
  | { t: "topup"; userId: string; amount: number; at: string }
  | { t: "topup_paid"; topupId: string; withProof: boolean; at: string }
  | { t: "topup_approve"; topupId: string; at: string }
  | { t: "driver_apply"; userId: string; slots: string[]; motivation: string; at: string };

export type CommandResult = { ok: true; value?: unknown } | { ok: false; message: string; problems?: CheckoutProblem[] };

function apply(db: MemoryDb, c: Command): unknown {
  const at = new Date(c.at);
  switch (c.t) {
    case "checkout": {
      const r = db.placeCheckout(c.buyerId, { lines: c.lines, breakSlotId: c.breakSlotId, fulfillment: c.fulfillment, deliveryPointId: c.deliveryPointId, nowMinutes: NOW_MINUTES, at });
      if (!r.ok) throw Object.assign(new MemoryError("Pesanan belum bisa dibayar"), { problems: r.problems });
      return r;
    }
    case "action":
      return db.applyAction(c.actorId, c.orderId, c.action, { at, ...(c.reason ? { reason: c.reason } : {}), ...(c.code ? { code: c.code } : {}) });
    case "claim":
      return db.claim(c.driverId, c.orderId, at);
    case "online":
      return db.setOnline(c.driverId, c.online, at);
    case "topup":
      return db.requestTopup(c.userId, c.amount, at);
    case "topup_paid":
      return db.markTopupPaid(c.topupId, at, c.withProof);
    case "topup_approve":
      return db.approveTopup(c.topupId, at);
    case "driver_apply":
      return db.applyDriverApplication(c.userId, c.slots, c.motivation, at);
  }
}

export const PERSONAS = ["Nadia Putri", "Raka Aditya"] as const;
export type PersonaName = (typeof PERSONAS)[number];
export type Mode = "buyer" | "driver";

interface StoreState {
  db: MemoryDb;
  version: number;
  me: ReturnType<MemoryDb["user"]>;
  persona: PersonaName;
  mode: Mode;
  setPersona: (p: PersonaName) => void;
  setMode: (m: Mode) => void;
  run: (c: Command) => CommandResult;
  reset: () => Promise<void>;
  cart: Record<string, number>;
  setQty: (menuItemId: string, qty: number) => void;
  clearCart: () => void;
  toast: string | null;
  showToast: (message: string) => void;
}

const StoreContext = createContext<StoreState | null>(null);

export function StoreProvider({ children, fallback }: { children: React.ReactNode; fallback: React.ReactNode }) {
  const [db, setDb] = useState<MemoryDb | null>(null);
  const log = useRef<Command[]>([]);
  const placed = useRef<Set<string>>(new Set());
  const [version, setVersion] = useState(0);
  const [persona, setPersonaState] = useState<PersonaName>("Nadia Putri");
  const [mode, setMode] = useState<Mode>("buyer");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const fresh = new MemoryDb(generateSeed());
      const saved = await AsyncStorage.getItem(KEY).catch(() => null);
      const commands: Command[] = saved ? JSON.parse(saved) : [];
      const kept: Command[] = [];
      for (const c of commands) {
        try {
          const v = apply(fresh, c);
          if (c.t === "checkout") for (const id of (v as { orderIds: string[] }).orderIds) placed.current.add(id);
          kept.push(c);
        } catch {
          // A command that no longer applies (older seed) is dropped, not fatal.
        }
      }
      log.current = kept;
      if (!cancelled) setDb(fresh);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const run = useCallback(
    (c: Command): CommandResult => {
      if (!db) return { ok: false, message: "Data belum siap" };
      try {
        const value = apply(db, c);
        if (c.t === "checkout") for (const id of (value as { orderIds: string[] }).orderIds) placed.current.add(id);
        log.current.push(c);
        AsyncStorage.setItem(KEY, JSON.stringify(log.current)).catch(() => {});
        setVersion((v) => v + 1);
        return { ok: true, value };
      } catch (e) {
        const err = e as Error & { problems?: CheckoutProblem[] };
        return { ok: false, message: err.message, ...(err.problems ? { problems: err.problems } : {}) };
      }
    },
    [db],
  );

  const reset = useCallback(async () => {
    await AsyncStorage.removeItem(KEY).catch(() => {});
    log.current = [];
    placed.current.clear();
    setCart({});
    setDb(new MemoryDb(generateSeed()));
    setVersion((v) => v + 1);
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  // The phone has no booth tablet next to it, so the booth's side of an order
  // placed here runs on a timer: accept, start, mark ready. These go through
  // the same commands and the log, so a restart replays them too.
  useEffect(() => {
    if (!db) return;
    const STEP: Partial<Record<string, { action: OrderAction; after: number }>> = {
      paid: { action: "accept", after: 5 },
      accepted: { action: "start", after: 6 },
      preparing: { action: "mark_ready", after: 9 },
    };
    const timer = setInterval(() => {
      const now = demoAt().getTime();
      for (const id of placed.current) {
        const o = db.orders({ userId: "", role: "admin" }, {}).find((x) => x.id === id);
        const step = o ? STEP[o.status] : undefined;
        if (!o || !step) {
          if (o && !STEP[o.status]) placed.current.delete(id);
          continue;
        }
        if (now - new Date(o.updatedAt).getTime() >= step.after * 1000) {
          run({ t: "action", actorId: null, orderId: id, action: step.action, at: nowIso() });
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [db, run]);

  const value = useMemo<StoreState | null>(() => {
    if (!db) return null;
    const me = db.findUser(persona);
    return {
      db,
      version,
      me,
      persona,
      mode: me.roles.includes("driver") ? mode : "buyer",
      setPersona: (p) => {
        setPersonaState(p);
        setMode("buyer");
        setCart({});
      },
      setMode,
      run,
      reset,
      cart,
      setQty: (id, qty) => setCart((c) => {
        const next = { ...c };
        if (qty <= 0) delete next[id];
        else next[id] = qty;
        return next;
      }),
      clearCart: () => setCart({}),
      toast,
      showToast,
    };
  }, [db, version, persona, mode, run, reset, cart, toast, showToast]);

  if (!value) return fallback;
  return <StoreContext value={value}>{children}</StoreContext>;
}

export function useStore(): StoreState {
  const ctx = use(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export const nowIso = () => demoAt().toISOString();

/** "09.14" in WIB, computed by hand because Hermes' Intl has no time zones on every device. */
export function wibClock(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 7 * 3600 * 1000);
  return `${String(d.getUTCHours()).padStart(2, "0")}.${String(d.getUTCMinutes()).padStart(2, "0")}`;
}
