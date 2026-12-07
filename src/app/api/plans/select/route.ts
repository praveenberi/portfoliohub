export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { planId } = await req.json().catch(() => ({}));
  const plan = typeof planId === "string" ? await prisma.plan.findUnique({ where: { id: planId } }) : null;
  if (!plan || !plan.isActive) return NextResponse.json({ error: "Plan unavailable" }, { status: 404 });

  // NOTE: no payment provider is integrated yet. For paid plans, verify payment here before switching.
  await prisma.user.update({ where: { id: session.user.id }, data: { planId: plan.id } });
  return NextResponse.json({ success: true, planId: plan.id });
}
