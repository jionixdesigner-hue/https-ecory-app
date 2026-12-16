import { useAppBack } from "@/lib/app-back";
import { ArrowLeft, BadgeCheck, Clock3, Copy, Gift, Phone, RefreshCw, Search, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQuery } from "@/lib/query";
import { uiClient } from "@/lib/presentation";
import { EmptyRow, Field, KpiCard, Pager, Panel, Pill, SegTabs, bn, taka, type Tone } from "./AdminDataUi";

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
  useAppBack(() => setOpen(null), !!open, 20);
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
    <div className="ad-page">
      <div className="ad-toolbar">
        <p className="ad-muted" style={{ margin: 0 }}>
          স্পিনে যাঁরা নাম-নম্বর দিয়েছেন, কে কী জিতেছেন আর কুপন ব্যবহার করেছেন কিনা।
        </p>
        <button
          type="button"
          className="ad-btn ad-btn-ghost"
          disabled={q.isFetching || overview.isFetching}
          onClick={() => {
            void q.refetch();
            void overview.refetch();
          }}
        >
          <RefreshCw size={15} /> রিফ্রেশ
        </button>
      </div>

      <div className="ad-kpis">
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
        <div className="ad-card">
          <div className="ad-card-head">
            <strong>কোন পুরস্কার কতবার জিতেছে</strong>
            <span className="ad-muted">{bn(s?.campaigns ?? 0)}টা ক্যাম্পেইন</span>
          </div>
          <div className="ad-table" role="table" aria-label="পুরস্কারের হিসাব">
            <div className="ad-tr ad-th ad-prize-grid" role="row">
              <span role="columnheader">পুরস্কার</span>
              <span role="columnheader" className="ad-right">জিতেছে</span>
              <span role="columnheader" className="ad-right">ব্যবহৃত</span>
              <span role="columnheader" className="ad-right">অব্যবহৃত</span>
              <span role="columnheader" className="ad-right">মেয়াদ শেষ</span>
              <span role="columnheader">ব্যবহারের হার</span>
            </div>
            {overview.data.prizes.map((p) => {
              const rate = p.won ? Math.round((p.used / p.won) * 100) : 0;
              return (
                <div key={p.campaign + p.prize_id} role="row" className="ad-tr ad-prize-grid ad-static">
                  <span role="cell" className="ad-cell-main">
                    <strong>{p.name}</strong>
                    <small>{p.campaign}{p.coupon ? ` · ${p.coupon}` : ""}</small>
                  </span>
                  <span role="cell" className="ad-right ad-money">{bn(p.won)}</span>
                  <span role="cell" className="ad-right">{bn(p.used)}</span>
                  <span role="cell" className="ad-right">{bn(p.available)}</span>
                  <span role="cell" className="ad-right">{bn(p.expired)}</span>
                  <span role="cell" className="ad-cell-main">
                    <span className="ad-meter"><i style={{ width: `${rate}%` }} /></span>
                    <small>{bn(rate)}%</small>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="ad-card">
        <div className="ad-card-head">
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
          <div className="ad-filters">
            <form
              role="search"
              className="ad-search"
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
        <div className="ad-table" role="table" aria-label="অংশগ্রহণকারীর তালিকা">
          <div className="ad-tr ad-th ad-spin-grid" role="row">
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
                className="ad-tr ad-spin-grid"
                onClick={(e) => {
                  if (!(e.target instanceof Element) || !e.target.closest("a, button")) setOpen(r);
                }}
              >
                <span role="cell" className="ad-cell-main">
                  <strong>{r.name}</strong>
                  <a className="ad-phone" href={`tel:${r.phone}`}>{r.phone}</a>
                  {r.linked && <small className="ad-returning">অ্যাকাউন্টে সংরক্ষিত</small>}
                </span>
                <span role="cell" className="ad-cell-main">
                  <strong>{r.prize}</strong>
                  <small className="ad-code">{r.coupon || "—"}</small>
                </span>
                <span role="cell" className="ad-cell-main">
                  <span>{when(r.created_at)}</span>
                  <small>{r.campaign}</small>
                </span>
                <span role="cell" className="ad-cell-main">
                  <span>{dateOnly(r.expires_at)}</span>
                  {r.order_code && <small>অর্ডার {r.order_code}</small>}
                </span>
                <span role="cell">
                  <Pill tone={st.tone}>{st.bn}</Pill>
                </span>
                <span role="cell" className="ad-actions">
                  <button type="button" className="ad-btn ad-btn-primary" onClick={() => setOpen(r)}>
                    দেখুন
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
  return (
    <div className="ad-page">
      <button type="button" className="ad-back" onClick={onBack}>
        <ArrowLeft size={16} /> অংশগ্রহণকারীর তালিকা
      </button>
      <header className="ad-view-head">
        <div>
          <div className="ad-view-title">
            <h2 className="ad-view-name">{r.name}</h2>
            <Pill tone={st.tone}>{st.bn}</Pill>
          </div>
          <p>{when(r.created_at, true)}-এ স্পিন করেছেন · {r.campaign}</p>
        </div>
        <div className="ad-view-actions">
          <a className="ad-btn ad-btn-primary" href={`tel:${r.phone}`}>
            <Phone size={15} /> কল করুন
          </a>
        </div>
      </header>

      <div className="ad-view-grid">
        <div className="ad-view-main">
          <Panel title="জেতা পুরস্কার">
            <div className="ad-prize">
              {p?.image ? (
                <img src={p.image} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} />
              ) : (
                <span className="ad-prize-ph"><Gift size={26} /></span>
              )}
              <div>
                <strong>{r.prize}</strong>
                <p>{p?.details_bn || "আলাদা বিবরণ দেওয়া নেই।"}</p>
              </div>
            </div>
            <dl className="ad-sum">
              <div><dt>পুরস্কারের ধরন</dt><dd>{KIND[p?.kind ?? ""] ?? "—"}</dd></div>
              {p?.kind === "fixed" && <div><dt>ছাড়</dt><dd>{taka(p.value ?? 0)}</dd></div>}
              {p?.kind === "percent" && <div><dt>ছাড়</dt><dd>{bn(p.value ?? 0)}%</dd></div>}
              <div><dt>সর্বনিম্ন কেনাকাটা</dt><dd>{p ? taka(p.minimum ?? 0) : "—"}</dd></div>
              <div className="ad-sum-total">
                <dt>কুপন কোড</dt>
                <dd className="ad-code">{r.coupon || "—"}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="কুপনের অবস্থা">
            <ol className="ad-timeline">
              <li>
                <i className="ad-dot ad-tone-blue" aria-hidden="true" />
                <strong>স্পিন করে জিতেছেন</strong>
                <time>{when(r.created_at, true)}</time>
              </li>
              {r.order_code ? (
                <li>
                  <i className="ad-dot ad-tone-green" aria-hidden="true" />
                  <strong>কুপন দিয়ে অর্ডার {r.order_code}</strong>
                  <time>ব্যবহৃত</time>
                </li>
              ) : (
                <li>
                  <i className={`ad-dot ad-tone-${r.state === "expired" ? "red" : "amber"}`} aria-hidden="true" />
                  <strong>{r.state === "expired" ? "ব্যবহার ছাড়াই মেয়াদ শেষ" : "এখনো ব্যবহার করেননি"}</strong>
                  <time>মেয়াদ {dateOnly(r.expires_at)}</time>
                </li>
              )}
            </ol>
          </Panel>
        </div>

        <aside className="ad-view-side">
          <Panel title="অংশগ্রহণকারী">
            <Field label="নাম">{r.name}</Field>
            <Field label="মোবাইল">
              <a className="ad-phone" href={`tel:${r.phone}`}>{r.phone}</a>
              <button type="button" className="ad-icon-btn" aria-label="মোবাইল কপি" onClick={() => copy(r.phone)}>
                <Copy size={14} />
              </button>
            </Field>
            <Field label="অ্যাকাউন্ট">{r.linked ? "অ্যাকাউন্টে সংরক্ষিত" : "অ্যাকাউন্ট ছাড়া (গেস্ট)"}</Field>
            <Field label="ক্যাম্পেইন">{r.campaign}</Field>
          </Panel>
          <Panel title="কুপন">
            <Field label="কোড">
              <span className="ad-code">{r.coupon || "—"}</span>
              {r.coupon && (
                <button type="button" className="ad-icon-btn" aria-label="কুপন কপি" onClick={() => copy(r.coupon)}>
                  <Copy size={14} />
                </button>
              )}
            </Field>
            <Field label="অবস্থা"><Pill tone={st.tone}>{st.bn}</Pill></Field>
            <Field label="মেয়াদ">{dateOnly(r.expires_at)}</Field>
            <Field label="অর্ডার">{r.order_code || "এখনো ব্যবহার করেননি"}</Field>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
