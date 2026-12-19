import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Copy,
  Download,
  RefreshCw,
  ArrowUpRight,
  MessageCircle,
  PencilLine,
  Phone,
  Search,
  ShoppingBag,
  Timer,
  Wallet,
  X,
} from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useQuery } from "@/lib/query";
import { useAppBack } from "@/lib/app-back";
import { takeAdminIntent } from "@/lib/admin-intent";
import { usePersisted } from "@/lib/admin-persist";
import { AdminDateHint } from "@/components/AdminDateHint";
import { EmptyRow, Field, KpiCard, Pager, Panel, Pill, SegTabs, bn, taka, type Tone, Crumbs, Totals } from "./AdminDataUi";

type Order = Tables<"orders">;
type Item = { id?: string; name: string; qty: number; price: number; variant?: string; image?: string };
type BkashDetail = { order_code: string; id: string; trx_id: string; amount: number };

export const ORDER_STATUS: { key: string; bn: string; tone: Tone }[] = [
  { key: "pending", bn: "নতুন", tone: "amber" },
  { key: "confirmed", bn: "কনফার্মড", tone: "blue" },
  { key: "shipped", bn: "কুরিয়ারে", tone: "violet" },
  { key: "delivered", bn: "ডেলিভারড", tone: "green" },
  { key: "cancelled", bn: "ক্যানসেল", tone: "red" },
];
const statusOf = (key: string) => ORDER_STATUS.find((s) => s.key === key) ?? { key, bn: key, tone: "gray" as Tone };
const PAY_BN: Record<string, string> = { cod: "ক্যাশ অন ডেলিভারি", bkash: "বিকাশ", nagad: "নগদ", online: "অনলাইন" };
const PAY_SHORT: Record<string, string> = { cod: "COD", bkash: "বিকাশ", nagad: "নগদ", online: "অনলাইন" };

/* Bangladesh time has no daylight saving, so a day starts at 00:00 UTC+6. */
const DHAKA = 6 * 3600e3;
const dayStart = (offsetDays = 0) => {
  const now = new Date(Date.now() + DHAKA);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offsetDays) - DHAKA);
};
const monthStart = (offsetMonths = 0) => {
  const now = new Date(Date.now() + DHAKA);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offsetMonths, 1) - DHAKA);
};
const fromDateInput = (v: string, endOfDay = false) => {
  const [y, m, d] = v.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + (endOfDay ? 1 : 0)) - DHAKA);
};
type Range = "all" | "today" | "yesterday" | "7d" | "30d" | "month" | "lastmonth" | "custom";
const RANGES: { key: Range; bn: string }[] = [
  { key: "all", bn: "সব" },
  { key: "today", bn: "আজ" },
  { key: "yesterday", bn: "গতকাল" },
  { key: "7d", bn: "৭ দিন" },
  { key: "30d", bn: "৩০ দিন" },
  { key: "month", bn: "এই মাস" },
  { key: "lastmonth", bn: "গত মাস" },
];
function rangeBounds(range: Range, from: string, to: string): [Date | null, Date | null] {
  switch (range) {
    case "today": return [dayStart(0), null];
    case "yesterday": return [dayStart(-1), dayStart(0)];
    case "7d": return [dayStart(-6), null];
    case "30d": return [dayStart(-29), null];
    case "month": return [monthStart(0), null];
    case "lastmonth": return [monthStart(-1), monthStart(0)];
    case "custom": return [from ? fromDateInput(from) : null, to ? fromDateInput(to, true) : null];
    default: return [null, null];
  }
}
const when = (iso: string, withYear = false) =>
  new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
const ago = (iso: string) => {
  const h = (Date.now() - new Date(iso).getTime()) / 3600e3;
  if (h < 1) return "এক ঘণ্টার কম";
  if (h < 24) return `${bn(Math.floor(h))} ঘণ্টা`;
  return `${bn(Math.floor(h / 24))} দিন`;
};
const items = (o: Order) => (Array.isArray(o.items) ? (o.items as unknown as Item[]) : []);
const cleanSearch = (q: string) => q.replace(/[^\p{L}\p{M}\p{N}\s+-]/gu, "").trim();

