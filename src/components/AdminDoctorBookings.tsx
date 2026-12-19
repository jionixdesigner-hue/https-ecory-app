import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  Check,
  Copy,
  Download,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Stethoscope,
  X,
} from "lucide-react";
import { useQuery } from "@/lib/query";
import { uiClient } from "@/lib/presentation";
import { useTable } from "@/lib/store";
import { useAppBack } from "@/lib/app-back";
import { usePersisted } from "@/lib/admin-persist";
import { flagFields } from "@/lib/field-validation";
import { bookingDate, bookingTime } from "@/lib/booking-format";
import { AdminDateHint } from "@/components/AdminDateHint";
import { Crumbs, EmptyRow, Field, Pager, Panel, Pill, bn, taka, type Tone } from "./AdminDataUi";

type Booking = {
  id: string;
  user_id: string | null;
  doctor_id: string;
  patient_name: string;
  phone: string;
  patient_age: number | null;
  concern: string;
  address: string;
  consultation_mode: string;
  preferred_date: string | null;
  preferred_time: string | null;
  requested_date: string | null;
  requested_time: string | null;
  status: string;
  payment_status: string;
  bkash_link_booking?: boolean;
  bkash_submitted_trx?: string | null;
  admin_note: string;
  serial_number: string;
  sms_note: string;
  fee: number | null;
  created_at: string;
};
type Doctor = {
  id: string;
  name: string;
  photo?: string | null;
  profile_position?: string | null;
  specialty_bn?: string | null;
};

const BOOKING_STATUS: { key: string; bn: string; short: string; tone: Tone }[] = [
  { key: "requested", bn: "নতুন অনুরোধ", short: "নতুন", tone: "amber" },
  { key: "confirmed", bn: "নিশ্চিত", short: "নিশ্চিত", tone: "blue" },
  { key: "completed", bn: "সম্পন্ন", short: "সম্পন্ন", tone: "green" },
  { key: "cancelled", bn: "বাতিল", short: "বাতিল", tone: "red" },
];
const statusOf = (key: string) =>
  BOOKING_STATUS.find((s) => s.key === key) ?? { key, bn: key, short: key, tone: "gray" as Tone };
const MODE: Record<string, string> = { phone: "ফোনে পরামর্শ", in_person: "সরাসরি চেম্বারে" };

function payOf(b: Booking): { label: string; tone: Tone } {
  if (b.fee === 0 || b.payment_status === "free") return { label: "ফ্রি", tone: "gray" };
  if (b.payment_status === "paid") return { label: "পরিশোধিত", tone: "green" };
  if (b.bkash_link_booking && b.bkash_submitted_trx)
    return { label: "TrxID জমা · যাচাই বাকি", tone: "amber" };
  return { label: "ফি বাকি", tone: "red" };
}

/* Bangladesh time, UTC+6, no daylight saving. */
const DHAKA = 6 * 3600e3;
const dayStart = (offset = 0) => {
  const now = new Date(Date.now() + DHAKA);
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset) - DHAKA,
  );
};
const dhakaToday = () => new Date(Date.now() + DHAKA).toISOString().slice(0, 10);
type Range = "all" | "today" | "7d" | "30d" | "custom";
const when = (iso: string, year = false) =>
  new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "short",
    ...(year ? { year: "numeric" } : {}),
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
const shortId = (id: string) => id.slice(0, 8).toUpperCase();
const cleanSearch = (q: string) => q.replace(/[^\p{L}\p{M}\p{N}\s+-]/gu, "").trim();
const wa = (phone: string) => `https://wa.me/88${phone.replace(/\D/g, "").replace(/^88/, "")}`;
const copy = (t: string) => {
  void navigator.clipboard?.writeText(t);
  toast.success("কপি হয়েছে");
};

type Filters = {
  range: Range;
  from: string;
  to: string;
  doctor: string;
  mode: string;
  pay: string;
  search: string;
};
function applyFilters<
  Q extends {
    gte: Function;
    lt: Function;
    or: Function;
    eq: Function;
    neq: Function;
    gt: Function;
  },
