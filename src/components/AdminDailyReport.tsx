import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AlertTriangle, ArrowRight, Bell, CalendarClock, CheckCircle2, ExternalLink, Info, Package, RefreshCw, ShieldAlert, ShoppingBag, Stethoscope, UserPlus, Users, Wallet, Wrench } from "lucide-react";
import { setAdminIntent } from "@/lib/admin-intent";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@/lib/query";
import { EmptyRow, KpiCard, Panel, Pill, SegTabs, bn, taka, type Tone } from "./AdminDataUi";

/** Full dashboard with live charts (Claude artifact), kept as a secondary link. */
const FULL_REPORT_URL = "https://claude.ai/artifact/JmukqLYHHAS2bGsREJqQFv";

type Level = "high" | "medium" | "low" | "info";
type Finding = { no: number; level: Level; title: string; area: string; affected: string; fix: string };
type Check = { id: string; group: "store" | "tech"; item: string; state: "ok" | "warn" | "bad"; detail: string };
type Report = {
  report_date: string;
  status: "ok" | "warn" | "urgent";
  summary: string;
  body: string;
  findings: Finding[];
  checks: Check[];
  updated_at: string;
};

const LEVEL: Record<Level, { bn: string; tone: Tone }> = {
  high: { bn: "জরুরি", tone: "red" },
  medium: { bn: "গুরুত্বপূর্ণ", tone: "amber" },
  low: { bn: "ছোট", tone: "blue" },
  info: { bn: "তথ্য", tone: "gray" },
};
const STATE: Record<Check["state"], { bn: string; tone: Tone }> = {
  ok: { bn: "ঠিক আছে", tone: "green" },
  warn: { bn: "সতর্কতা", tone: "amber" },
  bad: { bn: "সমস্যা", tone: "red" },
};
const HEAD: Record<Report["status"], { bn: string; tone: Tone }> = {
  ok: { bn: "সব ঠিক আছে", tone: "green" },
  warn: { bn: "কিছু সমস্যা আছে", tone: "amber" },
  urgent: { bn: "জরুরি সমস্যা আছে", tone: "red" },
};

const day = (d: string, long = false) =>
  new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: long ? "long" : "short",
    ...(long ? { year: "numeric", weekday: "long" } : {}),
  }).format(new Date(`${d}T00:00:00+06:00`));
/** Admin pages a problem can point to, matched from the words in its "where" line (then its title). */
const SECTIONS: { tab: string; label: string; test: RegExp }[] = [
  { tab: "orders", label: "অর্ডারে যান", test: /অর্ডার|orders?\b/i },
  { tab: "spin_portal", label: "স্পিন পোর্টালে যান", test: /স্পিন|spin/i },
  { tab: "reviews", label: "রিভিউতে যান", test: /রিভিউ|review/i },
  { tab: "customers", label: "গ্রাহকে যান", test: /কাস্টমার|গ্রাহক|customers?\b/i },
  { tab: "notifications", label: "নোটিফিকেশনে যান", test: /নোটিফিকেশন|notification_messages/i },
  { tab: "settings", label: "SMS সেটিংসে যান", test: /SMS|customer_communication/i },
  { tab: "doctors", label: "ডাক্তারে যান", test: /ডাক্তার|doctor/i },
  { tab: "promos", label: "প্রোমো কোডে যান", test: /প্রোমো|promo/i },
  { tab: "banners", label: "ব্যানারে যান", test: /ব্যানার|banner/i },
  { tab: "categories", label: "ক্যাটাগরিতে যান", test: /ক্যাটাগরি|categor/i },
  { tab: "certifications", label: "সার্টিফিকেটে যান", test: /সার্টিফিকেট|BSTI|certif/i },
  { tab: "products", label: "প্রোডাক্টে যান", test: /প্রোডাক্ট|পণ্য|product/i },
];
const CODE = /EC\d{10}/g;
function sectionsFor(f: Finding) {
  // The "where" line decides; the title is used only when the "where" line names no admin page.
  const byArea = SECTIONS.filter((x) => x.test.test(f.area));
  const list = byArea.length ? byArea : SECTIONS.filter((x) => x.test.test(f.title));
  return list.slice(0, 2);
}
function orderCodesFor(f: Finding) {
  return [...new Set(`${f.title} ${f.affected} ${f.fix}`.match(CODE) ?? [])].slice(0, 3);
}