/** Applies the shared date, search and payment filters to an orders query. */
function filtered<Q extends { gte: Function; lt: Function; or: Function; eq: Function }>(
  q: Q,
  bounds: [Date | null, Date | null],
  search: string,
  pay: string,
  area = "all",
): Q {
  let r = q;
  if (bounds[0]) r = r.gte("created_at", bounds[0].toISOString());
  if (bounds[1]) r = r.lt("created_at", bounds[1].toISOString());
  const s = cleanSearch(search);
  if (s) r = r.or(`code.ilike.%${s}%,phone.ilike.%${s}%,customer_name.ilike.%${s}%`);
  if (pay !== "all") r = r.eq("payment_method", pay);
  if (area !== "all") r = r.eq("area", area);
  return r;
}

const confirmStatus = (codes: string[], next: string, current?: string) =>
  window.confirm(
    `${codes.length > 1 ? `${bn(codes.length)}টা অর্ডার` : codes[0]} "${statusOf(next).bn}" করবেন?` +
      (current ? `\nএখন: ${statusOf(current).bn}` : "") +
      (next === "cancelled" ? "\nক্যানসেল করলে অর্ডারটি আর ডেলিভারির তালিকায় থাকবে না।" : ""),
  );

export function AdminOrders({ banner }: { banner?: ReactNode }) {
  const [openId, setOpenId] = usePersisted<string | null>("orders:open", null);
  useAppBack(() => setOpenId(null), !!openId, 20, "অর্ডার তালিকা");
  // Opened from the daily report with one order code: go straight to that order.
  useEffect(() => {
    const code = takeAdminIntent()?.orderCode;
    if (!code) return;
    void supabase
      .from("orders")
      .select("id")
      .eq("code", code)
      .limit(1)
      .then(({ data }) => {
        const id = data?.[0]?.id;
        if (id) setOpenId(id);
        else toast.error(`${code} অর্ডারটি পাওয়া যায়নি`);
      });
  }, []);
  if (openId) return <OrderView id={openId} onBack={() => setOpenId(null)} />;
  return <OrderList onOpen={setOpenId} banner={banner} />;
}

