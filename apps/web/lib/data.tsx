"use client";

import { type Catalog, type Jajanin, type Persona, type Session, type Tx, createDatabase, loadCatalog, loadPersonas, seed, sessionFor, withSession } from "@jajanin/db";
import { sql } from "drizzle-orm";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from "react";

// The whole app runs on Postgres compiled to WebAssembly, in this tab, with
// the same schema, RLS policies and ledger triggers as production. Data is
// kept in IndexedDB so changes survive a reload; bump the version when the
// schema or seed changes.
const DATA_DIR = "idb://jajanin-demo-v3";
export const SCHOOL_SLUG = "sma-contoh-nusantara";

let instance: Promise<Jajanin> | null = null;

function openDatabase(): Promise<Jajanin> {
  instance ??= (async () => {
    const db = await createDatabase({ dataDir: DATA_DIR });
    const seeded = await db.admin.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM schools`);
    if ((seeded.rows[0]?.n ?? 0) === 0) {
      await seed(db);
      // Write the fresh seed out before the first read, so a quick reload never sees half of it.
      await db.client.syncToFs();
    }
    return db;
  })();
  return instance;
}

export async function resetDemoData() {
  const db = await openDatabase();
  await db.client.syncToFs();
  await db.client.close();
  instance = null;
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(`/pglite/${DATA_DIR.replace("idb://", "")}`);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
  window.location.reload();
}

interface DataState {
  db: Jajanin;
  schoolId: string;
  personas: Persona[];
  catalog: Catalog;
  /** Bumped after every write so readers refetch. */
  version: number;
  invalidate: () => void;
}

const DataContext = createContext<DataState | null>(null);

type Boot =
  | { status: "loading" }
  | { status: "error"; error: Error }
  | { status: "ready"; state: Omit<DataState, "version" | "invalidate"> };

export function DataProvider({
  children,
  fallback,
  failure,
}: {
  children: React.ReactNode;
  fallback: React.ReactNode;
  failure: (error: Error, retry: () => void) => React.ReactNode;
}) {
  const [boot, setBoot] = useState<Boot>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const db = await openDatabase();
      const { schoolId, personas } = await loadPersonas(db, SCHOOL_SLUG);
      const admin = personas.find((p) => p.role === "admin")!;
      const catalog = await withSession(db, sessionFor(schoolId, admin), (tx) => loadCatalog(tx));
      if (!cancelled) setBoot({ status: "ready", state: { db, schoolId, personas, catalog } });
    })().catch((error: Error) => !cancelled && setBoot({ status: "error", error }));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const invalidate = useCallback(() => setVersion((v) => v + 1), []);
  const value = useMemo<DataState | null>(
    () => (boot.status === "ready" ? { ...boot.state, version, invalidate } : null),
    [boot, version, invalidate],
  );

  if (boot.status === "error") return failure(boot.error, () => setAttempt((a) => a + 1));
  if (!value) return fallback;
  return <DataContext value={value}>{children}</DataContext>;
}

export function useData(): DataState {
  const ctx = use(DataContext);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}

/** Session for a persona by name and role. */
export function usePersonaSession(name: string, role: Persona["role"]): Session {
  const { personas, schoolId } = useData();
  return useMemo(() => {
    const p = personas.find((x) => x.name === name && x.role === role);
    if (!p) throw new Error(`Persona ${name} tidak ditemukan`);
    return sessionFor(schoolId, p);
  }, [personas, schoolId, name, role]);
}

export function useBoothSession(boothId: string): Session {
  const { personas, schoolId } = useData();
  return useMemo(() => {
    const p = personas.find((x) => x.role === "booth_staff" && x.boothId === boothId);
    if (!p) throw new Error("Penjaga booth tidak ditemukan");
    return sessionFor(schoolId, p);
  }, [personas, schoolId, boothId]);
}

export type QueryState<T> =
  | { status: "loading"; data?: undefined; error?: undefined }
  | { status: "error"; error: Error; data?: undefined }
  | { status: "ready"; data: T; error?: undefined };

/** Runs a read inside the person's RLS session and re-runs it after any write. */
export function useQuery<T>(session: Session, fn: (tx: Tx, session: Session) => Promise<T>, deps: readonly unknown[] = []) {
  const { db, version } = useData();
  const [state, setState] = useState<QueryState<T>>({ status: "loading" });
  const [nonce, setNonce] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const key = `${session.userId}:${session.role}:${session.boothId ?? ""}`;

  useEffect(() => {
    let cancelled = false;
    withSession(db, session, (tx, s) => fnRef.current(tx, s))
      .then((data) => !cancelled && setState({ status: "ready", data }))
      .catch((error: Error) => !cancelled && setState({ status: "error", error: friendly(error) }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, key, version, nonce, ...deps]);

  return { ...state, reload: () => setNonce((n) => n + 1) };
}

/** Runs a write in the person's session, then refreshes every reader. */
export function useMutation() {
  const { db, invalidate } = useData();
  return useCallback(
    async <T,>(session: Session, fn: (tx: Tx, session: Session) => Promise<T>): Promise<T> => {
      try {
        const result = await withSession(db, session, fn);
        invalidate();
        return result;
      } catch (error) {
        throw friendly(error as Error);
      }
    },
    [db, invalidate],
  );
}

/** Drizzle wraps Postgres errors; surface the database's own sentence when there is one. */
export function friendly(error: Error): Error {
  const cause = error.cause as Error | undefined;
  if (error.message.startsWith("Failed query") && cause?.message) {
    const e = new Error(cause.message);
    e.name = error.name;
    return e;
  }
  return error;
}
