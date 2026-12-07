export const dynamic = "force-dynamic";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUserPlan } from "@/lib/plans";
import { PlansClient } from "@/components/plans/plans-client";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Plans — myskillspage" };

export default async function PlansPage() {
  const session = await auth();
  const userId = session!.user.id;
  const [plans, current, usage] = await Promise.all([
    prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
      include: { features: { orderBy: { order: "asc" } } },
    }),
    getUserPlan(userId),
    prisma.usageCounter.findMany({ where: { userId } }),
  ]);
  return (
    <PlansClient
      plans={plans}
      currentPlanId={current?.id ?? null}
      usage={Object.fromEntries(usage.map((u) => [u.key, u.count]))}
    />
  );
}
