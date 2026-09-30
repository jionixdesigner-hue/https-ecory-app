import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { BDT, CATEGORIES } from "@/lib/store";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "অ্যাডমিন প্যানেল — ইকোরি" },
      { name: "description", content: "ইকোরি স্টোর পরিচালনা।" },
      { property: "og:title", content: "অ্যাডমিন প্যানেল — ইকোরি" },
      { property: "og:description", content: "ইকোরি স্টোর পরিচালনা।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

type Field = { key: string; label: string; type?: "text" | "textarea" | "number" | "select" | "bool"; options?: string[] };
type TableName = "products" | "posts" | "reviews" | "doctors" | "certifications";
const CONFIG: Record<TableName, { label: string; title: string; fields: Field[] }> = {
  products: {
    label: "প্রোডাক্ট", title: "name_bn",
    fields: [
      { key: "name_bn", label: "নাম (বাংলা)" }, { key: "name_en", label: "নাম (English)" },
      { key: "price", label: "দাম", type: "number" }, { key: "old_price", label: "আগের দাম", type: "number" },
      { key: "image", label: "ছবির লিংক" }, { key: "category", label: "ক্যাটাগরি", type: "select", options: CATEGORIES.map((c) => c.key) },
      { key: "desc_bn", label: "বিবরণ (বাংলা)", type: "textarea" }, { key: "desc_en", label: "বিবরণ (English)", type: "textarea" },
      { key: "benefits_bn", label: "উপকারিতা (বাংলা)", type: "textarea" }, { key: "benefits_en", label: "Benefits (English)", type: "textarea" },
      { key: "usage_bn", label: "খাওয়ার/ব্যবহারের নিয়ম (বাংলা)", type: "textarea" }, { key: "usage_en", label: "Usage (English)", type: "textarea" },
      { key: "caution_bn", label: "সতর্কতা (বাংলা)", type: "textarea" }, { key: "caution_en", label: "Caution (English)", type: "textarea" },
      { key: "source_url", label: "তথ্যসূত্র লিংক" },
      { key: "sort", label: "ক্রম", type: "number" }, { key: "active", label: "সক্রিয়", type: "bool" },
    ],
  },
  posts: {
    label: "টিপস/আর্টিকেল", title: "title_bn",
    fields: [
      { key: "kind", label: "ধরন", type: "select", options: ["tip", "article"] },
      { key: "title_bn", label: "শিরোনাম (বাংলা)" }, { key: "title_en", label: "শিরোনাম (English)" },
      { key: "body_bn", label: "লেখা (বাংলা)", type: "textarea" }, { key: "body_en", label: "লেখা (English)", type: "textarea" },
      { key: "image", label: "ছবির লিংক" },
    ],
  },
  reviews: {
    label: "রিভিউ", title: "text_bn",
    fields: [
      { key: "media_type", label: "ধরন", type: "select", options: ["image", "video"] },
      { key: "media_url", label: "ছবি/ভিডিও লিংক (YouTube/Facebook চলবে)" },
      { key: "name", label: "গ্রাহকের নাম" }, { key: "text_bn", label: "মন্তব্য", type: "textarea" },
      { key: "product_id", label: "প্রোডাক্ট ID (ঐচ্ছিক)" }, { key: "source_url", label: "সোর্স লিংক" },
      { key: "aspect", label: "ভিডিও অনুপাত (16/9, 9/16, 4/3)" },
      { key: "sort", label: "ক্রম", type: "number" }, { key: "hidden", label: "লুকানো", type: "bool" },
    ],
  },
  doctors: {
    label: "ডাক্তার", title: "name",
    fields: [
      { key: "name", label: "নাম" }, { key: "degree", label: "ডিগ্রি" },
      { key: "specialty_bn", label: "বিশেষজ্ঞতা (বাংলা)" }, { key: "specialty_en", label: "বিশেষজ্ঞতা (English)" },
      { key: "experience", label: "অভিজ্ঞতা" }, { key: "schedule", label: "সময়" },
      { key: "phone", label: "ফোন" }, { key: "whatsapp", label: "WhatsApp (8801...)" }, { key: "photo", label: "ছবির লিংক" },
    ],
  },
  certifications: {
    label: "সার্টিফিকেট", title: "title",
    fields: [{ key: "title", label: "নাম" }, { key: "issuer", label: "প্রদানকারী" }, { key: "cert_no", label: "নম্বর" }, { key: "image", label: "ছবির লিংক" }],
  },
};

const input = "w-full rounded-xl border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";

function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) return setIsAdmin(false);
    supabase.from("user_roles").select("role").eq("user_id", session.user.id).eq("role", "admin").then(({ data }) => setIsAdmin(!!data?.length));
  }, [session]);

  if (!ready) return null;
  if (!session) return <Login />;
  if (!isAdmin)
    return (
      <div className="p-8 text-center">
        <p>এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই।</p>
        <button className="mt-4 underline" onClick={() => supabase.auth.signOut()}>লগআউট</button>
      </div>
    );
  return <Panel />;
}

