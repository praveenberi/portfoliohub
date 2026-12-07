"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash, FloppyDisk } from "@phosphor-icons/react";
import toast from "react-hot-toast";
import { FEATURE_META, FEATURE_KEYS } from "@/lib/plan-constants";

type Feature = { id: string; key: string; label: string; limit: number | null; enabled: boolean };
type Plan = {
  id: string; name: string; slug: string; description: string | null;
  priceMonthly: number; priceYearly: number; currency: string;
  isActive: boolean; isDefault: boolean; isFeatured: boolean;
  features: Feature[]; _count: { users: number };
};

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Request failed");
  return json;
}

const input = "w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/10";
const btn = "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors";

export function AdminPlansClient({ plans }: { plans: Plan[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");

  async function run(fn: () => Promise<unknown>, ok: string) {
    try { await fn(); toast.success(ok); router.refresh(); }
    catch (e) { toast.error((e as Error).message); }
  }

  async function createPlan() {
    if (!newName.trim()) return;
    await run(() => api("/api/admin/plans", "POST", { name: newName.trim() }), "Plan created");
    setNewName(""); setCreating(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-950">Plans</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage pricing plans and what each plan includes.</p>
        </div>
        <button onClick={() => setCreating((v) => !v)} className={`${btn} bg-zinc-950 text-white hover:bg-zinc-800`}>
          <Plus size={14} /> New plan
        </button>
      </div>

      {creating && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex gap-2">
          <input className={input} placeholder="Plan name (e.g. Pro)" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <button onClick={createPlan} className={`${btn} bg-zinc-950 text-white`}>Create</button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {plans.map((p) => <PlanCard key={p.id} plan={p} run={run} />)}
      </div>
      {plans.length === 0 && <p className="text-center py-12 text-zinc-400">No plans yet</p>}
    </div>
  );
}

function PlanCard({ plan, run }: { plan: Plan; run: (fn: () => Promise<unknown>, ok: string) => Promise<void> }) {
  const [form, setForm] = useState({
    name: plan.name,
    description: plan.description ?? "",
    priceMonthly: (plan.priceMonthly / 100).toString(),
    priceYearly: (plan.priceYearly / 100).toString(),
    currency: plan.currency,
    isActive: plan.isActive,
    isFeatured: plan.isFeatured,
    isDefault: plan.isDefault,
  });
  const [newKey, setNewKey] = useState<string>("RESUME");
  const [newLabel, setNewLabel] = useState("");
  const [newLimit, setNewLimit] = useState("");

  const used = new Set(plan.features.map((f) => f.key));
  const available = FEATURE_KEYS.filter((k) => k === "CUSTOM" || !used.has(k));
  const key = available.includes(newKey as never) ? newKey : available[0];

  const save = () =>
    run(() => api(`/api/admin/plans/${plan.id}`, "PATCH", {
      name: form.name,
      description: form.description || null,
      priceMonthly: Math.round(Number(form.priceMonthly || 0) * 100),
      priceYearly: Math.round(Number(form.priceYearly || 0) * 100),
      currency: form.currency,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      isDefault: form.isDefault,
    }), "Plan saved");

  const addFeature = () =>
    run(() => api(`/api/admin/plans/${plan.id}/features`, "POST", {
      key,
      label: key === "CUSTOM" ? newLabel : undefined,
      limit: key !== "CUSTOM" && newLimit !== "" ? Number(newLimit) : null,
    }), "Feature added").then(() => { setNewLabel(""); setNewLimit(""); });

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-500">{plan._count.users} users · /{plan.slug}</span>
        <div className="flex gap-2">
          <button onClick={save} className={`${btn} bg-zinc-950 text-white hover:bg-zinc-800`}><FloppyDisk size={13} /> Save</button>
          {!plan.isDefault && (
            <button
              onClick={() => confirm(`Delete plan "${plan.name}"? Its users fall back to the default plan.`) &&
                run(() => api(`/api/admin/plans/${plan.id}`, "DELETE"), "Plan deleted")}
              className={`${btn} bg-red-50 text-red-600 hover:bg-red-100`}
            ><Trash size={13} /> Delete</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="col-span-2 text-xs text-zinc-600 space-y-1">Name
          <input className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="col-span-2 text-xs text-zinc-600 space-y-1">Description
          <input className={input} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <label className="text-xs text-zinc-600 space-y-1">Monthly price
          <input type="number" min="0" step="0.01" className={input} value={form.priceMonthly} onChange={(e) => setForm({ ...form, priceMonthly: e.target.value })} />
        </label>
        <label className="text-xs text-zinc-600 space-y-1">Yearly price
          <input type="number" min="0" step="0.01" className={input} value={form.priceYearly} onChange={(e) => setForm({ ...form, priceYearly: e.target.value })} />
        </label>
        <label className="text-xs text-zinc-600 space-y-1">Currency
          <input maxLength={3} className={input} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
        </label>
        <div className="flex flex-col gap-1 text-xs text-zinc-600 justify-end">
          {(["isActive", "isFeatured", "isDefault"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2">
              <input type="checkbox" checked={form[k]} disabled={k === "isDefault" && plan.isDefault}
                onChange={(e) => setForm({ ...form, [k]: e.target.checked })} />
              {k === "isActive" ? "Visible to users" : k === "isFeatured" ? "Featured" : "Default (free) plan"}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-zinc-900 mb-2">Features</h3>
        <ul className="divide-y divide-zinc-100 border border-zinc-100 rounded-xl">
          {plan.features.length === 0 && <li className="px-3 py-3 text-xs text-zinc-400">No features</li>}
          {plan.features.map((f) => <FeatureRow key={f.id} planId={plan.id} f={f} run={run} />)}
        </ul>
        <div className="flex flex-wrap gap-2 mt-3">
          <select className={`${input} !w-auto`} value={key} onChange={(e) => setNewKey(e.target.value)}>
            {available.map((k) => <option key={k} value={k}>{FEATURE_META[k].label}</option>)}
          </select>
          {key === "CUSTOM"
            ? <input className={`${input} flex-1 min-w-[140px]`} placeholder="Feature text" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} />
            : <input type="number" min="0" className={`${input} !w-40`} placeholder="Limit (blank = unlimited)" value={newLimit} onChange={(e) => setNewLimit(e.target.value)} />}
          <button onClick={addFeature} className={`${btn} bg-zinc-100 text-zinc-700 hover:bg-zinc-200`}><Plus size={13} /> Add</button>
        </div>
      </div>
    </div>
  );
}

function FeatureRow({ planId, f, run }: { planId: string; f: Feature; run: (fn: () => Promise<unknown>, ok: string) => Promise<void> }) {
  const [limit, setLimit] = useState(f.limit === null ? "" : String(f.limit));
  const url = `/api/admin/plans/${planId}/features/${f.id}`;
  const metered = f.key !== "CUSTOM";
  return (
    <li className="flex items-center gap-2 px-3 py-2 text-sm">
      <input type="checkbox" checked={f.enabled} title="Enabled"
        onChange={(e) => run(() => api(url, "PATCH", { enabled: e.target.checked }), "Updated")} />
      <span className="flex-1 text-zinc-800">{f.label}</span>
      {metered && (
        <>
          <input type="number" min="0" placeholder="8" value={limit} onChange={(e) => setLimit(e.target.value)}
            className="w-20 px-2 py-1 text-xs border border-zinc-200 rounded-lg" />
          <button className={`${btn} bg-zinc-100 hover:bg-zinc-200`}
            onClick={() => run(() => api(url, "PATCH", { limit: limit === "" ? null : Number(limit) }), "Limit saved")}>Set</button>
        </>
      )}
      <button onClick={() => run(() => api(url, "DELETE"), "Feature removed")} className="text-red-500 hover:text-red-700" title="Remove">
        <Trash size={14} />
      </button>
    </li>
  );
}
