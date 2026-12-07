export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { consumeFeature } from "@/lib/plans";

// Client-side actions (e.g. resume download) call this before proceeding.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { key } = await req.json().catch(() => ({}));
  if (key !== "RESUME") return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  const res = await consumeFeature(session.user.id, session.user.role, key);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 403 });
  return NextResponse.json({ success: true });
}
