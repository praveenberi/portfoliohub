export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";
import { z } from "zod";
import { FEATURE_KEYS, FEATURE_META } from "@/lib/plans";

const featureSchema = z.object({
  key: z.enum(FEATURE_KEYS),
  label: z.string().trim().min(1).max(120).optional(),
  limit: z.number().int().min(0).max(1_000_000).nullable().optional(),
  enabled: z.boolean().optional(),
  order: z.number().int().optional(),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = featureSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid feature data" }, { status: 400 });
  const { key, ...rest } = parsed.data;

  const plan = await prisma.plan.findUnique({ where: { id: params.id } });
  if (!plan) return NextResponse.json({ error: "Plan not found" }, { status: 404 });

  if (key !== "CUSTOM") {
    const dup = await prisma.planFeature.findFirst({ where: { planId: params.id, key } });
    if (dup) return NextResponse.json({ error: "Feature already on this plan" }, { status: 409 });
  } else if (!rest.label) {
    return NextResponse.json({ error: "Label is required for custom features" }, { status: 400 });
  }

  const count = await prisma.planFeature.count({ where: { planId: params.id } });
  const feature = await prisma.planFeature.create({
    data: {
      planId: params.id,
      key,
      label: rest.label || FEATURE_META[key].label,
      limit: key === "CUSTOM" ? null : rest.limit ?? null,
      enabled: rest.enabled ?? true,
      order: rest.order ?? count,
    },
  });
  return NextResponse.json(feature, { status: 201 });
}
