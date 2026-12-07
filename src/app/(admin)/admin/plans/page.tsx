export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import type { Metadata } from "next";
import { AdminPlansClient } from "@/components/admin/plans";

export const metadata: Metadata = { title: "Admin — Plans" };

export default async function AdminPlansPage() {
  const plans = await prisma.plan.findMany({
    orderBy: { order: "asc" },
    include: { features: { orderBy: { order: "asc" } }, _count: { select: { users: true } } },
  });
  return <AdminPlansClient plans={plans} />;
}