function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const go = async () => {
    const r = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password: pw })
      : await supabase.auth.signUp({ email, password: pw, options: { emailRedirectTo: `${window.location.origin}/admin` } });
    if (r.error) toast.error(r.error.message);
    else if (mode === "up") toast.success("ইমেইলে পাঠানো লিংকে ক্লিক করে কনফার্ম করুন");
  };
  return (
    <div className="mx-auto mt-16 max-w-sm space-y-3 rounded-3xl bg-card p-6 shadow-soft">
      <h1 className="text-xl font-extrabold">অ্যাডমিন {mode === "in" ? "লগইন" : "সাইন আপ"}</h1>
      <input className={input} placeholder="ইমেইল" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className={input} type="password" placeholder="পাসওয়ার্ড" value={pw} onChange={(e) => setPw(e.target.value)} />
      <button onClick={go} className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground">{mode === "in" ? "লগইন" : "সাইন আপ"}</button>
      <button onClick={() => setMode(mode === "in" ? "up" : "in")} className="w-full text-sm text-muted-foreground">
        {mode === "in" ? "নতুন অ্যাকাউন্ট খুলুন" : "লগইন করুন"}
      </button>
    </div>
  );
}

type Tab = "orders" | "settings" | TableName;
function Panel() {
  const [tab, setTab] = useState<Tab>("orders");
  const tabs: [Tab, string][] = [["orders", "অর্ডার"], ["settings", "ব্যানার ও নম্বর"], ...(Object.keys(CONFIG) as TableName[]).map((k) => [k, CONFIG[k].label] as [Tab, string])];
  return (
    <div className="mx-auto max-w-5xl p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">ইকোরি অ্যাডমিন</h1>
        <div className="flex gap-3 text-sm">
          <Link to="/" className="underline">অ্যাপ দেখুন</Link>
          <button onClick={() => supabase.auth.signOut()} className="underline">লগআউট</button>
        </div>
      </div>
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? "bg-primary text-primary-foreground" : "bg-card shadow-pill"}`}>{l}</button>
        ))}
      </div>
      <div className="mt-5">
        {tab === "orders" ? <Orders /> : tab === "settings" ? <Settings /> : <Crud key={tab} table={tab} />}
      </div>
    </div>
  );
}

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const PAY: Record<string, string> = { cod: "COD", bkash: "বিকাশ", nagad: "নগদ", online: "অনলাইন" };
function Orders() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => (await supabase.from("orders").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["admin-orders"] });
  };
  if (!data.length) return <p className="text-muted-foreground">এখনো কোনো অর্ডার নেই।</p>;
  return (
    <div className="space-y-3">
      {data.map((o) => (
        <div key={o.id} className="rounded-2xl bg-card p-4 shadow-pill text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold">{o.code} · {new Date(o.created_at).toLocaleString("bn-BD")}</p>
            <select className={`${input} w-auto`} value={o.status} onChange={(e) => setStatus(o.id, e.target.value)}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <p className="mt-1">{o.customer_name} · <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a></p>
          <p className="text-muted-foreground">{o.address} ({o.area === "dhaka" ? "ঢাকা" : "ঢাকার বাইরে"})</p>
          <p className="mt-1">{(o.items as { name: string; qty: number }[]).map((i) => `${i.name} × ${i.qty}`).join(", ")}</p>
          <p className="mt-1 font-semibold">{PAY[o.payment_method]}{o.trx_id ? ` · TrxID: ${o.trx_id}` : ""} · মোট {BDT(o.total)}</p>
          {o.note && <p className="text-muted-foreground">নোট: {o.note}</p>}
        </div>
      ))}
    </div>
  );
}

const SETTINGS_FIELDS: Field[] = [
  { key: "banner_title_bn", label: "ব্যানার শিরোনাম (বাংলা)" }, { key: "banner_title_en", label: "ব্যানার শিরোনাম (English)" },
  { key: "banner_sub_bn", label: "ব্যানার ট্যাগ (বাংলা)" }, { key: "banner_sub_en", label: "ব্যানার ট্যাগ (English)" },
  { key: "banner_image", label: "ব্যানার ছবির লিংক" }, { key: "support_phone", label: "সাপোর্ট কল নম্বর" },
  { key: "whatsapp", label: "WhatsApp নম্বর (8801...)" }, { key: "bkash", label: "বিকাশ নম্বর" }, { key: "nagad", label: "নগদ নম্বর" },
];
function Settings() {
  const qc = useQueryClient();
  const [v, setV] = useState<Record<string, unknown> | null>(null);
  useEffect(() => { supabase.from("site_settings").select("*").eq("id", 1).maybeSingle().then(({ data }) => setV(data ?? { id: 1 })); }, []);
  if (!v) return null;
  const save = async () => {
    const { error } = await supabase.from("site_settings").upsert({ ...(v as object), id: 1 } as never);
    if (error) toast.error(error.message); else { toast.success("সেভ হয়েছে"); qc.invalidateQueries({ queryKey: ["settings"] }); }
  };
  return <Form fields={SETTINGS_FIELDS} value={v} onChange={setV} onSave={save} />;
}

function Form({ fields, value, onChange, onSave, onCancel }: { fields: Field[]; value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void; onSave: () => void; onCancel?: () => void }) {
  return (
    <div className="grid gap-3 rounded-2xl bg-card p-4 shadow-pill sm:grid-cols-2">
      {fields.map((f) => (
        <label key={f.key} className={`text-xs font-semibold ${f.type === "textarea" ? "sm:col-span-2" : ""}`}>
          {f.label}
          {f.type === "textarea" ? (
            <textarea rows={4} className={`${input} mt-1`} value={(value[f.key] as string) ?? ""} onChange={(e) => onChange({ ...value, [f.key]: e.target.value })} />
          ) : f.type === "select" ? (
            <select className={`${input} mt-1`} value={(value[f.key] as string) ?? f.options![0]} onChange={(e) => onChange({ ...value, [f.key]: e.target.value })}>
              {f.options!.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : f.type === "bool" ? (
            <input type="checkbox" className="ml-2" checked={value[f.key] !== false} onChange={(e) => onChange({ ...value, [f.key]: e.target.checked })} />
          ) : (
            <input type={f.type === "number" ? "number" : "text"} className={`${input} mt-1`} value={(value[f.key] as string | number) ?? ""}
              onChange={(e) => onChange({ ...value, [f.key]: f.type === "number" ? (e.target.value === "" ? null : Number(e.target.value)) : e.target.value })} />
          )}
        </label>
      ))}
      <div className="flex gap-2 sm:col-span-2">
        <button onClick={onSave} className="rounded-full bg-primary px-5 py-2 font-semibold text-primary-foreground">সেভ</button>
        {onCancel && <button onClick={onCancel} className="rounded-full bg-muted px-5 py-2">বাতিল</button>}
      </div>
    </div>
  );
}

function Crud({ table }: { table: TableName }) {
  const cfg = CONFIG[table];
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const { data = [] } = useQuery({
    queryKey: ["admin", table],
    queryFn: async () => ((await supabase.from(table).select("*").order("created_at", { ascending: false })).data ?? []) as Record<string, unknown>[],
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin", table] }); qc.invalidateQueries({ queryKey: [table] }); };
  const save = async () => {
    const { id, created_at, ...rest } = edit!;
    void created_at;
    const q = id ? supabase.from(table).update(rest as never).eq("id", id as string) : supabase.from(table).insert(rest as never);
    const { error } = await q;
    if (error) { toast.error(error.message); return; }
    toast.success("সেভ হয়েছে"); setEdit(null); refresh();
  };
  const del = async (id: string) => {
    if (!confirm("মুছে ফেলবেন?")) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) toast.error(error.message); else refresh();
  };
  if (edit) return <Form fields={cfg.fields} value={edit} onChange={setEdit} onSave={save} onCancel={() => setEdit(null)} />;
  return (
    <div className="space-y-2">
      <button onClick={() => setEdit({})} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-background">+ নতুন {cfg.label}</button>
      {data.map((r) => (
        <div key={r["id"] as string} className="flex items-center justify-between gap-3 rounded-2xl bg-card p-3 shadow-pill">
          <span className="min-w-0 truncate text-sm font-semibold">{(r[cfg.title] as string) || (r["media_url"] as string) || "—"}</span>
          <span className="flex shrink-0 gap-2 text-sm">
            <button onClick={() => setEdit(r)} className="underline">এডিট</button>
            <button onClick={() => del(r["id"] as string)} className="text-destructive underline">মুছুন</button>
          </span>
        </div>
      ))}
    </div>
  );
}
