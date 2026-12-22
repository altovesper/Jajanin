import { PGlite, type PGliteOptions } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { type PgliteDatabase, drizzle } from "drizzle-orm/pglite";
import { migrations } from "./migrations.generated";
import * as schema from "./schema";

export type Database = PgliteDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export interface Jajanin {
  client: PGlite;
  /** Superuser connection. Used for migrations, seed and the test harness only. */
  admin: Database;
}

/** Postgres in WebAssembly: the same schema and policies as production, in the browser or in tests. */
export async function createDatabase(options: PGliteOptions = {}): Promise<Jajanin> {
  const client = await PGlite.create(options);
  const admin = drizzle({ client, schema });
  await migrate(client);
  return { client, admin };
}

async function migrate(client: PGlite) {
  await client.exec(`CREATE TABLE IF NOT EXISTS __migrations (tag text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
  const done = new Set((await client.query<{ tag: string }>(`SELECT tag FROM __migrations`)).rows.map((r) => r.tag));
  for (const m of migrations) {
    if (done.has(m.tag)) continue;
    await client.transaction(async (tx) => {
      for (const statement of m.statements) await tx.exec(statement);
      await tx.query(`INSERT INTO __migrations (tag) VALUES ($1)`, [m.tag]);
    });
  }
}

export type Role = "buyer" | "booth_staff" | "driver" | "admin";

export interface Session {
  schoolId: string;
  userId: string;
  role: Role;
  /** Booth the staff member is working at; only for booth_staff. */
  boothId?: string | null;
}

export class AccessError extends Error {
  override name = "AccessError";
}

/**
 * Runs `fn` as the restricted app role, as one person in one school. Every
 * query inside is filtered by Postgres RLS, so code here cannot read another
 * school's rows, or another buyer's wallet, even by mistake.
 */
export async function withSession<T>({ admin }: Jajanin, session: Session, fn: (tx: Tx, session: Session) => Promise<T>): Promise<T> {
  const role = await admin.query.userRoles.findFirst({
    where: (r, { and, eq }) => and(eq(r.schoolId, session.schoolId), eq(r.userId, session.userId), eq(r.role, session.role)),
  });
  if (!role) throw new AccessError("Akun ini tidak punya peran tersebut di sekolah ini");
  if (session.role === "booth_staff") {
    const member = session.boothId
      ? await admin.query.boothMembers.findFirst({
          where: (m, { and, eq }) => and(eq(m.boothId, session.boothId!), eq(m.userId, session.userId)),
        })
      : null;
    if (!member) throw new AccessError("Kamu tidak terdaftar di booth ini");
  }
  return admin.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT set_config('app.school_id', ${session.schoolId}, true),
             set_config('app.user_id', ${session.userId}, true),
             set_config('app.role', ${session.role}, true),
             set_config('app.booth_id', ${session.boothId ?? ""}, true)`);
    await tx.execute(sql`SET LOCAL ROLE jajanin_app`);
    return fn(tx, session);
  });
}

/** UUID v7: time-ordered, so events written in one click still sort correctly. */
export function newId(at: Date = new Date()): string {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  const hex = (n: number, len: number) => n.toString(16).padStart(len, "0");
  const time = hex(at.getTime(), 12);
  const r = Array.from(bytes, (b) => hex(b, 2)).join("");
  const variant = ((bytes[2]! & 0x3f) | 0x80).toString(16);
  return `${time.slice(0, 8)}-${time.slice(8, 12)}-7${r.slice(0, 3)}-${variant}${r.slice(6, 8)}-${r.slice(8, 20)}`;
}
