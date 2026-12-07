"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "@phosphor-icons/react";
import toast from "react-hot-toast";

type Feature = { id: string; key: string; label: string; limit: number | null; enabled: boolean };
type Plan = {
  id: string; name: string; description: string | null;
  priceMonthly: number; priceYearly: number; currency: string;
  isFeatured: boolean; features: Feature[];
};

const money = (cents: number, currency: string) =>
  cents === 0 ? "Free" : new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);

function describe(f: Feature) {
  if (f.key === "CUSTOM") return f.label;
  return f.limit === null ? `Unlimited ${f.label.toLowerCase()}` : `${f.limit} ${f.label.toLowerCase()}`;
}

export function PlansClient({ plans, currentPlanId, usage }: {
  plans: Plan[]; currentPlanId: string | null; usage: Record<string, number>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [yearly, setYearly] = useState(false);

  async function choose(id: string) {
    setBusy(id);
    const res = await fetch("/api/plans/select", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: id }),
    });
    setBusy(null);
    if (res.ok) { toast.success("Plan updated"); router.refresh(); }
    else toast.error((await res.json().catch(() => ({}))).error ?? "Failed to change plan");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-950">Choose your plan</h1>
          <p className="text-sm text-zinc-500 mt-1">Pick the plan that fits your job search.</p>
        </div>
        <button onClick={() => setYearly((v) => !v)} className="text-xs font-medium px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200">
          Billing: {yearly ? "Yearly" : "Monthly"}
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((p) => {
          const isCurrent = p.id === currentPlanId;
          const price = yearly ? p.priceYearly : p.priceMonthly;
          return (
            <div key={p.id} className={`bg-white rounded-2xl border p-5 flex flex-col ${p.isFeatured ? "border-zinc-950 shadow-md" : "border-zinc-200"}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-zinc-950">{p.name}</h2>
                {p.isFeatured && <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-zinc-950 text-white">Popular</span>}
              </div>
              <p className="text-3xl font-bold mt-3">
                {money(price, p.currency)}
                {price > 0 && <span className="text-sm font-normal text-zinc-500"> /{yearly ? "yr" : "mo"}</span>}
              </p>
              {p.description && <p className="text-sm text-zinc-500 mt-2">{p.description}</p>}
              <ul className="mt-4 space-y-2 flex-1">
                {p.features.map((f) => (
                  <li key={f.id} className={`flex items-start gap-2 text-sm ${f.enabled ? "text-zinc-700" : "text-zinc-400 line-through"}`}>
                    {f.enabled ? <Check size={16} className="text-green-600 mt-0.5 shrink-0" /> : <X size={16} className="mt-0.5 shrink-0" />}
                    <span>
                      {describe(f)}
                      {isCurrent && f.enabled && f.key !== "CUSTOM" && f.limit !== null && (
                        <span className="text-xs text-zinc-400"> ({usage[f.key] ?? 0}/{f.limit} used)</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <button
                disabled={isCurrent || busy === p.id}
                onClick={() => choose(p.id)}
                className="mt-5 w-full py-2 rounded-xl text-sm font-medium bg-zinc-950 text-white hover:bg-zinc-800 disabled:bg-zinc-100 disabled:text-zinc-500"
              >
                {isCurrent ? "Current plan" : busy === p.id ? "Switching…" : "Choose plan"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
