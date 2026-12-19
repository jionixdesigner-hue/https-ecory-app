import { useAppBack } from "@/lib/app-back";
import { BadgeCheck, Clock3, Copy, Eye, Gift, Phone, RefreshCw, Search, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQuery } from "@/lib/query";
import { uiClient } from "@/lib/presentation";
import { Crumbs, EmptyRow, Field, KpiCard, Pager, Panel, Pill, SegTabs, Totals, bn, taka, type Tone } from "./AdminDataUi";

type Row = {
  id: string;
  campaign: string;
  name: string;
  phone: string;
  prize: string;
  coupon: string;
  state: string;
  created_at: string;
  expires_at: string;
  order_code: string | null;
  linked: boolean;
  prize_details?: {
    name_bn?: string;
    details_bn?: string;
    image?: string;
    kind?: string;
    value?: number;
    minimum?: number;
    link?: string;
  };
};
type Overview = {
  summary: { total: number; people: number; used: number; available: number; expired: number; linked: number; campaigns: number; today: number };
  prizes: { campaign: string; prize_id: string; name: string; coupon: string; won: number; used: number; available: number; expired: number }[];
};
type State = "all" | "available" | "used" | "expired";
const STATE: Record<string, { bn: string; tone: Tone }> = {
  available: { bn: "অব্যবহৃত", tone: "amber" },
  used: { bn: "ব্যবহৃত", tone: "green" },
  expired: { bn: "মেয়াদ শেষ", tone: "red" },
};
const KIND: Record<string, string> = { fixed: "টাকা ছাড়", percent: "শতাংশ ছাড়", delivery: "ফ্রি ডেলিভারি", offer: "অফার প্রোডাক্ট", gift: "উপহার" };
const PAGE = 25;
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
const dateOnly = (iso: string) =>
  new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
const copy = (text: string) => {
  void navigator.clipboard?.writeText(text);
  toast.success("কপি হয়েছে");
};

