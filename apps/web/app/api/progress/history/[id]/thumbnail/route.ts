import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { id } = await params;
  const result = await pool.query<{ image_data: string | null }>(
    "SELECT image_data FROM scan_results WHERE id = $1 AND user_id = $2",
    [id, user.id]
  );

  const row = result.rows[0];
  if (!row || !row.image_data) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }

  // The image_data is stored as a base64 string.
  // We return it as a response with image/jpeg content type.
  const base64Data = row.image_data.replace(/^data:image\/(png|jpeg);base64,/, "");
  const buffer = Buffer.from(base64Data, "base64");

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
