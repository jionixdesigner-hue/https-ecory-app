import { AdminDateHint } from "@/components/AdminDateHint";
import { AdminEditor } from "./AdminEditor";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@/lib/query";
import { uiClient } from "@/lib/presentation";
import { BDT } from "@/lib/store";
import { toast } from "sonner";
import { BadgeCheck, Plus, Search, ShoppingBag, TicketPercent } from "lucide-react";
import { EmptyRow, KpiCard, Pill, SegTabs, bn } from "./AdminDataUi";
type Promo = {
  id: string;
  code: string;
  discount_type: string;
  value: number;
  min_subtotal: number;
  max_discount: number | null;
  enabled: boolean;
  expires_at: string | null;
  max_uses: number | null;
  used_count: number;
};
const blank = {
  code: "",
  discount_type: "fixed",
  value: "",
  min_subtotal: "0",
  max_discount: "",
  enabled: true,
  expires_at: "",
  max_uses: "",
};
export function AdminPromoCodes() {
  const qc = useQueryClient();
  const [id, setId] = useState<string | null>(null);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const q = useQuery({
    queryKey: ["admin-promos"],
    queryFn: async () => {
      const r = await uiClient
        .from("promo_codes")
        .select("*")
        .order("created_at", { ascending: false });
      if (r.error) throw r.error;
      return r.data as Promo[];
    },
  });
  const input = "mt-1 w-full rounded-lg border bg-white p-2 text-sm";
  const reset = () => {
    setId(null);
    setForm(blank);
    setEditing(false);
  };
  const save = async () => {
    const code = form.code.trim().toUpperCase();
    const value = Number(form.value),
      min = Number(form.min_subtotal);
    const cap = form.max_discount ? Number(form.max_discount) : null;
    const limit = form.max_uses ? Number(form.max_uses) : null;
    if (
      !/^[A-Z0-9_-]{3,32}$/.test(code) ||
      !Number.isInteger(value) ||
      value <= 0 ||
      (form.discount_type === "percent" && value > 100) ||
      !Number.isInteger(min) ||
      min < 0 ||
      (cap !== null && (!Number.isInteger(cap) || cap <= 0)) ||
      (limit !== null && (!Number.isInteger(limit) || limit <= 0))
    )
      return void toast.error("সঠিক কোড ও ছাড়ের মান দিন");
    setBusy(true);
    try {
      const row = {
        code,
        discount_type: form.discount_type,
        value,
        min_subtotal: min,
        max_discount: cap,
        enabled: form.enabled,
        expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
        max_uses: limit,
      };
      const r = id
        ? await uiClient.from("promo_codes").update(row).eq("id", id)
        : await uiClient.from("promo_codes").insert(row);
      if (r.error) throw r.error;
      await qc.invalidateQueries({ queryKey: ["admin-promos"] });
      reset();
      toast.success("প্রোমো কোড সেভ হয়েছে");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const edit = (p: Promo) => {
    setId(p.id);
    setForm({
      code: p.code,
      discount_type: p.discount_type,
      value: String(p.value),
      min_subtotal: String(p.min_subtotal),
      max_discount: p.max_discount == null ? "" : String(p.max_discount),
      enabled: p.enabled,
      max_uses: p.max_uses == null ? "" : String(p.max_uses),
      expires_at: p.expires_at
        ? new Date(
            new Date(p.expires_at).getTime() - new Date(p.expires_at).getTimezoneOffset() * 60000,
          )
            .toISOString()
            .slice(0, 16)
        : "",
    });
    setEditing(true);
  };
  const [tab, setTab] = useState<"all" | "on" | "off" | "expired">("all");
  const [search, setSearch] = useState("");
  const now = Date.now();
  const isExpired = (p: Promo) => !!p.expires_at && new Date(p.expires_at).getTime() < now;
  const all = q.data ?? [];
  const shown = all.filter((p) => {
    if (search && !p.code.includes(search.trim().toUpperCase())) return false;
    if (tab === "on") return p.enabled && !isExpired(p);
    if (tab === "off") return !p.enabled;
    if (tab === "expired") return isExpired(p);
    return true;
  });
  const toggle = async (p: Promo) => {
    const r = await uiClient.from("promo_codes").update({ enabled: !p.enabled }).eq("id", p.id);
    if (r.error) return void toast.error(r.error.message);
    toast.success(p.enabled ? `${p.code} বন্ধ হয়েছে` : `${p.code} চালু হয়েছে`);
    void qc.invalidateQueries({ queryKey: ["admin-promos"] });
  };
  return (
    <section className="space-y-4">
      {q.isError ? (
        <p role="alert">প্রোমো সেটিংস লোড হয়নি। Promo SQL চালানো হয়েছে কি না দেখুন।</p>
      ) : null}
      {editing && (
        <AdminEditor
          backLabel="প্রোমো কোড তালিকা"
          title={id ? "কুপন সম্পাদনা" : "নতুন কুপন"}
          onBack={() => {
            if (!busy) reset();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              প্রোমো কোড
              <input
                className={input}
                value={form.code}
                placeholder="ECORY10"
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              />
            </label>
            <label className="text-sm">
              ছাড়ের ধরন
              <select
                className={input}
                value={form.discount_type}
                onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
              >
                <option value="fixed">নির্দিষ্ট টাকা</option>
                <option value="percent">শতাংশ (%)</option>
              </select>
            </label>
            {(
              [
                ["value", form.discount_type === "percent" ? "ছাড় (%)" : "ছাড় (৳)"],
                ["min_subtotal", "ন্যূনতম পণ্যের মোট দাম (৳)"],
                ["max_discount", "সর্বোচ্চ ছাড় (৳)—ঐচ্ছিক"],
                ["max_uses", "মোট ব্যবহারের সীমা—ঐচ্ছিক"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="text-sm">
                {label}
                <input
                  data-admin-translation-field={typeof key === "string" ? key : undefined}
                  type="number"
                  min={key === "min_subtotal" ? 0 : 1}
                  className={input}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                />
              </label>
            ))}
            <label className="text-sm">
              মেয়াদ শেষ—ঐচ্ছিক (স্থানীয় সময়)
              <input
                type="datetime-local"
                className={input}
                value={form.expires_at}
                onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
              />
              <AdminDateHint value={form.expires_at} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
              />
              চালু রাখুন
            </label>
            <div className="flex gap-3 sm:col-span-2">
              <button
                disabled={busy}
                onClick={() => void save()}
                className="rounded-lg bg-primary px-4 py-2"
              >
                সেভ করুন
              </button>
              <button disabled={busy} onClick={reset}>
                বাতিল
              </button>
            </div>
          </div>
        </AdminEditor>
      )}
      {!editing && (
        <div className="eca-page">
          <div className="eca-toolbar">
            <p className="eca-muted" style={{ margin: 0 }}>
              প্রোডাক্ট ও অফার দুই চেকআউটেই কাজ করে। ছাড় শুধু পণ্যের দামে, ডেলিভারি চার্জে নয়।
            </p>
            <button
              type="button"
              data-admin-open
              className="eca-btn eca-btn-primary"
              onClick={() => {
                reset();
                setEditing(true);
              }}
            >
              <Plus size={15} /> নতুন কুপন
            </button>
          </div>
          <div className="eca-kpis">
            <KpiCard label="মোট কুপন" tone="blue" icon={<TicketPercent size={18} />} value={bn(all.length)} note="সব সময়ের" />
            <KpiCard label="চালু আছে" tone="green" icon={<BadgeCheck size={18} />} value={bn(all.filter((p) => p.enabled && !isExpired(p)).length)} note="এখন ব্যবহার করা যায়" />
            <KpiCard label="মোট ব্যবহার" tone="violet" icon={<ShoppingBag size={18} />} value={bn(all.reduce((n, p) => n + p.used_count, 0))} note="কুপন দিয়ে হওয়া অর্ডার" />
          </div>
          <div className="eca-card">
            <div className="eca-card-head">
              <SegTabs
                label="কুপনের অবস্থা"
                value={tab}
                onChange={setTab}
                items={[
                  { key: "all", label: "সব", count: all.length },
                  { key: "on", label: "চালু", count: all.filter((p) => p.enabled && !isExpired(p)).length, tone: "green" },
                  { key: "off", label: "বন্ধ", count: all.filter((p) => !p.enabled).length, tone: "gray" },
                  { key: "expired", label: "মেয়াদ শেষ", count: all.filter(isExpired).length, tone: "red" },
                ]}
              />
              <div className="eca-filters">
                <label className="eca-search">
                  <Search size={16} aria-hidden="true" />
                  <input type="search" value={search} placeholder="কুপন কোড খুঁজুন" aria-label="কুপন খুঁজুন" onChange={(e) => setSearch(e.target.value)} />
                </label>
              </div>
            </div>
            <div className="eca-table" role="table" aria-label="কুপন তালিকা">
              <div className="eca-tr eca-th eca-coupon-grid" role="row">
                <span role="columnheader">কোড</span>
                <span role="columnheader">ছাড়</span>
                <span role="columnheader">ব্যবহার</span>
                <span role="columnheader">মেয়াদ</span>
                <span role="columnheader">চালু</span>
                <span role="columnheader" />
              </div>
              {q.isLoading && <EmptyRow text="লোড হচ্ছে…" />}
              {q.isError && <EmptyRow text="কুপন লোড হয়নি। একটু পরে আবার চেষ্টা করুন।" />}
              {!q.isLoading && !q.isError && !shown.length && (
                <EmptyRow text={all.length ? "এই ফিল্টারে কোনো কুপন নেই।" : "এখনো কোনো কুপন নেই। \"নতুন কুপন\" চেপে বানান।"} />
              )}
              {shown.map((p) => {
                const pct = p.max_uses ? Math.min(100, Math.round((p.used_count / p.max_uses) * 100)) : null;
                return (
                  <div key={p.id} role="row" className="eca-tr eca-coupon-grid" onClick={(e) => {
                    if (!(e.target instanceof Element) || !e.target.closest("button, input, label")) edit(p);
                  }}>
                    <span role="cell" className="eca-cell-main">
                      <strong className="eca-code">{p.code}</strong>
                      <small>ন্যূনতম কেনা {BDT(p.min_subtotal)}</small>
                    </span>
                    <span role="cell" className="eca-cell-main">
                      <strong>{p.discount_type === "percent" ? `${bn(p.value)}%` : BDT(p.value)}</strong>
                      <small>{p.discount_type === "percent" && p.max_discount ? `সর্বোচ্চ ${BDT(p.max_discount)}` : p.discount_type === "percent" ? "শতাংশ ছাড়" : "নির্দিষ্ট টাকা"}</small>
                    </span>
                    <span role="cell" className="eca-cell-main">
                      <strong>{bn(p.used_count)}{p.max_uses ? ` / ${bn(p.max_uses)}` : ""}</strong>
                      {pct !== null ? <span className="eca-meter"><i style={{ width: `${pct}%` }} /></span> : <small>সীমা নেই</small>}
                    </span>
                    <span role="cell" className="eca-cell-main">
                      {p.expires_at ? (
                        <>
                          <strong>{new Date(p.expires_at).toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" })}</strong>
                          {isExpired(p) ? <Pill tone="red">মেয়াদ শেষ</Pill> : <small>পর্যন্ত চলবে</small>}
                        </>
                      ) : (
                        <small>মেয়াদ নেই</small>
                      )}
                    </span>
                    <span role="cell">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={p.enabled}
                        aria-label={`${p.code} চালু`}
                        className={`eca-switch${p.enabled ? " is-on" : ""}`}
                        onClick={() => void toggle(p)}
                      >
                        <i />
                      </button>
                    </span>
                    <span role="cell" className="eca-actions">
                      <button type="button" className="eca-btn eca-btn-ghost" onClick={() => edit(p)}>এডিট</button>
                      <button
                        type="button"
                        className="eca-btn eca-btn-danger"
                        onClick={async () => {
                          if (!confirm(`${p.code} কুপনটি মুছবেন? মুছলে আর ফেরানো যাবে না।`)) return;
                          const r = await uiClient.from("promo_codes").delete().eq("id", p.id);
                          if (r.error) toast.error(r.error.message);
                          else void qc.invalidateQueries({ queryKey: ["admin-promos"] });
                        }}
                      >
                        মুছুন
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
