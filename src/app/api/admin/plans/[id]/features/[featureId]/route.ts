export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";
import { z } from "zod";

const patchSchema = z.object({
  label: z.string().trim().min(1).max(120).optional(),
  limit: z.number().int().min(0).max(1_000_000).nullable().optional(),
  enabled: z.boolean().optional(),
  order: z.number().int().optional(),
});

type Ctx = { params: { id: string; featureId: string } };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid feature data" }, { status: 400 });

  const existing = await prisma.planFeature.findFirst({ where: { id: params.featureId, planId: params.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const data = existing.key === "CUSTOM" ? { ...parsed.data, limit: null } : parsed.data;
  const feature = await prisma.planFeature.update({ where: { id: params.featureId }, data });
  return NextResponse.json(feature);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const res = await prisma.planFeature.deleteMany({ where: { id: params.featureId, planId: params.id } });
  if (res.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