function OrderList({ onOpen, banner }: { onOpen: (id: string) => void; banner?: ReactNode }) {
  const qc = useQueryClient();
  const [range, setRange] = useState<Range>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [tab, setTab] = useState("all");
  const [pay, setPay] = useState("all");
  const [area, setArea] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(25);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const bounds = rangeBounds(range, from, to);
  const boundsKey = bounds.map((b) => b?.toISOString() ?? "").join("|");
  useEffect(() => { setPage(0); setPicked(new Set()); }, [boundsKey, tab, pay, area, search, perPage]);

  const counts = useQuery({
    queryKey: ["ao-counts", boundsKey, search, pay, area],
    refetchInterval: 30000,
    queryFn: async () => {
      const keys = ["all", ...ORDER_STATUS.map((s) => s.key)];
      const res = await Promise.all(
        keys.map((k) => {
          let q = filtered(supabase.from("orders").select("id", { count: "exact", head: true }), bounds, search, pay, area);
          if (k !== "all") q = q.eq("status", k);
          return q;
        }),
      );
      const bad = res.find((r) => r.error);
      if (bad?.error) throw bad.error;
      return Object.fromEntries(keys.map((k, i) => [k, res[i]!.count ?? 0])) as Record<string, number>;
    },
  });

  const list = useQuery({
    queryKey: ["ao-list", boundsKey, tab, search, pay, area, page, perPage],
    refetchInterval: 15000,
    queryFn: async () => {
      let q = filtered(supabase.from("orders").select("*", { count: "exact" }), bounds, search, pay, area);
      if (tab !== "all") q = q.eq("status", tab);
      const r = await q.order("created_at", { ascending: false }).order("id").range(page * perPage, (page + 1) * perPage - 1);
      if (r.error) throw r.error;
      return { rows: r.data as Order[], total: r.count ?? 0 };
    },
  });
  const rows = list.data?.rows ?? [];

  const phones = useMemo(() => [...new Set(rows.map((o) => o.phone))], [rows]);
  const history = useQuery({
    queryKey: ["ao-history", phones],
    enabled: phones.length > 0,
    queryFn: async () => {
      const r = await supabase.from("orders").select("phone,status").in("phone", phones).limit(5000);
      if (r.error) throw r.error;
      const c: Record<string, { all: number; delivered: number; cancelled: number }> = {};
      for (const o of r.data ?? []) {
        const x = (c[o.phone] ??= { all: 0, delivered: 0, cancelled: 0 });
        x.all += 1;
        if (o.status === "delivered") x.delivered += 1;
        if (o.status === "cancelled") x.cancelled += 1;
      }
      return c;
    },
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["ao-list"] });
    void qc.invalidateQueries({ queryKey: ["ao-counts"] });
  };

  async function setStatus(ids: string[], next: string) {
    const codes = rows.filter((o) => ids.includes(o.id)).map((o) => o.code);
    const current = ids.length === 1 ? rows.find((o) => o.id === ids[0])?.status : undefined;
    if (!ids.length || !confirmStatus(codes, next, current)) return false;
    setBulkBusy(true);
    const { error } = await supabase.from("orders").update({ status: next }).in("id", ids);
    setBulkBusy(false);
    if (error) {
      toast.error("স্ট্যাটাস বদলানো যায়নি: " + error.message);
      return false;
    }
    toast.success(`${bn(ids.length)}টা অর্ডার "${statusOf(next).bn}" হয়েছে`);
    setPicked(new Set());
    refresh();
    return true;
  }

  async function exportFile(kind: "csv" | "xls") {
    let data: Order[] = rows.filter((o) => picked.has(o.id));
    if (!data.length) {
      let q = filtered(supabase.from("orders").select("*"), bounds, search, pay, area);
      if (tab !== "all") q = q.eq("status", tab);
      const r = await q.order("created_at", { ascending: false }).limit(5000);
      if (r.error) return void toast.error(r.error.message);
      data = r.data as Order[];
    }
    const head = ["অর্ডার", "সময়", "নাম", "মোবাইল", "ঠিকানা", "এলাকা", "প্রোডাক্ট", "সাবটোটাল", "ডেলিভারি", "ছাড়", "মোট", "পেমেন্ট", "পেমেন্টের অবস্থা", "স্ট্যাটাস", "ট্র্যাকিং", "নোট"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = data.map((o) =>
      [
        o.code, when(o.created_at, true), o.customer_name, o.phone, o.address, o.area === "dhaka" ? "ঢাকা" : "ঢাকার বাইরে",
        items(o).map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ""} x${i.qty}`).join("; "),
        o.subtotal, o.delivery_fee, o.discount_amount ?? 0, o.total, PAY_SHORT[o.payment_method] ?? o.payment_method,
        o.payment_status === "paid" ? "পরিশোধিত" : "বাকি", statusOf(o.status).bn, o.tracking, o.note,
      ].map(esc).join(","),
    );
    const stamp = new Date().toISOString().slice(0, 10);
    let blob: Blob;
    if (kind === "xls") {
      // An HTML table saved as .xls opens directly in Excel with Bangla intact.
      const cell = (v: unknown) => `<td>${String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</td>`;
      const rowsHtml = data.map((o) =>
        `<tr>${[o.code, when(o.created_at, true), o.customer_name, o.phone, o.address, o.area === "dhaka" ? "ঢাকা" : "ঢাকার বাইরে",
          items(o).map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ""} x${i.qty}`).join("; "),
          o.subtotal, o.delivery_fee, o.discount_amount ?? 0, o.total, PAY_SHORT[o.payment_method] ?? o.payment_method,
          o.payment_status === "paid" ? "পরিশোধিত" : "বাকি", statusOf(o.status).bn, o.tracking, o.note].map(cell).join("")}</tr>`);
      blob = new Blob([`<html><head><meta charset="utf-8"></head><body><table><tr>${head.map((x) => `<th>${x}</th>`).join("")}</tr>${rowsHtml.join("")}</table></body></html>`], { type: "application/vnd.ms-excel;charset=utf-8" });
    } else {
      blob = new Blob(["\ufeff" + [head.map(esc).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ecory-orders-${stamp}.${kind}`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const allPicked = rows.length > 0 && rows.every((o) => picked.has(o.id));
  const [bulkTo, setBulkTo] = useState("");
  const copy = (t: string) => { void navigator.clipboard?.writeText(t); toast.success("কপি হয়েছে"); };
  const TAB_ORDER = [...ORDER_STATUS.map((x) => ({ key: x.key, label: x.bn, tone: x.tone as Tone })), { key: "all", label: "সব", tone: "gray" as Tone }];

  return (
    <div className="eca-page eca-of">
      <div className="eca-of-top">
        <form
          role="search"
          className="eca-of-search"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(searchText);
          }}
        >
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={searchText}
            placeholder="অর্ডার, মোবাইল বা নাম খুঁজুন"
            aria-label="অর্ডার খুঁজুন"
            onChange={(e) => {
              setSearchText(e.target.value);
              if (!e.target.value) setSearch("");
            }}
          />
        </form>
        <select className="eca-of-store" value={area} onChange={(e) => setArea(e.target.value)} aria-label="এলাকা">
          <option value="all">সব এলাকা</option>
          <option value="dhaka">ঢাকার ভেতরে</option>
          <option value="outside">ঢাকার বাইরে</option>
        </select>
        <div className="eca-of-top-right">
          <span className="eca-of-live"><i aria-hidden="true" /> প্রতি ১৫ সেকেন্ডে আপডেট</span>
          <button type="button" className="eca-of-sync" disabled={list.isFetching} onClick={() => refresh()}>
            <RefreshCw size={15} className={list.isFetching ? "is-spin" : undefined} /> রিফ্রেশ
          </button>
        </div>
      </div>

      <nav className="eca-of-tabs" aria-label="স্ট্যাটাস">
        {TAB_ORDER.map((t) => (
          <button key={t.key} type="button" aria-pressed={tab === t.key} className={tab === t.key ? "is-active" : undefined} onClick={() => setTab(t.key)}>
            {t.label}
            <b className={`eca-of-count eca-tone-${t.tone}`}>{counts.data ? bn(counts.data[t.key] ?? 0) : "…"}</b>
          </button>
        ))}
      </nav>

      <div className="eca-of-filters">
        <label className={`eca-of-chip${range !== "all" ? " is-on" : ""}`}>
          <CalendarDays size={14} aria-hidden="true" />
          <span>তৈরি:</span>
          <select value={range} onChange={(e) => setRange(e.target.value as Range)} aria-label="তৈরির সময়">
            <option value="all">যেকোনো সময়</option>
            {RANGES.filter((r) => r.key !== "all").map((r) => <option key={r.key} value={r.key}>{r.bn}</option>)}
            <option value="custom">তারিখ বাছুন…</option>
          </select>
        </label>
        <label className={`eca-of-chip${pay !== "all" ? " is-on" : ""}`}>
          <span>পেমেন্ট:</span>
          <select value={pay} onChange={(e) => setPay(e.target.value)} aria-label="পেমেন্ট">
            <option value="all">সব</option>
            <option value="cod">COD</option>
            <option value="bkash">বিকাশ</option>
          </select>
        </label>
        {range === "custom" && (
          <span className="eca-of-dates">
            <input type="date" value={from} aria-label="থেকে" onChange={(e) => setFrom(e.target.value)} />
            <i aria-hidden="true">→</i>
            <input type="date" value={to} aria-label="পর্যন্ত" onChange={(e) => setTo(e.target.value)} />
            <AdminDateHint value={from} />
          </span>
        )}
        {(range !== "all" || pay !== "all" || area !== "all" || search) && (
          <button type="button" className="eca-of-clear" onClick={() => { setRange("all"); setPay("all"); setArea("all"); setSearch(""); setSearchText(""); }}>
            <X size={14} /> ফিল্টার মুছুন
          </button>
        )}
        <div className="eca-of-dl eca-of-dl-right" role="group" aria-label="ডাউনলোড">
          <span><Download size={15} aria-hidden="true" /> ডাউনলোড{picked.size ? ` (${bn(picked.size)})` : ""}</span>
          <button type="button" onClick={() => void exportFile("csv")}>CSV</button>
          <button type="button" className="is-excel" onClick={() => void exportFile("xls")}>Excel</button>
        </div>
      </div>

      {banner}

      <div className="eca-of-bulk" role="region" aria-label="একসাথে একাধিক কাজ">
        <span className="eca-of-bulk-label">নির্বাচিত → <b>{bn(picked.size)}</b></span>
        <select value={bulkTo} onChange={(e) => setBulkTo(e.target.value)} aria-label="নতুন স্ট্যাটাস" disabled={bulkBusy}>
          <option value="">স্ট্যাটাস বাছুন…</option>
          {ORDER_STATUS.map((x) => <option key={x.key} value={x.key}>{x.bn}</option>)}
        </select>
        <button
          type="button"
          className="eca-of-bulk-btn"
          disabled={!picked.size || !bulkTo || bulkBusy}
          onClick={() => void setStatus([...picked], bulkTo).then((ok) => ok && setBulkTo(""))}
        >
          বাল্ক আপডেট
        </button>
        {picked.size > 0 && (
          <button type="button" className="eca-of-clear" onClick={() => setPicked(new Set())}>
            <X size={14} /> বাতিল
          </button>
        )}
        <label className="eca-of-all">
          <input
            type="checkbox"
            checked={allPicked}
            onChange={() => setPicked(allPicked ? new Set() : new Set(rows.map((o) => o.id)))}
          />
          সব
        </label>
      </div>

      <div className="eca-of-table" role="table" aria-label="অর্ডার তালিকা">
        <div className="eca-of-row eca-of-head" role="row">
          <span role="columnheader" />
          <span role="columnheader">তৈরি</span>
          <span role="columnheader">কাস্টমার</span>
          <span role="columnheader">নোট</span>
          <span role="columnheader">অর্ডার আইটেম</span>
          <span role="columnheader">সাফল্যের হার</span>
          <span role="columnheader">পেমেন্ট</span>
          <span role="columnheader" className="eca-right">COD</span>
          <span role="columnheader" className="eca-right">অ্যাকশন</span>
        </div>
        {list.isLoading && <EmptyRow text="লোড হচ্ছে…" />}
        {list.isError && <EmptyRow text="অর্ডার লোড হয়নি। একটু পরে আবার চেষ্টা করুন।" />}
        {!list.isLoading && !list.isError && !rows.length && (
          <EmptyRow text={search ? "এই খোঁজে কোনো অর্ডার পাওয়া যায়নি।" : "এই ফিল্টারে কোনো অর্ডার নেই।"} />
        )}
        {rows.map((o) => {
          const its = items(o);
          const h = history.data?.[o.phone];
          const others = Math.max(0, (h?.all ?? 1) - 1);
          const finished = (h?.delivered ?? 0) + (h?.cancelled ?? 0);
          const rate = finished ? Math.round(((h?.delivered ?? 0) / finished) * 100) : null;
          const st = statusOf(o.status);
          const due = o.payment_status === "paid" ? Math.max(0, o.total - (o.paid_amount ?? o.total)) : o.total;
          const wa = `https://wa.me/88${o.phone.replace(/\D/g, "").replace(/^88/, "")}`;
          return (
            <div
              key={o.id}
              role="row"
              className={`eca-of-row${picked.has(o.id) ? " is-picked" : ""}`}
              onClick={(e) => {
                if (!(e.target instanceof Element) || !e.target.closest("a, button, select, input, label")) onOpen(o.id);
              }}
            >
              <span role="cell" className="eca-of-check">
                <input
                  type="checkbox"
                  aria-label={`${o.code} নির্বাচন`}
                  checked={picked.has(o.id)}
                  onChange={() => {
                    const n = new Set(picked);
                    if (n.has(o.id)) n.delete(o.id);
                    else n.add(o.id);
                    setPicked(n);
                  }}
                />
              </span>
              <span role="cell" className="eca-of-created">
                <strong>{when(o.created_at)}</strong>
                <small>ID: {o.code}</small>
                <Pill tone={st.tone}>{st.bn}</Pill>
              </span>
              <span role="cell" className="eca-of-customer">
                <span className="eca-of-phone">
                  <a href={`tel:${o.phone}`}>{o.phone}</a>
                  <button type="button" aria-label="মোবাইল কপি" onClick={() => copy(o.phone)}><Copy size={13} /></button>
                  <a className="eca-of-wa" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={12} aria-hidden="true" /> WhatsApp</a>
                </span>
                <strong>{o.customer_name}</strong>
                <small className="eca-of-addr">{o.address}</small>
                {others > 0 && (
                  <button type="button" className="eca-of-more" onClick={() => { setSearchText(o.phone); setSearch(o.phone); setTab("all"); }}>
                    আরও {bn(others)}টা অর্ডার →
                  </button>
                )}
              </span>
              <span role="cell" className="eca-of-note">
                <small>{ago(o.created_at)} আগে</small>
                <span>{o.note ? `“${o.note}”` : "—"}</span>
                {o.tracking && <small className="eca-of-track">ট্র্যাকিং: {o.tracking}</small>}
              </span>
              <span role="cell" className="eca-of-items">
                {its.slice(0, 2).map((i, n) => (
                  <span className="eca-of-item" key={n}>
                    {i.image ? <img src={i.image} alt="" loading="lazy" /> : <i className="eca-of-thumb" aria-hidden="true" />}
                    <span>
                      <strong>{i.name}</strong>
                      <small>{i.variant ? `${i.variant} · ` : ""}{taka(i.price)}</small>
                    </span>
                    <em>{bn(i.qty)}x</em>
                  </span>
                ))}
                {its.length > 2 && <small className="eca-of-more-items">আরও {bn(its.length - 2)}টা আইটেম</small>}
              </span>
              <span role="cell" className="eca-of-rate">
                {rate === null ? (
                  <span className="eca-of-new">{others ? "চলমান অর্ডার" : "নতুন কাস্টমার"}</span>
                ) : (
                  <>
                    <svg viewBox="0 0 36 36" className={`eca-of-ring ${rate >= 70 ? "is-good" : rate >= 40 ? "is-mid" : "is-bad"}`} aria-hidden="true">
                      <circle cx="18" cy="18" r="15" />
                      <circle cx="18" cy="18" r="15" style={{ strokeDasharray: `${(rate / 100) * 94.25} 94.25` }} />
                    </svg>
                    <span>
                      <b className={rate >= 70 ? "is-good" : rate >= 40 ? "is-mid" : "is-bad"}>সাফল্য: {bn(rate)}%</b>
                      <small>অর্ডার: {bn(h?.delivered ?? 0)}/{bn(h?.all ?? 0)}</small>
                      {rate < 50 && finished >= 2 && <em className="eca-of-risky">ঝুঁকিপূর্ণ</em>}
                    </span>
                  </>
                )}
              </span>
              <span role="cell" className="eca-of-pay">
                <span className="eca-of-tag">{PAY_SHORT[o.payment_method] ?? o.payment_method}{o.payment_status === "paid" ? " · পরিশোধিত" : o.payment_method === "cod" ? "" : " · যাচাই বাকি"}</span>
                <strong>{o.area === "dhaka" ? "ঢাকা" : "ঢাকার বাইরে"}</strong>
                <small>{o.user_id ? "অ্যাকাউন্ট থেকে" : "গেস্ট অর্ডার"}</small>
              </span>
              <span role="cell" className="eca-of-cod">
                <strong>{taka(due)}</strong>
                {due !== o.total && <small>মোট {taka(o.total)}</small>}
              </span>
              <span role="cell" className="eca-of-act">
                <button type="button" onClick={() => onOpen(o.id)}>দেখুন <ArrowUpRight size={14} aria-hidden="true" /></button>
              </span>
            </div>
          );
        })}
      </div>
      <Pager page={page} perPage={perPage} total={list.data?.total ?? 0} onPage={setPage} onPerPage={setPerPage} />
    </div>
  );
}

function OrderView({ id, onBack }: { id: string; onBack: () => void }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["ao-order", id],
    refetchInterval: 20000,
    queryFn: async () => {
      const r = await supabase.from("orders").select("*").eq("id", id).single();
      if (r.error) throw r.error;
      return r.data as Order;
    },
  });
  const o = q.data;
  const events = useQuery({
    queryKey: ["ao-events", id],
    queryFn: async () => {
      const r = await supabase.from("order_events").select("status,occurred_at").eq("order_id", id).order("occurred_at");
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const past = useQuery({
    queryKey: ["ao-past", o?.phone],
    enabled: !!o?.phone,
    queryFn: async () => {
      const r = await supabase.from("orders").select("code,status,total,created_at").eq("phone", o!.phone).neq("id", id).order("created_at", { ascending: false }).limit(10);
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const bkash = useQuery({
    queryKey: ["ao-bkash", o?.code],
    enabled: !!o && o.payment_method === "bkash" && o.payment_status !== "paid",
    queryFn: async (): Promise<BkashDetail | null> => {
      const { data, error } = await (supabase as unknown as SupabaseClient).rpc("admin_order_bkash_details", { p_codes: [o!.code] });
      if (error) throw error;
      return (data as BkashDetail[] | null)?.[0] ?? null;
    },
  });
  const [tracking, setTracking] = useState("");
  useEffect(() => { setTracking(o?.tracking ?? ""); }, [o?.tracking]);
  const [busy, setBusy] = useState(false);

  const reload = () => {
    void qc.invalidateQueries({ queryKey: ["ao-order", id] });
    void qc.invalidateQueries({ queryKey: ["ao-events", id] });
    void qc.invalidateQueries({ queryKey: ["ao-list"] });
    void qc.invalidateQueries({ queryKey: ["ao-counts"] });
  };
  async function patch(change: Partial<Order>, ok: string) {
    setBusy(true);
    const { error } = await supabase.from("orders").update(change).eq("id", id);
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success(ok);
    reload();
  }
  async function verify(p: BkashDetail) {
    if (!window.confirm(`বিকাশ মার্চেন্ট ড্যাশবোর্ডে TrxID ${p.trx_id} আর ${taka(p.amount)} মিলেছে?`)) return;
    setBusy(true);
    const { error } = await (supabase as unknown as SupabaseClient).rpc("approve_shop_bkash_checkout", { p_id: p.id, p_trx: p.trx_id });
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success("পেমেন্ট যাচাই হয়েছে");
    void qc.invalidateQueries({ queryKey: ["ao-bkash"] });
    reload();
  }

  if (q.isLoading) return <div className="eca-page"><EmptyRow text="লোড হচ্ছে…" /></div>;
  if (!o) return (
    <div className="eca-page">
      <button type="button" className="eca-back" onClick={onBack}><ArrowLeft size={16} /> অর্ডার তালিকা</button>
      <EmptyRow text="অর্ডারটি পাওয়া যায়নি।" />
    </div>
  );
  const its = items(o);
  const st = statusOf(o.status);
  const due = o.payment_status === "paid" ? 0 : o.total;

  const copy = (t: string) => { void navigator.clipboard?.writeText(t); toast.success("কপি হয়েছে"); };

  return (
    <div className="eca-page">
      <Crumbs back="অর্ডার" onBack={onBack} items={[o.code, "দেখুন"]} />
      <header className="eca-view-bar">
        <h2 className="eca-view-h">{o.code} <span>দেখুন</span></h2>
        <div className="eca-view-actions">
          <button type="button" className="eca-btn eca-btn-ghost" onClick={() => copy(o.code)}><Copy size={15} /> কোড কপি</button>
          <a className="eca-btn eca-btn-ghost" href={`tel:${o.phone}`}><Phone size={15} /> কল করুন</a>
          <StatusMenu
            value={o.status}
            disabled={busy}
            onPick={(next) => {
              if (!confirmStatus([o.code], next, o.status)) return;
              void patch({ status: next }, `স্ট্যাটাস "${statusOf(next).bn}" হয়েছে`);
            }}
          />
        </div>
      </header>

      <div className="eca-view-grid">
        <div className="eca-view-main">
          <Panel title="কাস্টমার">
            <div className="eca-fields">
              <Field label="নাম"><strong className="eca-value-lg">{o.customer_name}</strong></Field>
              <Field label="মোবাইল">
                <a className="eca-phone eca-phone-strong" href={`tel:${o.phone}`}>{o.phone}</a>
                <button type="button" className="eca-icon-btn" aria-label="মোবাইল কপি" onClick={() => copy(o.phone)}><Copy size={14} /></button>
              </Field>
              <Field label="ঠিকানা" wide>{o.address}</Field>
              <Field label="কাস্টমারের নোট" wide>{o.note || "—"}</Field>
            </div>
          </Panel>

          <Panel title="প্রোডাক্ট" action={<span className="eca-muted">{bn(its.length)}টা আইটেম</span>}>
            <div className="eca-items-box">
              <div className="eca-item eca-item-head">
                <span>প্রোডাক্ট</span><span>প্যাকেজ</span><span>পরিমাণ</span><span>দাম</span>
              </div>
              {its.map((i, n) => (
                <div className="eca-item" key={n}>
                  <span className="eca-item-name">
                    {i.image ? <img src={i.image} alt="" /> : <i className="eca-item-ph" />}
                    {i.name}
                  </span>
                  <span>{i.variant || "—"}</span>
                  <span>{bn(i.qty)}</span>
                  <span className="eca-money">{taka(i.price * i.qty)}</span>
                </div>
              ))}
            </div>
            <Totals
              items={[
                { label: "সাবটোটাল", value: taka(o.subtotal) },
                { label: "ডেলিভারি", value: o.delivery_fee ? taka(o.delivery_fee) : "ফ্রি", note: o.area === "dhaka" ? "ঢাকার ভেতরে" : "ঢাকার বাইরে" },
                { label: "ডিসকাউন্ট", value: o.discount_amount ? `− ${taka(o.discount_amount)}` : taka(0), note: o.promo_code || undefined },
                {
                  label: o.payment_status === "paid" ? "মোট (পরিশোধিত)" : o.payment_method === "cod" ? "COD-তে নেবে" : "মোট",
                  value: taka(o.payment_method === "cod" ? due : o.total),
                  strong: true,
                },
              ]}
            />
          </Panel>

          <Panel title="এই কাস্টমারের আগের অর্ডার" action={<span className="eca-muted">{past.data?.length ? `${bn(past.data.length)}টা` : ""}</span>}>
            {past.data?.length ? (
              <ul className="eca-past">
                {past.data.map((p) => (
                  <li key={p.code}>
                    <span className="eca-code">{p.code}</span>
                    <span className="eca-muted">{when(p.created_at)}</span>
                    <Pill tone={statusOf(p.status).tone}>{statusOf(p.status).bn}</Pill>
                    <span className="eca-money">{taka(p.total)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="eca-muted" style={{ margin: 0 }}>এটাই এই নম্বরের প্রথম অর্ডার।</p>
            )}
          </Panel>
        </div>

        <aside className="eca-view-side">
          <Panel title="অবস্থা">
            <Field label="স্ট্যাটাস"><Pill tone={st.tone}>{st.bn}</Pill></Field>
            <Field label="অর্ডারের সময়">{when(o.created_at, true)}</Field>
            {events.data && events.data.length > 1 && (
              <Field label="শেষ বদল">{when(events.data.at(-1)?.occurred_at ?? o.created_at, true)}</Field>
            )}
          </Panel>

          <Panel title="পেমেন্ট">
            <Field label="পদ্ধতি">{PAY_BN[o.payment_method] ?? o.payment_method}</Field>
            <Field label="অবস্থা">
              {o.payment_status === "paid" ? <Pill tone="green">পরিশোধিত · {taka(o.paid_amount ?? o.total)}</Pill>
                : o.payment_method === "cod" ? <Pill tone="gray">ডেলিভারিতে নেবে</Pill>
                : <Pill tone="amber">যাচাই বাকি</Pill>}
            </Field>
            {o.payment_method !== "cod" && (
              <Field label="TrxID"><span className="eca-mono">{bkash.data?.trx_id || o.trx_id || "—"}</span></Field>
            )}
            {bkash.data && o.status !== "cancelled" && (
              <div className="eca-verify">
                <p>বিকাশ মার্চেন্ট ড্যাশবোর্ডে TrxID আর {taka(bkash.data.amount)} মিলিয়ে দেখুন।</p>
                <button type="button" className="eca-btn eca-btn-primary" disabled={busy} onClick={() => void verify(bkash.data!)}>
                  <Check size={15} /> পেমেন্ট যাচাই করুন
                </button>
              </div>
            )}
          </Panel>

          <Panel title="কুরিয়ার ও ট্র্যাকিং">
            <form
              className="eca-inline-form"
              onSubmit={(e) => {
                e.preventDefault();
                void patch({ tracking }, "ট্র্যাকিং সেভ হয়েছে");
              }}
            >
              <input value={tracking} placeholder="কুরিয়ারের নাম ও ট্র্যাকিং নম্বর" onChange={(e) => setTracking(e.target.value)} />
              <button type="submit" className="eca-btn eca-btn-ghost" disabled={busy || tracking === (o.tracking ?? "")}>সেভ</button>
            </form>
            <p className="eca-muted eca-small">কাস্টমার ট্র্যাক পেজে এটা দেখতে পাবেন।</p>
          </Panel>

          <Panel title="অবস্থার ইতিহাস">
            <ol className="eca-timeline">
              {(events.data ?? []).map((e, n) => {
                const s = statusOf(e.status);
                return (
                  <li key={n}>
                    <i className={`eca-dot eca-tone-${s.tone}`} aria-hidden="true" />
                    <strong>{s.bn}</strong>
                    <time>{when(e.occurred_at, true)}</time>
                  </li>
                );
              })}
              {!events.data?.length && <li className="eca-muted">এখনো কোনো রেকর্ড নেই।</li>}
            </ol>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

/** "স্ট্যাটাস" button that opens a short list; the caller confirms before saving. */
function StatusMenu({ value, disabled, onPick }: { value: string; disabled?: boolean; onPick: (next: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="eca-menu-wrap" ref={ref}>
      <button type="button" className="eca-btn eca-btn-primary" aria-haspopup="menu" aria-expanded={open} disabled={disabled} onClick={() => setOpen(!open)}>
        <PencilLine size={15} /> স্ট্যাটাস
      </button>
      {open && (
        <div className="eca-menu" role="menu" aria-label="স্ট্যাটাস বদলান">
          {ORDER_STATUS.map((s) => (
            <button
              key={s.key}
              type="button"
              role="menuitemradio"
              aria-checked={s.key === value}
              className="eca-menu-item"
              onClick={() => { setOpen(false); if (s.key !== value) onPick(s.key); }}
            >
              <i className={`eca-dot eca-tone-${s.tone}`} aria-hidden="true" />
              <span>{s.bn}</span>
              {s.key === value && <Check size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
