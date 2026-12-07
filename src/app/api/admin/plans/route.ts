export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";
import slugify from "slugify";

const planSchema = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(300).nullable().optional(),
  priceMonthly: z.number().int().min(0).max(10_000_000).optional(),
  priceYearly: z.number().int().min(0).max(100_000_000).optional(),
  currency: z.string().trim().length(3).toUpperCase().optional(),
  isActive: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  order: z.number().int().optional(),
});

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const plans = await prisma.plan.findMany({
    orderBy: { order: "asc" },
    include: { features: { orderBy: { order: "asc" } }, _count: { select: { users: true } } },
  });
  return NextResponse.json(plans);
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = planSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid plan data" }, { status: 400 });
  const data = parsed.data;

  let base = slugify(data.name, { lower: true, strict: true }) || "plan";
  let slug = base;
  for (let i = 2; await prisma.plan.findUnique({ where: { slug } }); i++) slug = `${base}-${i}`;

  const plan = await prisma.$transaction(async (tx) => {
    if (data.isDefault) await tx.plan.updateMany({ data: { isDefault: false } });
    return tx.plan.create({ data: { ...data, slug } });
  });
  return NextResponse.json(plan, { status: 201 });
}