export function AdminSpinParticipants() {
  const [page, setPage] = useState(0);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [state, setState] = useState<State>("all");
  const [open, setOpen] = useState<Row | null>(null);
  useAppBack(() => setOpen(null), !!open, 20, "অংশগ্রহণকারী তালিকা");
  useEffect(() => setPage(0), [search, state]);

  const q = useQuery({
    queryKey: ["admin-spin-participants", page, search, state],
    refetchInterval: 60000,
    queryFn: async () => {
      const r = await uiClient.rpc("admin_spin_participants", { _page: page, _search: search, _state: state });
      if (r.error) throw r.error;
      return r.data as { total: number; rows: Row[] };
    },
  });
  const overview = useQuery({
    queryKey: ["admin-spin-dashboard"],
    refetchInterval: 60000,
    queryFn: async () => {
      const r = await uiClient.rpc("admin_spin_dashboard");
      if (r.error) throw r.error;
      return r.data as Overview;
    },
  });
  const s = overview.data?.summary;
  const rows = q.data?.rows ?? [];

  if (open) {
    const r = rows.find((row) => row.id === open.id) ?? open;
    return <SpinView r={r} onBack={() => setOpen(null)} />;
  }

  return (
    <div className="eca-page">
      <div className="eca-toolbar">
        <p className="eca-muted" style={{ margin: 0 }}>
          স্পিনে যাঁরা নাম-নম্বর দিয়েছেন, কে কী জিতেছেন আর কুপন ব্যবহার করেছেন কিনা।
        </p>
        <button
          type="button"
          className="eca-btn eca-btn-ghost"
          disabled={q.isFetching || overview.isFetching}
          onClick={() => {
            void q.refetch();
            void overview.refetch();
          }}
        >
          <RefreshCw size={15} /> রিফ্রেশ
        </button>
      </div>

      <div className="eca-kpis">
        <KpiCard
          label="মোট স্পিন"
          tone="blue"
          icon={<Users size={18} />}
          value={s ? bn(s.total) : "…"}
          note={s ? `${bn(s.people)} জন আলাদা মানুষ · আজ ${bn(s.today)}টা` : overview.isError ? "হিসাব লোড হয়নি" : " "}
        />
        <KpiCard
          label="অব্যবহৃত কুপন"
          tone="amber"
          icon={<Gift size={18} />}
          value={s ? bn(s.available) : "…"}
          note="এঁদের ফোন করলে অর্ডার আসতে পারে"
        />
        <KpiCard
          label="কুপন দিয়ে অর্ডার"
          tone="green"
          icon={<BadgeCheck size={18} />}
          value={s ? bn(s.used) : "…"}
          note={s && s.total ? `${bn(Math.round((s.used / s.total) * 100))}% কুপন ব্যবহার হয়েছে` : " "}
        />
        <KpiCard
          label="মেয়াদ শেষ"
          tone="red"
          icon={<Clock3 size={18} />}
          value={s ? bn(s.expired) : "…"}
          note="ব্যবহার ছাড়াই মেয়াদ গেছে"
        />
      </div>

      {!!overview.data?.prizes.length && (
        <div className="eca-card">
          <div className="eca-card-head">
            <strong>কোন পুরস্কার কতবার জিতেছে</strong>
            <span className="eca-muted">{bn(s?.campaigns ?? 0)}টা ক্যাম্পেইন</span>
          </div>
          <div className="eca-table" role="table" aria-label="পুরস্কারের হিসাব">
            <div className="eca-tr eca-th eca-prize-grid" role="row">
              <span role="columnheader">পুরস্কার</span>
              <span role="columnheader" className="eca-right">জিতেছে</span>
              <span role="columnheader" className="eca-right">ব্যবহৃত</span>
              <span role="columnheader" className="eca-right">অব্যবহৃত</span>
              <span role="columnheader" className="eca-right">মেয়াদ শেষ</span>
              <span role="columnheader">ব্যবহারের হার</span>
            </div>
            {overview.data.prizes.map((p) => {
              const rate = p.won ? Math.round((p.used / p.won) * 100) : 0;
              return (
                <div key={p.campaign + p.prize_id} role="row" className="eca-tr eca-prize-grid eca-static">
                  <span role="cell" className="eca-cell-main">
                    <strong>{p.name}</strong>
                    <small>{p.campaign}{p.coupon ? ` · ${p.coupon}` : ""}</small>
                  </span>
                  <span role="cell" className="eca-right eca-money">{bn(p.won)}</span>
                  <span role="cell" className="eca-right">{bn(p.used)}</span>
                  <span role="cell" className="eca-right">{bn(p.available)}</span>
                  <span role="cell" className="eca-right">{bn(p.expired)}</span>
                  <span role="cell" className="eca-cell-main">
                    <span className="eca-meter"><i style={{ width: `${rate}%` }} /></span>
                    <small>{bn(rate)}%</small>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="eca-card">
        <div className="eca-card-head">
          <SegTabs
            label="কুপনের অবস্থা"
            value={state}
            onChange={setState}
            items={[
              { key: "all", label: "সব", count: s?.total ?? null },
              { key: "available", label: "অব্যবহৃত", count: s?.available ?? null, tone: "amber" },
              { key: "used", label: "ব্যবহৃত", count: s?.used ?? null, tone: "green" },
              { key: "expired", label: "মেয়াদ শেষ", count: s?.expired ?? null, tone: "red" },
            ]}
          />
          <div className="eca-filters">
            <form
              role="search"
              className="eca-search"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(draft.trim());
              }}
            >
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={draft}
                placeholder="নাম, মোবাইল বা ক্যাম্পেইন"
                aria-label="অংশগ্রহণকারী খুঁজুন"
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (!e.target.value) setSearch("");
                }}
              />
            </form>
          </div>
        </div>
        <div className="eca-table" role="table" aria-label="অংশগ্রহণকারীর তালিকা">
          <div className="eca-tr eca-th eca-spin-grid" role="row">
            <span role="columnheader">অংশগ্রহণকারী</span>
            <span role="columnheader">পুরস্কার ও কুপন</span>
            <span role="columnheader">স্পিনের সময়</span>
            <span role="columnheader">মেয়াদ</span>
            <span role="columnheader">অবস্থা</span>
            <span role="columnheader" />
          </div>
          {q.isLoading && <EmptyRow text="লোড হচ্ছে…" />}
          {q.isError && <EmptyRow text="তালিকা লোড হয়নি। একটু পরে আবার চেষ্টা করুন।" />}
          {!q.isLoading && !q.isError && !rows.length && (
            <EmptyRow text={search ? "এই খোঁজে কাউকে পাওয়া যায়নি।" : "এখনো কেউ স্পিন করেননি।"} />
          )}
          {rows.map((r) => {
            const st = STATE[r.state] ?? { bn: r.state, tone: "gray" as Tone };
            return (
              <div
                key={r.id}
                role="row"
                className="eca-tr eca-spin-grid"
                onClick={(e) => {
                  if (!(e.target instanceof Element) || !e.target.closest("a, button")) setOpen(r);
                }}
              >
                <span role="cell" className="eca-cell-main">
                  <strong>{r.name}</strong>
                  <a className="eca-phone" href={`tel:${r.phone}`}>{r.phone}</a>
                  {r.linked && <small className="eca-returning">অ্যাকাউন্টে সংরক্ষিত</small>}
                </span>
                <span role="cell" className="eca-cell-main">
                  <strong>{r.prize}</strong>
                  <small className="eca-code">{r.coupon || "—"}</small>
                </span>
                <span role="cell" className="eca-cell-main">
                  <span>{when(r.created_at)}</span>
                  <small>{r.campaign}</small>
                </span>
                <span role="cell" className="eca-cell-main">
                  <span>{dateOnly(r.expires_at)}</span>
                  {r.order_code && <small>অর্ডার {r.order_code}</small>}
                </span>
                <span role="cell">
                  <Pill tone={st.tone}>{st.bn}</Pill>
                </span>
                <span role="cell" className="eca-actions">
                  <button type="button" className="eca-btn eca-btn-ghost eca-btn-view" onClick={() => setOpen(r)}>
                    <Eye size={15} /> দেখুন
                  </button>
                </span>
              </div>
            );
          })}
        </div>
        <Pager page={page} perPage={PAGE} total={q.data?.total ?? 0} onPage={setPage} />
      </div>
    </div>
  );
}

function SpinView({ r, onBack }: { r: Row; onBack: () => void }) {
  const st = STATE[r.state] ?? { bn: r.state, tone: "gray" as Tone };
  const p = r.prize_details;
  const discount = p?.kind === "fixed" ? taka(p.value ?? 0) : p?.kind === "percent" ? `${bn(p.value ?? 0)}%` : p?.kind === "delivery" ? "ফ্রি ডেলিভারি" : "—";
  return (
    <div className="eca-page">
      <Crumbs back="স্পিন অংশগ্রহণকারী" onBack={onBack} items={[r.name, "দেখুন"]} />
      <header className="eca-view-bar">
        <h2 className="eca-view-h eca-view-h-text">{r.name} <span>দেখুন</span></h2>
        <div className="eca-view-actions">
          {r.coupon && (
            <button type="button" className="eca-btn eca-btn-ghost" onClick={() => copy(r.coupon)}><Copy size={15} /> কুপন কপি</button>
          )}
          <a className="eca-btn eca-btn-primary" href={`tel:${r.phone}`}><Phone size={15} /> কল করুন</a>
        </div>
      </header>

      <div className="eca-view-grid">
        <div className="eca-view-main">
          <Panel title="অংশগ্রহণকারী">
            <div className="eca-fields">
              <Field label="নাম"><strong className="eca-value-lg">{r.name}</strong></Field>
              <Field label="মোবাইল">
                <a className="eca-phone eca-phone-strong" href={`tel:${r.phone}`}>{r.phone}</a>
                <button type="button" className="eca-icon-btn" aria-label="মোবাইল কপি" onClick={() => copy(r.phone)}><Copy size={14} /></button>
              </Field>
              <Field label="অ্যাকাউন্ট">{r.linked ? "অ্যাকাউন্টে সংরক্ষিত" : "অ্যাকাউন্ট ছাড়া (গেস্ট)"}</Field>
              <Field label="ক্যাম্পেইন">{r.campaign}</Field>
            </div>
          </Panel>

          <Panel title="জেতা পুরস্কার">
            <div className="eca-items-box">
              <div className="eca-item eca-item-head">
                <span>পুরস্কার</span><span>ধরন</span><span>ছাড়</span><span>সর্বনিম্ন কেনাকাটা</span>
              </div>
              <div className="eca-item">
                <span className="eca-item-name">
                  {p?.image ? <img src={p.image} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <span className="eca-item-ph eca-item-gift"><Gift size={16} /></span>}
                  {r.prize}
                </span>
                <span>{KIND[p?.kind ?? ""] ?? "—"}</span>
                <span>{discount}</span>
                <span>{p ? taka(p.minimum ?? 0) : "—"}</span>
              </div>
            </div>
            {p?.details_bn && <p className="eca-muted" style={{ margin: "12px 0 0" }}>{p.details_bn}</p>}
            <Totals
              items={[
                { label: "কুপন কোড", value: <span className="eca-code">{r.coupon || "—"}</span> },
                { label: "মেয়াদ", value: dateOnly(r.expires_at) },
                { label: "অর্ডার", value: r.order_code || "এখনো হয়নি" },
                { label: "অবস্থা", value: st.bn, strong: true },
              ]}
            />
          </Panel>
        </div>

        <aside className="eca-view-side">
          <Panel title="অবস্থা">
            <Field label="কুপনের অবস্থা"><Pill tone={st.tone}>{st.bn}</Pill></Field>
            <Field label="স্পিনের সময়">{when(r.created_at, true)}</Field>
            <Field label="মেয়াদ শেষ হবে">{dateOnly(r.expires_at)}</Field>
          </Panel>
          <Panel title="কুপনের ইতিহাস">
            <ol className="eca-timeline">
              <li>
                <i className="eca-dot eca-tone-blue" aria-hidden="true" />
                <strong>স্পিন করে জিতেছেন</strong>
                <time>{when(r.created_at, true)}</time>
              </li>
              {r.order_code ? (
                <li>
                  <i className="eca-dot eca-tone-green" aria-hidden="true" />
                  <strong>কুপন দিয়ে অর্ডার {r.order_code}</strong>
                  <time>ব্যবহৃত</time>
                </li>
              ) : (
                <li>
                  <i className={`eca-dot eca-tone-${r.state === "expired" ? "red" : "amber"}`} aria-hidden="true" />
                  <strong>{r.state === "expired" ? "ব্যবহার ছাড়াই মেয়াদ শেষ" : "এখনো ব্যবহার করেননি"}</strong>
                  <time>মেয়াদ {dateOnly(r.expires_at)}</time>
                </li>
              )}
            </ol>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
