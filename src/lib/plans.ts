import { prisma } from "@/lib/db";
import { FEATURE_META, type MeteredKey } from "@/lib/plan-constants";

export * from "@/lib/plan-constants";

export async function getUserPlan(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { planId: true },
  });
  const include = { features: { orderBy: { order: "asc" as const } } };
  if (user?.planId) {
    const plan = await prisma.plan.findUnique({ where: { id: user.planId }, include });
    if (plan && plan.isActive) return plan;
  }
  return prisma.plan.findFirst({ where: { isDefault: true }, include });
}

/**
 * Atomically-ish check and consume one unit of a metered feature.
 * Admins and users with no configured plan are unlimited.
 */
export async function consumeFeature(
  userId: string,
  role: string | undefined,
  key: MeteredKey
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (role === "ADMIN") return { ok: true };
  const plan = await getUserPlan(userId);
  if (!plan) return { ok: true };

  const feature = plan.features.find((f) => f.key === key);
  const name = FEATURE_META[key].label.toLowerCase();
  if (!feature || !feature.enabled) {
    return { ok: false, error: `Your ${plan.name} plan doesn't include ${name}. Upgrade your plan to use it.` };
  }
  if (feature.limit === null) return { ok: true };

  const counter = await prisma.usageCounter.findUnique({
    where: { userId_key: { userId, key } },
  });
  const used = counter?.count ?? 0;
  if (used >= feature.limit) {
    return {
      ok: false,
      error: `You've reached your ${plan.name} plan limit of ${feature.limit} ${name}. Upgrade your plan for more.`,
    };
  }
  await prisma.usageCounter.upsert({
    where: { userId_key: { userId, key } },
    create: { userId, key, count: 1 },
    update: { count: { increment: 1 } },
  });
  return { ok: true };
}

/** Give back a unit when the guarded action failed after consuming. */
export async function refundFeature(userId: string, key: MeteredKey) {
  await prisma.usageCounter.updateMany({
    where: { userId, key, count: { gt: 0 } },
    data: { count: { decrement: 1 } },
  });
}