>(q: Q, f: Filters): Q {
  let r = q;
  const start =
    f.range === "today"
      ? dayStart(0)
      : f.range === "7d"
        ? dayStart(-6)
        : f.range === "30d"
          ? dayStart(-29)
          : null;
  if (start) r = r.gte("created_at", start.toISOString());
  if (f.range === "custom" && f.from)
    r = r.gte("created_at", new Date(`${f.from}T00:00:00+06:00`).toISOString());
  if (f.range === "custom" && f.to)
    r = r.lt(
      "created_at",
      new Date(new Date(`${f.to}T00:00:00+06:00`).getTime() + 86400e3).toISOString(),
    );
  if (f.doctor !== "all") r = r.eq("doctor_id", f.doctor);
  if (f.mode !== "all") r = r.eq("consultation_mode", f.mode);
  if (f.pay === "free") r = r.eq("fee", 0);
  if (f.pay === "paid") r = r.eq("payment_status", "paid");
  if (f.pay === "unpaid") r = r.eq("payment_status", "unpaid").gt("fee", 0);
  const s = cleanSearch(f.search);
  if (s) r = r.or(`patient_name.ilike.%${s}%,phone.ilike.%${s}%,serial_number.ilike.%${s}%`);
  return r;
}

export function AdminDoctorBookings() {
  const [openId, setOpenId] = usePersisted<string | null>("doctors:booking", null);
  useAppBack(() => setOpenId(null), !!openId, 20);
  if (openId) return <BookingView id={openId} onBack={() => setOpenId(null)} />;
  return <BookingList onOpen={setOpenId} />;
}

function GatewayPending({ names }: { names: Record<string, string> }) {
  const pending = useQuery({
    queryKey: ["doctor-gateway-payment-progress", 0],
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await uiClient.rpc("list_doctor_gateway_payment_progress", {
        p_offset: 0,
      });
      if (error) throw error;
      return (data || []) as {
        id: string;
        doctor_id: string;
        amount: number;
        patient_name: string;
        phone: string;
        method: string;
        created_at: string;
      }[];
    },
  });
  const rows = pending.data ?? [];
  if (!rows.length) return null;
  return (
    <details className="eca-ob-gateway">
      <summary>
        <i aria-hidden="true" /> অনলাইন পেমেন্ট শুরু হয়েছে, শেষ হয়নি · <b>{bn(rows.length)}</b>
      </summary>
      <ul>
        {rows.slice(0, 20).map((r) => (
          <li key={r.id}>
            <strong>{r.patient_name}</strong>
            <span>{r.phone}</span>
            <span>{names[r.doctor_id] || "ডাক্তার"}</span>
            <span className="eca-money">{taka(r.amount)}</span>
            <small>{when(r.created_at)}</small>
          </li>
        ))}
      </ul>
    </details>
  );
}

