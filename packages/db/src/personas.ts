import { sql } from "drizzle-orm";
import type { Jajanin, Session } from "./client";
import type { Persona } from "./queries";

/** Everyone the demo can act as in one school, with their roles. */
export async function loadPersonas({ admin }: Jajanin, schoolSlug: string): Promise<{ schoolId: string; personas: Persona[] }> {
  const school = (await admin.execute<{ id: string }>(sql`SELECT id FROM schools WHERE slug = ${schoolSlug}`)).rows[0];
  if (!school) throw new Error("Sekolah demo tidak ditemukan");
  const rows = (
    await admin.execute<{ user_id: string; name: string; class_or_title: string; role: Persona["role"]; booth_id: string | null }>(sql`
      SELECT r.user_id, u.name, u.class_or_title, r.role, m.booth_id
      FROM user_roles r JOIN users u ON u.id = r.user_id
      LEFT JOIN booth_members m ON m.user_id = r.user_id AND r.role = 'booth_staff'
      WHERE r.school_id = ${school.id}
      ORDER BY r.role, u.name`)
  ).rows;
  return {
    schoolId: school.id,
    personas: rows.map((r) => ({ userId: r.user_id, name: r.name, classOrTitle: r.class_or_title, role: r.role, boothId: r.booth_id })),
  };
}

export function sessionFor(schoolId: string, p: Persona): Session {
  return { schoolId, userId: p.userId, role: p.role, boothId: p.boothId };
}