const todayDhaka = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());

export function AdminDailyReport({ go }: { go?: (tab: string) => void }) {
  const db = supabase as unknown as SupabaseClient;
  const list = useQuery({
    queryKey: ["daily-reports"],
    refetchInterval: 5 * 60 * 1000,
    queryFn: async () => {
      const r = await db
        .from("app_daily_reports")
        .select("report_date,status,summary,body,findings,checks,updated_at")
        .order("report_date", { ascending: false })
        .limit(14);
      if (r.error) throw r.error;
      return (r.data ?? []) as Report[];
    },
  });
  const reports = list.data ?? [];
  const [date, setDate] = useState<string | null>(null);
  const [level, setLevel] = useState<"all" | Level>("all");
  useEffect(() => {
    if (!date && reports[0]) setDate(reports[0].report_date);
  }, [date, reports]);
  const r = reports.find((x) => x.report_date === date) ?? reports[0];

  if (list.isLoading) return <div className="eca-page"><EmptyRow text="রিপোর্ট লোড হচ্ছে…" /></div>;
  if (list.isError) return <div className="eca-page"><EmptyRow text="রিপোর্ট লোড হয়নি। একটু পরে আবার চেষ্টা করুন।" /></div>;
  if (!r) return <div className="eca-page"><EmptyRow text="এখনো কোনো রিপোর্ট আসেনি। প্রতিদিন সকাল ১০:১৫-এর চেকের পর এখানে দেখাবে।" /></div>;

  const findings = r.findings ?? [];
  const checks = r.checks ?? [];
  const count = (l: Level) => findings.filter((f) => f.level === l).length;
  const shown = level === "all" ? findings : findings.filter((f) => f.level === level);
  const head = HEAD[r.status] ?? HEAD.warn;
  const late = r.report_date !== todayDhaka();
  const HeadIcon = r.status === "ok" ? CheckCircle2 : r.status === "urgent" ? ShieldAlert : AlertTriangle;

  return (
    <div className="eca-page">
      <div className="eca-toolbar">
        <div className="eca-ranges" role="group" aria-label="রিপোর্টের তারিখ">
          {reports.slice(0, 7).map((x) => (
            <button
              key={x.report_date}
              type="button"
              aria-pressed={x.report_date === r.report_date}
              className={x.report_date === r.report_date ? "is-active" : undefined}
              onClick={() => setDate(x.report_date)}
            >
              <i className={`eca-dot eca-tone-${(HEAD[x.status] ?? HEAD.warn).tone}`} aria-hidden="true" /> {day(x.report_date)}
            </button>
          ))}
        </div>
        <div className="eca-view-actions">
          <button type="button" className="eca-btn eca-btn-ghost" disabled={list.isFetching} onClick={() => void list.refetch()}>
            <RefreshCw size={15} /> রিফ্রেশ
          </button>
          <a className="eca-btn eca-btn-ghost" href={FULL_REPORT_URL} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={15} /> চার্টসহ পুরো রিপোর্ট
          </a>
        </div>
      </div>

      <section className={`eca-report-head eca-tone-${head.tone}`}>
        <span className="eca-report-icon"><HeadIcon size={26} /></span>
        <div>
          <p className="eca-report-date">{day(r.report_date, true)} · সকালের চেক</p>
          <h2>{head.bn}</h2>
          <p>{r.summary}</p>
          {late && <p className="eca-report-late">আজকের রিপোর্ট এখনো আসেনি, শেষ রিপোর্ট দেখাচ্ছে। প্রতিদিন সকাল ১০:১৫-এর পর আসে।</p>}
        </div>
      </section>

      <div className="eca-kpis">
        <KpiCard label="জরুরি" tone="red" icon={<ShieldAlert size={18} />} value={bn(count("high"))} note="আজই দেখা দরকার" />
        <KpiCard label="গুরুত্বপূর্ণ" tone="amber" icon={<AlertTriangle size={18} />} value={bn(count("medium"))} note="এই সপ্তাহে ঠিক করা ভালো" />
        <KpiCard label="ছোট ও তথ্য" tone="blue" icon={<Info size={18} />} value={bn(count("low") + count("info"))} note="সময় পেলে" />
        <KpiCard
          label="চেক ঠিক আছে"
          tone="green"
          icon={<CheckCircle2 size={18} />}
          value={`${bn(checks.filter((c) => c.state === "ok").length)}/${bn(checks.length)}`}
          note="স্টোর ও টেকনিক্যাল"
        />
      </div>

      <div className="eca-card">
        <div className="eca-card-head">
          <SegTabs
            label="সমস্যার মাত্রা"
            value={level}
            onChange={setLevel}
            items={[
              { key: "all", label: "সব সমস্যা", count: findings.length },
              { key: "high", label: "জরুরি", count: count("high"), tone: "red" },
              { key: "medium", label: "গুরুত্বপূর্ণ", count: count("medium"), tone: "amber" },
              { key: "low", label: "ছোট", count: count("low"), tone: "blue" },
              { key: "info", label: "তথ্য", count: count("info"), tone: "gray" },
            ]}
          />
        </div>
        <div className="eca-table" role="table" aria-label="সমস্যার তালিকা">
          <div className="eca-tr eca-th eca-find-grid" role="row">
            <span role="columnheader">নং</span>
            <span role="columnheader">মাত্রা</span>
            <span role="columnheader">সমস্যা</span>
            <span role="columnheader">কতজন / কোথায় প্রভাব</span>
            <span role="columnheader">প্রস্তাবিত সমাধান</span>
          </div>
          {!shown.length && <EmptyRow text={findings.length ? "এই মাত্রায় কোনো সমস্যা নেই।" : "এদিন কোনো সমস্যা পাওয়া যায়নি।"} />}
          {shown.map((f) => (
            <div key={f.no} role="row" className="eca-tr eca-find-grid eca-static">
              <span role="cell" className="eca-find-no">{bn(f.no)}</span>
              <span role="cell"><Pill tone={LEVEL[f.level]?.tone ?? "gray"}>{LEVEL[f.level]?.bn ?? f.level}</Pill></span>
              <span role="cell" className="eca-cell-main">
                <strong>{f.title}</strong>
                <small>{f.area}</small>
              </span>
              <span role="cell" className="eca-find-text">{f.affected}</span>
              <span role="cell" className="eca-find-text eca-find-fix">
                <span><Wrench size={14} aria-hidden="true" /> {f.fix}</span>
                {go && (sectionsFor(f).length > 0 || orderCodesFor(f).length > 0) && (
                  <span className="eca-go-row">
                    {sectionsFor(f).map((x) => (
                      <button key={x.tab} type="button" className="eca-go" onClick={() => go(x.tab)}>
                        {x.label} <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    ))}
                    {orderCodesFor(f).map((code) => (
                      <button
                        key={code}
                        type="button"
                        className="eca-go eca-go-code"
                        title={`${code} অর্ডারটি খুলুন`}
                        onClick={() => {
                          setAdminIntent({ orderCode: code });
                          go("orders");
                        }}
                      >
                        {code} খুলুন
                      </button>
                    ))}
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
        <p className="eca-report-foot">কোনটা ঠিক করতে হবে, Claude-কে সমস্যার নম্বর লিখে জানান। আপনি না বলা পর্যন্ত কিছু বদলানো হয় না।</p>
      </div>

      <LiveBusiness {...(go ? { go } : {})} />
      <div className="eca-view-grid eca-check-grid">
        {(["store", "tech"] as const).map((g) => (
          <Panel key={g} title={g === "store" ? "প্লে স্টোর ও অ্যাপ" : "টেকনিক্যাল অবস্থা"}>
            <ul className="eca-checks">
              {checks.filter((c) => c.group === g).map((c) => (
                <li key={c.id}>
                  <i className={`eca-dot eca-tone-${STATE[c.state]?.tone ?? "gray"}`} aria-hidden="true" />
                  <div>
                    <strong>{c.item}</strong>
                    <span>{c.detail}</span>
                  </div>
                  <Pill tone={STATE[c.state]?.tone ?? "gray"}>{STATE[c.state]?.bn ?? c.state}</Pill>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>

      {r.body && (
        <Panel title="সারসংক্ষেপ">
          <p className="eca-report-body">{r.body}</p>
        </Panel>
      )}
    </div>
  );
}

/** One-line strip for the dashboard: today's status and how many problems, opens the report page. */
export function DailyReportStrip({ onOpen }: { onOpen: () => void }) {
  const db = supabase as unknown as SupabaseClient;
  const q = useQuery({
    queryKey: ["daily-report-latest"],
    refetchInterval: 5 * 60 * 1000,
    queryFn: async () => {
      const r = await db
        .from("app_daily_reports")
        .select("report_date,status,summary,findings")
        .order("report_date", { ascending: false })
        .limit(1);
      if (r.error) throw r.error;
      return ((r.data ?? [])[0] ?? null) as Pick<Report, "report_date" | "status" | "summary" | "findings"> | null;
    },
  });
  const r = q.data;
  if (!r) return null;
  const head = HEAD[r.status] ?? HEAD.warn;
  const high = (r.findings ?? []).filter((f) => f.level === "high").length;
  const total = (r.findings ?? []).length;
  const Icon = r.status === "ok" ? CheckCircle2 : r.status === "urgent" ? ShieldAlert : AlertTriangle;
  return (
    <div className="eca-page">
      <button type="button" className={`eca-report-strip eca-tone-${head.tone}`} onClick={onOpen}>
        <span className="eca-report-icon"><Icon size={22} /></span>
        <span className="eca-report-strip-text">
          <strong>দৈনিক অ্যাপ রিপোর্ট · {day(r.report_date)} — {head.bn}</strong>
          <small>{total ? `${bn(total)}টা বিষয়${high ? `, ${bn(high)}টা জরুরি` : ""}। ` : ""}{r.summary}</small>
        </span>
        <span className="eca-btn eca-btn-primary">রিপোর্ট দেখুন</span>
      </button>
    </div>
  );
}

/* ---------------- live business numbers (same as the chart dashboard) ---------------- */
type Live = {
  kpi: Record<string, number | boolean | null>;
  trend: { day: string; orders: number; signups: number; bookings: number }[];
  pending: { code: string; order_date: string; age_days: number; payment_method: string; total: number; status: string }[];
  at: string;
};
const PAY: Record<string, string> = { cod: "ক্যাশ অন ডেলিভারি", bkash: "বিকাশ", nagad: "নগদ", online: "অনলাইন" };
const ORDER_STATE: Record<string, { bn: string; tone: Tone }> = {
  pending: { bn: "অপেক্ষমাণ", tone: "amber" },
  confirmed: { bn: "নিশ্চিত", tone: "blue" },
  shipped: { bn: "পাঠানো হয়েছে", tone: "violet" },
};
const SERIES = [
  { key: "orders", label: "অর্ডার", unit: "টা", color: "#10594F" },
  { key: "signups", label: "নতুন সাইন-আপ", unit: " জন", color: "#86BF3C" },
  { key: "bookings", label: "ডাক্তার বুকিং", unit: "টা", color: "#B7791F" },
] as const;

function MiniBars({ data, field, color, unit }: { data: Live["trend"]; field: "orders" | "signups" | "bookings"; color: string; unit: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d[field]));
  const w = 300, h = 64, gap = 2, bw = (w - gap * (data.length - 1)) / data.length;
  const pick = hover ?? data.length - 1;
  const p = data[pick];
  return (
    <div className="eca-mini">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="শেষ ৩০ দিনের হিসাব" onMouseLeave={() => setHover(null)}>
        {data.map((d, i) => {
          const bh = d[field] ? Math.max(3, (d[field] / max) * (h - 4)) : 1.5;
          return (
            <rect
              key={d.day}
              x={i * (bw + gap)}
              y={h - bh}
              width={bw}
              height={bh}
              rx={1.5}
              fill={d[field] ? color : "#dfe7e2"}
              opacity={hover === null || hover === i ? 1 : 0.45}
              onMouseEnter={() => setHover(i)}
              onTouchStart={() => setHover(i)}
            />
          );
        })}
      </svg>
      {p && <small>{day(p.day)}: <b>{bn(p[field])}{unit}</b></small>}
    </div>
  );
}

function LiveBusiness({ go }: { go?: ((tab: string) => void) | undefined }) {
  const db = supabase as unknown as SupabaseClient;
  const q = useQuery({
    queryKey: ["daily-report-live"],
    refetchInterval: 60 * 1000,
    queryFn: async () => {
      const r = await db.rpc("admin_report_live");
      if (r.error) throw r.error;
      return r.data as unknown as Live;
    },
  });
  if (q.isLoading) return <Panel title="আজকের ব্যবসা · লাইভ"><EmptyRow text="লাইভ সংখ্যা লোড হচ্ছে…" /></Panel>;
  if (q.isError || !q.data) return <Panel title="আজকের ব্যবসা · লাইভ"><EmptyRow text="লাইভ সংখ্যা লোড হয়নি। একটু পরে রিফ্রেশ করুন।" /></Panel>;
  const { kpi, trend, pending } = q.data;
  const n = (k: string) => Number(kpi[k] ?? 0);
  const days = kpi["days_since_last_order"] == null ? null : n("days_since_last_order");
  const sum = (f: "orders" | "signups" | "bookings") => trend.reduce((a, d) => a + d[f], 0);
  return (
    <>
      <Panel title="আজকের ব্যবসা · লাইভ" action={<span className="eca-live-note">ডাটাবেস থেকে সরাসরি, প্রতি মিনিটে নতুন</span>}>
        <div className="eca-kpis eca-live-kpis">
          <KpiCard label="নতুন অর্ডার · ২৪ ঘণ্টা" tone={n("orders_24h") ? "green" : "amber"} icon={<ShoppingBag size={18} />} value={bn(n("orders_24h"))} note={`আগের ২৪ ঘণ্টা: ${bn(n("orders_prev_24h"))}`} />
          <KpiCard label="অর্ডার · ৭ দিন" tone="blue" icon={<Wallet size={18} />} value={bn(n("orders_7d"))} note={`বিক্রি ${taka(n("revenue_7d"))}`} />
          <KpiCard label="শেষ অর্ডারের পর" tone={days == null ? "gray" : days > 7 ? "red" : days > 2 ? "amber" : "green"} icon={<CalendarClock size={18} />} value={days == null ? "—" : `${bn(days)} দিন`} note={`মোট ${bn(n("orders_all"))}টা · ${taka(n("revenue_all"))}`} />
          <KpiCard label="৪৮ ঘণ্টার বেশি pending" tone={n("pending_over_48h") ? "red" : "green"} icon={<AlertTriangle size={18} />} value={bn(n("pending_over_48h"))} note={`বিকাশ যাচাই বাকি: ${bn(n("bkash_unverified"))}`} />
          <KpiCard label="নতুন সাইন-আপ · ২৪ ঘণ্টা" tone="violet" icon={<UserPlus size={18} />} value={bn(n("signups_24h"))} note={`৭ দিনে ${bn(n("signups_7d"))} জন`} />
          <KpiCard label="মোট গ্রাহক অ্যাকাউন্ট" tone="gray" icon={<Users size={18} />} value={bn(n("users_all"))} note="অ্যাপ + ওয়েবসাইট" />
          <KpiCard label="ডাক্তার বুকিং · ২৪ ঘণ্টা" tone={n("bookings_waiting") ? "amber" : "gray"} icon={<Stethoscope size={18} />} value={bn(n("bookings_24h"))} note={`কনফার্ম/পেমেন্ট বাকি: ${bn(n("bookings_waiting"))}`} />
          <KpiCard label="চালু প্রোডাক্ট" tone={n("products_out_of_stock") ? "amber" : "gray"} icon={<Package size={18} />} value={bn(n("products_active"))} note={`স্টক শেষ ${bn(n("products_out_of_stock"))}`} />
          <KpiCard label="নোটিফিকেশন চালু ফোন" tone={kpi["daily_notifications_on"] ? "green" : "red"} icon={<Bell size={18} />} value={bn(n("push_devices"))} note={kpi["daily_notifications_on"] ? `সাজানো মেসেজ ${bn(n("notifications_scheduled"))}টা` : "রোজকার নোটিফিকেশন বন্ধ"} />
        </div>
      </Panel>
      <Panel title="শেষ ৩০ দিন" action={<span className="eca-live-note">বারে আঙুল বা মাউস রাখলে সংখ্যা দেখাবে</span>}>
        <div className="eca-minis">
          {SERIES.map((x) => (
            <div key={x.key}>
              <div className="eca-mini-h">
                <span><i style={{ background: x.color }} />{x.label}</span>
                <span>৩০ দিনে <b>{bn(sum(x.key))}</b>{x.unit}</span>
              </div>
              <MiniBars data={trend} field={x.key} color={x.color} unit={x.unit} />
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="অপেক্ষমাণ অর্ডার" action={<span className="eca-live-note">pending / নিশ্চিত / পাঠানো · গ্রাহকের তথ্য দেখানো হয় না</span>}>
        {!pending.length ? (
          <EmptyRow text="এখন কোনো অর্ডার অপেক্ষায় নেই।" />
        ) : (
          <div className="eca-table" role="table" aria-label="অপেক্ষমাণ অর্ডার">
            <div className="eca-tr eca-th eca-pend-grid" role="row">
              <span role="columnheader">অর্ডার কোড</span>
              <span role="columnheader">তারিখ</span>
              <span role="columnheader">কত দিন</span>
              <span role="columnheader">পেমেন্ট</span>
              <span role="columnheader">টাকা</span>
              <span role="columnheader">অবস্থা</span>
            </div>
            {pending.map((o) => (
              <button
                key={o.code}
                type="button"
                role="row"
                className="eca-tr eca-pend-grid"
                disabled={!go}
                onClick={() => {
                  setAdminIntent({ orderCode: o.code });
                  go?.("orders");
                }}
              >
                <span role="cell"><strong>{o.code}</strong></span>
                <span role="cell">{day(o.order_date)}</span>
                <span role="cell">{bn(o.age_days)} দিন</span>
                <span role="cell">{PAY[o.payment_method] ?? o.payment_method}</span>
                <span role="cell">{taka(o.total)}</span>
                <span role="cell"><Pill tone={ORDER_STATE[o.status]?.tone ?? "gray"}>{ORDER_STATE[o.status]?.bn ?? o.status}</Pill></span>
              </button>
            ))}
          </div>
        )}
      </Panel>
    </>
  );
}

/** Colour of the latest report, for the pinned sidebar button. */
export function DailyReportDot() {
  const db = supabase as unknown as SupabaseClient;
  const q = useQuery({
    queryKey: ["daily-report-latest-status"],
    refetchInterval: 5 * 60 * 1000,
    queryFn: async () => {
      const r = await db.from("app_daily_reports").select("status").order("report_date", { ascending: false }).limit(1);
      if (r.error) throw r.error;
      return ((r.data ?? [])[0]?.status ?? null) as Report["status"] | null;
    },
  });
  if (!q.data) return null;
  const head = HEAD[q.data] ?? HEAD.warn;
  return <i className={`eca-dot eca-tone-${head.tone} admin-report-dot`} title={head.bn} aria-label={head.bn} />;
}