function BookingList({ onOpen }: { onOpen: (id: string) => void }) {
  const qc = useQueryClient();
  const { data: doctorRows = [] } = useTable("doctors");
  const doctors = doctorRows as unknown as Doctor[];
  const names = useMemo(() => Object.fromEntries(doctors.map((d) => [d.id, d.name])), [doctors]);
  const [tab, setTab] = useState("requested");
  const [range, setRange] = useState<Range>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [doctor, setDoctor] = useState("all");
  const [mode, setMode] = useState("all");
  const [pay, setPay] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(25);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bulkTo, setBulkTo] = useState("");
  const [busy, setBusy] = useState(false);
  const f: Filters = { range, from, to, doctor, mode, pay, search };
  const fKey = JSON.stringify(f);
  useEffect(() => {
    setPage(0);
    setPicked(new Set());
  }, [fKey, tab, perPage]);

  const counts = useQuery({
    queryKey: ["ob-counts", fKey],
    refetchInterval: 30000,
    queryFn: async () => {
      const keys = ["all", ...BOOKING_STATUS.map((s) => s.key), "unscheduled"];
      const res = await Promise.all(
        keys.map((k) => {
          let q = applyFilters(
            uiClient.from("doctor_bookings").select("id", { count: "exact", head: true }),
            f,
          );
          if (k === "unscheduled") q = q.eq("status", "requested").is("preferred_date", null);
          else if (k !== "all") q = q.eq("status", k);
          return q;
        }),
      );
      const bad = res.find((r) => r.error);
      if (bad?.error) throw bad.error;
      return Object.fromEntries(keys.map((k, i) => [k, res[i]!.count ?? 0])) as Record<
        string,
        number
      >;
    },
  });
  const list = useQuery({
    queryKey: ["ob-list", fKey, tab, page, perPage],
    refetchInterval: 15000,
    queryFn: async () => {
      let q = applyFilters(uiClient.from("doctor_bookings").select("*", { count: "exact" }), f);
      if (tab !== "all") q = q.eq("status", tab);
      const r = await q
        .order("created_at", { ascending: false })
        .order("id")
        .range(page * perPage, (page + 1) * perPage - 1);
      if (r.error) throw r.error;
      return { rows: r.data as Booking[], total: r.count ?? 0 };
    },
  });
  const rows = list.data?.rows ?? [];
  const phones = useMemo(() => [...new Set(rows.map((b) => b.phone))], [rows]);
  const history = useQuery({
    queryKey: ["ob-history", phones],
    enabled: phones.length > 0,
    queryFn: async () => {
      const r = await uiClient
        .from("doctor_bookings")
        .select("phone")
        .in("phone", phones)
        .limit(5000);
      if (r.error) throw r.error;
      const c: Record<string, number> = {};
      for (const x of r.data ?? []) c[x.phone] = (c[x.phone] ?? 0) + 1;
      return c;
    },
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["ob-list"] });
    void qc.invalidateQueries({ queryKey: ["ob-counts"] });
  };

  async function bulk() {
    const ids = [...picked];
    const chosen = rows.filter((b) => picked.has(b.id));
    const st = statusOf(bulkTo);
    if (
      ["confirmed", "completed"].includes(bulkTo) &&
      chosen.some((b) => !b.preferred_date || !b.preferred_time)
    )
      return void toast.error(
        "নিশ্চিত/সম্পন্ন করার আগে প্রতিটি বুকিংয়ে তারিখ ও সময় দিন। বুকিং খুলে ঠিক করুন।",
      );
    if (!window.confirm(`${bn(ids.length)}টা বুকিং "${st.bn}" করবেন?`)) return;
    setBusy(true);
    const { error } = await uiClient
      .from("doctor_bookings")
      .update({ status: bulkTo })
      .in("id", ids);
    setBusy(false);
    if (error) return void toast.error("বদলানো যায়নি: " + error.message);
    toast.success(`${bn(ids.length)}টা বুকিং "${st.bn}" হয়েছে`);
    setPicked(new Set());
    setBulkTo("");
    refresh();
  }

  async function exportFile(kind: "csv" | "xls") {
    let data: Booking[] = rows.filter((b) => picked.has(b.id));
    if (!data.length) {
      let q = applyFilters(uiClient.from("doctor_bookings").select("*"), f);
      if (tab !== "all") q = q.eq("status", tab);
      const r = await q.order("created_at", { ascending: false }).limit(5000);
      if (r.error) return void toast.error(r.error.message);
      data = r.data as Booking[];
    }
    const head = [
      "বুকিং",
      "সময়",
      "রোগী",
      "মোবাইল",
      "বয়স",
      "ঠিকানা",
      "ডাক্তার",
      "ধরন",
      "তারিখ",
      "সময়",
      "সিরিয়াল",
      "ফি",
      "পেমেন্ট",
      "অবস্থা",
      "সমস্যা",
    ];
    const cells = (b: Booking) => [
      shortId(b.id),
      when(b.created_at, true),
      b.patient_name,
      b.phone,
      b.patient_age ?? "",
      b.address,
      names[b.doctor_id] ?? "",
      MODE[b.consultation_mode] ?? b.consultation_mode,
      b.preferred_date ? bookingDate(b.preferred_date, true) : "",
      b.preferred_time ? bookingTime(b.preferred_time) : "",
      b.serial_number,
      b.fee ?? "",
      payOf(b).label,
      statusOf(b.status).bn,
      b.concern,
    ];
    let blob: Blob;
    if (kind === "xls") {
      const td = (v: unknown) =>
        `<td>${String(v ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")}</td>`;
      blob = new Blob(
        [
          `<html><head><meta charset="utf-8"></head><body><table><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${data.map((b) => `<tr>${cells(b).map(td).join("")}</tr>`).join("")}</table></body></html>`,
        ],
        { type: "application/vnd.ms-excel;charset=utf-8" },
      );
    } else {
      const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      blob = new Blob(
        ["\ufeff" + [head, ...data.map(cells)].map((r) => r.map(esc).join(",")).join("\n")],
        { type: "text/csv;charset=utf-8" },
      );
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ecory-doctor-bookings-${dhakaToday()}.${kind}`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const allPicked = rows.length > 0 && rows.every((b) => picked.has(b.id));
  const filtersOn =
    range !== "all" || doctor !== "all" || mode !== "all" || pay !== "all" || !!search;
  const TABS = [
    ...BOOKING_STATUS.map((s) => ({ key: s.key, label: s.bn, tone: s.tone })),
    { key: "all", label: "সব", tone: "gray" as Tone },
  ];

  return (
    <div className="eca-page eca-of eca-ob">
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
            placeholder="রোগীর নাম, মোবাইল বা সিরিয়াল"
            aria-label="বুকিং খুঁজুন"
            onChange={(e) => {
              setSearchText(e.target.value);
              if (!e.target.value) setSearch("");
            }}
          />
        </form>
        <select
          className="eca-of-store"
          value={doctor}
          onChange={(e) => setDoctor(e.target.value)}
          aria-label="ডাক্তার"
        >
          <option value="all">সব ডাক্তার</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <div className="eca-of-top-right">
          <span className="eca-of-live">
            <i aria-hidden="true" /> প্রতি ১৫ সেকেন্ডে আপডেট
          </span>
          <button
            type="button"
            className="eca-of-sync"
            disabled={list.isFetching}
            onClick={refresh}
          >
            <RefreshCw size={15} className={list.isFetching ? "is-spin" : undefined} /> রিফ্রেশ
          </button>
        </div>
      </div>

      <nav className="eca-of-tabs" aria-label="অবস্থা">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={tab === t.key}
            className={tab === t.key ? "is-active" : undefined}
            onClick={() => setTab(t.key)}
          >
            {t.label}
            <b className={`eca-of-count eca-tone-${t.tone}`}>
              {counts.data ? bn(counts.data[t.key] ?? 0) : "…"}
            </b>
          </button>
        ))}
      </nav>

      <div className="eca-of-filters">
        <label className={`eca-of-chip${range !== "all" ? " is-on" : ""}`}>
          <CalendarDays size={14} aria-hidden="true" />
          <span>বুকিং:</span>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as Range)}
            aria-label="বুকিংয়ের সময়"
          >
            <option value="all">যেকোনো সময়</option>
            <option value="today">আজ</option>
            <option value="7d">৭ দিন</option>
            <option value="30d">৩০ দিন</option>
            <option value="custom">তারিখ বাছুন…</option>
          </select>
        </label>
        <label className={`eca-of-chip${mode !== "all" ? " is-on" : ""}`}>
          <span>ধরন:</span>
          <select value={mode} onChange={(e) => setMode(e.target.value)} aria-label="পরামর্শের ধরন">
            <option value="all">সব</option>
            <option value="phone">ফোনে</option>
            <option value="in_person">সরাসরি</option>
          </select>
        </label>
        <label className={`eca-of-chip${pay !== "all" ? " is-on" : ""}`}>
          <span>ফি:</span>
          <select value={pay} onChange={(e) => setPay(e.target.value)} aria-label="ফি">
            <option value="all">সব</option>
            <option value="free">ফ্রি</option>
            <option value="paid">পরিশোধিত</option>
            <option value="unpaid">বাকি</option>
          </select>
        </label>
        {range === "custom" && (
          <span className="eca-of-dates">
            <input
              type="date"
              value={from}
              aria-label="থেকে"
              onChange={(e) => setFrom(e.target.value)}
            />
            <i aria-hidden="true">→</i>
            <input
              type="date"
              value={to}
              aria-label="পর্যন্ত"
              onChange={(e) => setTo(e.target.value)}
            />
            <AdminDateHint value={from} />
          </span>
        )}
        {filtersOn && (
          <button
            type="button"
            className="eca-of-clear"
            onClick={() => {
              setRange("all");
              setDoctor("all");
              setMode("all");
              setPay("all");
              setSearch("");
              setSearchText("");
            }}
          >
            <X size={14} /> ফিল্টার মুছুন
          </button>
        )}
        <div className="eca-of-dl eca-of-dl-right" role="group" aria-label="ডাউনলোড">
          <span>
            <Download size={15} aria-hidden="true" /> ডাউনলোড
            {picked.size ? ` (${bn(picked.size)})` : ""}
          </span>
          <button type="button" onClick={() => void exportFile("csv")}>
            CSV
          </button>
          <button type="button" className="is-excel" onClick={() => void exportFile("xls")}>
            Excel
          </button>
        </div>
      </div>

      {!!counts.data?.["unscheduled"] && tab !== "requested" && (
        <button type="button" className="eca-ob-hint" onClick={() => setTab("requested")}>
          <CalendarClock size={16} /> {bn(counts.data["unscheduled"])}টা নতুন বুকিংয়ে এখনো
          তারিখ-সময় দেওয়া হয়নি <ArrowUpRight size={14} />
        </button>
      )}
      <GatewayPending names={names} />

      <div className="eca-of-bulk" role="region" aria-label="একসাথে একাধিক কাজ">
        <span className="eca-of-bulk-label">
          নির্বাচিত → <b>{bn(picked.size)}</b>
        </span>
        <select
          value={bulkTo}
          onChange={(e) => setBulkTo(e.target.value)}
          aria-label="নতুন অবস্থা"
          disabled={busy}
        >
          <option value="">অবস্থা বাছুন…</option>
          {BOOKING_STATUS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.bn}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="eca-of-bulk-btn"
          disabled={!picked.size || !bulkTo || busy}
          onClick={() => void bulk()}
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
            onChange={() => setPicked(allPicked ? new Set() : new Set(rows.map((b) => b.id)))}
          />
          সব
        </label>
      </div>

      <div className="eca-of-table" role="table" aria-label="ডাক্তার বুকিং">
        <div className="eca-ob-row eca-of-head" role="row">
          <span role="columnheader" />
          <span role="columnheader">বুকিং</span>
          <span role="columnheader">রোগী</span>
          <span role="columnheader">ডাক্তার</span>
          <span role="columnheader">অ্যাপয়েন্টমেন্ট</span>
          <span role="columnheader">সমস্যা</span>
          <span role="columnheader">ফি</span>
          <span role="columnheader" className="eca-right">
            অ্যাকশন
          </span>
        </div>
        {list.isLoading && <EmptyRow text="লোড হচ্ছে…" />}
        {list.isError && <EmptyRow text="বুকিং লোড হয়নি। একটু পরে আবার চেষ্টা করুন।" />}
        {!list.isLoading && !list.isError && !rows.length && (
          <EmptyRow
            text={search ? "এই খোঁজে কোনো বুকিং পাওয়া যায়নি।" : "এই তালিকায় কোনো বুকিং নেই।"}
          />
        )}
        {rows.map((b) => {
          const st = statusOf(b.status);
          const p = payOf(b);
          const more = Math.max(0, (history.data?.[b.phone] ?? 1) - 1);
          const scheduled = !!b.preferred_date && !!b.preferred_time;
          return (
            <div
              key={b.id}
              role="row"
              className={`eca-ob-row${picked.has(b.id) ? " is-picked" : ""}`}
              onClick={(e) => {
                if (
                  !(e.target instanceof Element) ||
                  !e.target.closest("a, button, select, input, label")
                )
                  onOpen(b.id);
              }}
            >
              <span role="cell" className="eca-of-check">
                <input
                  type="checkbox"
                  aria-label={`${b.patient_name} নির্বাচন`}
                  checked={picked.has(b.id)}
                  onChange={() => {
                    const n = new Set(picked);
                    if (n.has(b.id)) n.delete(b.id);
                    else n.add(b.id);
                    setPicked(n);
                  }}
                />
              </span>
              <span role="cell" className="eca-of-created">
                <strong>{when(b.created_at)}</strong>
                <small>ID: {shortId(b.id)}</small>
                <Pill tone={st.tone}>{st.bn}</Pill>
              </span>
              <span role="cell" className="eca-of-customer">
                <span className="eca-of-phone">
                  <a href={`tel:${b.phone}`}>{b.phone}</a>
                  <button type="button" aria-label="মোবাইল কপি" onClick={() => copy(b.phone)}>
                    <Copy size={13} />
                  </button>
                  <a
                    className="eca-of-wa"
                    href={wa(b.phone)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={12} aria-hidden="true" /> WhatsApp
                  </a>
                </span>
                <strong>
                  {b.patient_name}
                  {b.patient_age ? (
                    <em className="eca-ob-age"> · {bn(b.patient_age)} বছর</em>
                  ) : null}
                </strong>
                <small className="eca-of-addr">{b.address}</small>
                {more > 0 && (
                  <button
                    type="button"
                    className="eca-of-more"
                    onClick={() => {
                      setSearchText(b.phone);
                      setSearch(b.phone);
                      setTab("all");
                    }}
                  >
                    আরও {bn(more)}টা বুকিং →
                  </button>
                )}
              </span>
              <span role="cell" className="eca-ob-doc">
                <strong>{names[b.doctor_id] ?? "—"}</strong>
                <small>{MODE[b.consultation_mode] ?? b.consultation_mode}</small>
              </span>
              <span role="cell" className="eca-ob-when">
                {scheduled ? (
                  <>
                    <strong>{bookingDate(b.preferred_date, true)}</strong>
                    <small>
                      {bookingTime(b.preferred_time)}
                      {b.serial_number ? ` · সিরিয়াল ${b.serial_number}` : ""}
                    </small>
                  </>
                ) : (
                  <>
                    <span className="eca-ob-tbd">সময় ঠিক হয়নি</span>
                    {(b.requested_date || b.requested_time) && (
                      <small>
                        চেয়েছেন:{" "}
                        {[
                          b.requested_date && bookingDate(b.requested_date, true),
                          b.requested_time && bookingTime(b.requested_time),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    )}
                  </>
                )}
              </span>
              <span role="cell" className="eca-of-note">
                <small>{ago(b.created_at)} আগে</small>
                <span>{b.concern ? `“${b.concern}”` : "—"}</span>
              </span>
              <span role="cell" className="eca-of-pay">
                <strong>{b.fee ? taka(b.fee) : "ফ্রি"}</strong>
                {b.fee ? <Pill tone={p.tone}>{p.label}</Pill> : null}
              </span>
              <span role="cell" className="eca-of-act">
                <button type="button" onClick={() => onOpen(b.id)}>
                  দেখুন <ArrowUpRight size={14} aria-hidden="true" />
                </button>
              </span>
            </div>
          );
        })}
      </div>
      <Pager
        page={page}
        perPage={perPage}
        total={list.data?.total ?? 0}
        onPage={setPage}
        onPerPage={setPerPage}
      />
    </div>
  );
}

function BookingView({ id, onBack }: { id: string; onBack: () => void }) {
  const qc = useQueryClient();
  const { data: doctorRows = [] } = useTable("doctors");
  const q = useQuery({
    queryKey: ["ob-booking", id],
    refetchInterval: 20000,
    queryFn: async () => {
      const r = await uiClient.from("doctor_bookings").select("*").eq("id", id).single();
      if (r.error) throw r.error;
      return r.data as Booking;
    },
  });
  const b = q.data;
  const past = useQuery({
    queryKey: ["ob-past", b?.phone],
    enabled: !!b?.phone,
    queryFn: async () => {
      const r = await uiClient
        .from("doctor_bookings")
        .select("id,doctor_id,status,preferred_date,preferred_time,created_at")
        .eq("phone", b!.phone)
        .neq("id", id)
        .order("created_at", { ascending: false })
        .limit(10);
      if (r.error) throw r.error;
      return r.data as Pick<
        Booking,
        "id" | "doctor_id" | "status" | "preferred_date" | "preferred_time" | "created_at"
      >[];
    },
  });
  const [form, setForm] = useState({
    status: "",
    date: "",
    time: "",
    serial: "",
    note: "",
    sms: "",
  });
  const [trx, setTrx] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!b) return;
    setForm({
      status: b.status,
      date: b.preferred_date ?? "",
      time: b.preferred_time?.slice(0, 5) ?? "",
      serial: b.serial_number ?? "",
      note: b.admin_note ?? "",
      sms: b.sms_note ?? "",
    });
    setTrx(b.bkash_submitted_trx ?? "");
  }, [
    b?.id,
    b?.status,
    b?.preferred_date,
    b?.preferred_time,
    b?.serial_number,
    b?.admin_note,
    b?.sms_note,
    b?.bkash_submitted_trx,
  ]);

  if (q.isLoading)
    return (
      <div className="eca-page">
        <EmptyRow text="লোড হচ্ছে…" />
      </div>
    );
  if (!b)
    return (
      <div className="eca-page">
        <Crumbs back="বুকিং" onBack={onBack} items={["পাওয়া যায়নি"]} />
        <EmptyRow text="বুকিংটি পাওয়া যায়নি।" />
      </div>
    );
  const doctor = (doctorRows as unknown as Doctor[]).find((d) => d.id === b.doctor_id);
  const names = Object.fromEntries((doctorRows as unknown as Doctor[]).map((d) => [d.id, d.name]));
  const st = statusOf(b.status);
  const p = payOf(b);
  const dirty =
    form.status !== b.status ||
    form.date !== (b.preferred_date ?? "") ||
    form.time !== (b.preferred_time?.slice(0, 5) ?? "") ||
    form.serial !== (b.serial_number ?? "") ||
    form.note !== (b.admin_note ?? "") ||
    form.sms !== (b.sms_note ?? "");
  const willSms =
    form.status === "confirmed" &&
    !!form.date &&
    !!form.time &&
    (b.status !== "confirmed" ||
      form.date !== (b.preferred_date ?? "") ||
      form.time !== (b.preferred_time?.slice(0, 5) ?? ""));
  const reload = () => {
    void qc.invalidateQueries({ queryKey: ["ob-booking", id] });
    void qc.invalidateQueries({ queryKey: ["ob-list"] });
    void qc.invalidateQueries({ queryKey: ["ob-counts"] });
    void qc.invalidateQueries({ queryKey: ["doctor-booking", id] });
  };

  async function save() {
    const needs = ["confirmed", "completed"].includes(form.status);
    const unpaid = (b!.fee ?? 0) > 0 && b!.payment_status !== "paid";
    if (
      flagFields(
        {
          ob_date: needs && !form.date && "নিশ্চিত করতে তারিখ দিন",
          ob_time: needs && !form.time && "নিশ্চিত করতে সময় দিন",
        },
        document.querySelector(".eca-ob-plan"),
      )
    )
      return;
    if (needs && unpaid)
      return void toast.error("ফি এখনো পরিশোধিত নয়। আগে পেমেন্ট যাচাই করুন, তারপর নিশ্চিত করুন।");
    setBusy(true);
    try {
      const r = await uiClient
        .from("doctor_bookings")
        .update({
          status: form.status,
          preferred_date: form.date || null,
          preferred_time: form.time || null,
          serial_number: form.serial.trim(),
          admin_note: form.note,
          sms_note: form.sms,
        })
        .eq("id", id)
        .select("id");
      if (r.error || !r.data?.length) throw Error(r.error?.message || "সেভ হয়নি");
      toast.success(willSms ? "সেভ হয়েছে · রোগী তারিখ-সময়ের SMS পাবেন" : "সেভ হয়েছে");
      if (willSms) void uiClient.functions.invoke("customer-sms", { body: {} });
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function verify() {
    if (
      flagFields(
        { ob_trx: trx.trim().length < 8 && "সঠিক TrxID দিন (অন্তত ৮ অক্ষর)" },
        document.querySelector(".eca-ob-payment"),
      )
    )
      return;
    if (
      !window.confirm(`মার্চেন্ট ড্যাশবোর্ডে TrxID ${trx.trim()} আর ${taka(b!.fee ?? 0)} মিলেছে?`)
    )
      return;
    setBusy(true);
    const result = await uiClient.rpc("verify_doctor_bkash_link_payment", {
      p_booking: id,
      p_trx: trx.trim(),
    });
    setBusy(false);
    if (result.error) return void toast.error(result.error.message);
    toast.success("পেমেন্ট পরিশোধিত হিসেবে চিহ্নিত হয়েছে");
    reload();
  }

  return (
    <div className="eca-page eca-ob-view">
      <Crumbs back="বুকিং" onBack={onBack} items={[b.patient_name, "দেখুন"]} />
      <header className="eca-view-bar">
        <h2 className="eca-view-h">
          {b.patient_name} <span>· {shortId(b.id)}</span>
        </h2>
        <div className="eca-view-actions">
          <button type="button" className="eca-btn eca-btn-ghost" onClick={() => copy(b.phone)}>
            <Copy size={15} /> নম্বর কপি
          </button>
          <a
            className="eca-btn eca-btn-ghost"
            href={wa(b.phone)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={15} /> WhatsApp
          </a>
          <a className="eca-btn eca-btn-primary" href={`tel:${b.phone}`}>
            <Phone size={15} /> কল করুন
          </a>
        </div>
      </header>

      <div className="eca-view-grid">
        <div className="eca-view-main">
          <Panel title="রোগী">
            <div className="eca-fields">
              <Field label="নাম">
                <strong className="eca-value-lg">{b.patient_name}</strong>
              </Field>
              <Field label="মোবাইল">
                <a className="eca-phone eca-phone-strong" href={`tel:${b.phone}`}>
                  {b.phone}
                </a>
                <button
                  type="button"
                  className="eca-icon-btn"
                  aria-label="মোবাইল কপি"
                  onClick={() => copy(b.phone)}
                >
                  <Copy size={14} />
                </button>
              </Field>
              <Field label="বয়স">{b.patient_age ? `${bn(b.patient_age)} বছর` : "—"}</Field>
              <Field label="বুকিংয়ের সময়">{when(b.created_at, true)}</Field>
              <Field label="ঠিকানা" wide>
                {b.address || "—"}
              </Field>
              <Field label="সমস্যার বিবরণ" wide>
                <span className="eca-ob-concern">{b.concern || "—"}</span>
              </Field>
            </div>
          </Panel>

          <Panel title="ডাক্তার ও পরামর্শ">
            <div className="eca-ob-doctor">
              <span className="eca-ob-doctor-pic">
                {doctor?.photo ? (
                  <img
                    src={doctor.photo}
                    alt=""
                    style={{ objectPosition: doctor.profile_position || "center top" }}
                  />
                ) : (
                  <Stethoscope size={20} />
                )}
              </span>
              <span>
                <strong>{doctor?.name ?? "ডাক্তার পাওয়া যায়নি"}</strong>
                <small>{doctor?.specialty_bn || ""}</small>
              </span>
              <Pill tone="gray">{MODE[b.consultation_mode] ?? b.consultation_mode}</Pill>
            </div>
            {(b.requested_date || b.requested_time) && (
              <p className="eca-ob-asked">
                <CalendarClock size={15} /> রোগী চেয়েছেন:{" "}
                <b>
                  {[
                    b.requested_date && bookingDate(b.requested_date, true),
                    b.requested_time && bookingTime(b.requested_time),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </b>
              </p>
            )}
          </Panel>

          <Panel
            title="এই নম্বরের আগের বুকিং"
            action={
              <span className="eca-muted">
                {past.data?.length ? `${bn(past.data.length)}টা` : ""}
              </span>
            }
          >
            {past.data?.length ? (
              <ul className="eca-past">
                {past.data.map((x) => (
                  <li key={x.id}>
                    <span className="eca-code">{shortId(x.id)}</span>
                    <span className="eca-muted">{names[x.doctor_id] ?? "—"}</span>
                    <Pill tone={statusOf(x.status).tone}>{statusOf(x.status).bn}</Pill>
                    <span className="eca-muted">
                      {x.preferred_date ? bookingDate(x.preferred_date, true) : when(x.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="eca-muted" style={{ margin: 0 }}>
                এটাই এই নম্বরের প্রথম বুকিং।
              </p>
            )}
          </Panel>
        </div>

        <aside className="eca-view-side">
          <Panel title="অ্যাপয়েন্টমেন্ট ঠিক করুন" action={<Pill tone={st.tone}>{st.bn}</Pill>}>
            <div className="eca-ob-plan">
              <div className="eca-ob-seg" role="radiogroup" aria-label="অবস্থা">
                {BOOKING_STATUS.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    role="radio"
                    aria-checked={form.status === s.key}
                    className={form.status === s.key ? `is-on eca-tone-${s.tone}` : undefined}
                    onClick={() => setForm({ ...form, status: s.key })}
                  >
                    {s.short}
                  </button>
                ))}
              </div>
              <div className="eca-ob-two">
                <label>
                  <span>তারিখ</span>
                  <input
                    type="date"
                    data-check="ob_date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                </label>
                <label>
                  <span>সময়</span>
                  <input
                    type="time"
                    data-check="ob_time"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                  />
                </label>
              </div>
              {form.date && <AdminDateHint value={form.date} />}
              <label>
                <span>সিরিয়াল নম্বর</span>
                <input
                  value={form.serial}
                  maxLength={50}
                  placeholder="যেমন: ১২"
                  onChange={(e) => setForm({ ...form, serial: e.target.value })}
                />
              </label>
              <label>
                <span>রোগীকে দেখানোর নোট</span>
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={form.note}
                  placeholder="যেমন: ১০ মিনিট আগে চেম্বারে আসুন"
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                />
              </label>
              <label>
                <span>SMS-এ যোগ হবে (ঐচ্ছিক)</span>
                <textarea
                  rows={2}
                  maxLength={250}
                  value={form.sms}
                  onChange={(e) => setForm({ ...form, sms: e.target.value })}
                />
              </label>
              {willSms && (
                <p className="eca-ob-sms">
                  <Check size={14} /> সেভ করলে রোগী তারিখ ও সময়সহ SMS পাবেন
                </p>
              )}
              <div className="eca-ob-actions">
                <button
                  type="button"
                  className="eca-btn eca-btn-ghost"
                  disabled={!dirty || busy}
                  onClick={() =>
                    setForm({
                      status: b.status,
                      date: b.preferred_date ?? "",
                      time: b.preferred_time?.slice(0, 5) ?? "",
                      serial: b.serial_number ?? "",
                      note: b.admin_note ?? "",
                      sms: b.sms_note ?? "",
                    })
                  }
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  className="eca-btn eca-btn-primary"
                  disabled={!dirty || busy}
                  onClick={() => void save()}
                >
                  {busy ? "সেভ হচ্ছে…" : "সেভ করুন"}
                </button>
              </div>
            </div>
          </Panel>

          <Panel title="ফি ও পেমেন্ট">
            <div className="eca-ob-payment">
              <Field label="ফি">
                <strong>{b.fee ? taka(b.fee) : "ফ্রি"}</strong>
              </Field>
              <Field label="অবস্থা">
                <Pill tone={p.tone}>{p.label}</Pill>
              </Field>
              {b.bkash_link_booking &&
                b.payment_status === "unpaid" &&
                b.status !== "cancelled" &&
                (b.fee ?? 0) > 0 && (
                  <div className="eca-verify">
                    <p>মার্চেন্ট ড্যাশবোর্ডে {taka(b.fee ?? 0)} আর TrxID মিলিয়ে দেখুন।</p>
                    <div className="eca-inline-form">
                      <input
                        data-check="ob_trx"
                        value={trx}
                        placeholder="TrxID"
                        maxLength={30}
                        onChange={(e) => setTrx(e.target.value)}
                      />
                      <button
                        type="button"
                        className="eca-btn eca-btn-primary"
                        disabled={busy}
                        onClick={() => void verify()}
                      >
                        <Check size={15} /> যাচাই
                      </button>
                    </div>
                  </div>
                )}
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
