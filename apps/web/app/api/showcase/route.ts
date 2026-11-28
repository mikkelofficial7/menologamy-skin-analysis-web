import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";

export async function GET() {
  const user = await getSessionUser();
  console.log("Showcase API GET requested by user:", user?.email);
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const result = await pool.query<{ has_seen_showcase: boolean }>(
    "SELECT has_seen_showcase FROM users WHERE id = $1",
    [user.id]
  );

  console.log(`User ${user.email} hasSeenShowcase: ${result.rows[0]?.has_seen_showcase}`);
  return NextResponse.json({ hasSeenShowcase: result.rows[0]?.has_seen_showcase ?? false });
}

export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  await pool.query(
    "UPDATE users SET has_seen_showcase = true WHERE id = $1",
    [user.id]
  );

  return NextResponse.json({ success: true });
}
