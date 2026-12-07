export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";
import { z } from "zod";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  description: z.string().trim().max(300).nullable().optional(),
  priceMonthly: z.number().int().min(0).max(10_000_000).optional(),
  priceYearly: z.number().int().min(0).max(100_000_000).optional(),
  currency: z.string().trim().length(3).toUpperCase().optional(),
  isActive: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  order: z.number().int().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid plan data" }, { status: 400 });
  const data = parsed.data;

  const existing = await prisma.plan.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.isDefault && (data.isDefault === false || data.isActive === false)) {
    return NextResponse.json({ error: "Make another plan the default first" }, { status: 400 });
  }

  const plan = await prisma.$transaction(async (tx) => {
    if (data.isDefault) await tx.plan.updateMany({ where: { id: { not: params.id } }, data: { isDefault: false } });
    return tx.plan.update({ where: { id: params.id }, data });
  });
  return NextResponse.json(plan);
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const plan = await prisma.plan.findUnique({ where: { id: params.id } });
  if (!plan) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (plan.isDefault) return NextResponse.json({ error: "Can't delete the default plan" }, { status: 400 });

  // Users on this plan fall back to the default plan.
  await prisma.$transaction([
    prisma.user.updateMany({ where: { planId: params.id }, data: { planId: null } }),
    prisma.plan.delete({ where: { id: params.id } }),
  ]);
  return NextResponse.json({ success: true });
}
