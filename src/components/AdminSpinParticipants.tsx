import { useAppBack } from "@/lib/app-back";
import { useAdminText } from "@/lib/admin-language";
import {
  Users,
  Gift,
  TicketCheck,
  Clock3,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@/lib/query";
import { uiClient } from "@/lib/presentation";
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
const states: Record<string, string> = {
  all: "সব",
  available: "অব্যবহৃত",
  used: "ব্যবহৃত",
  expired: "মেয়াদ শেষ",
};
export function AdminSpinParticipants() {
  const t = useAdminText();
  const [page, setPage] = useState(0),
    [search, setSearch] = useState(""),
    [draft, setDraft] = useState(""),
    [state, setState] = useState("all");
  const [selected, setSelected] = useState<Row | null>(null);
  useAppBack(() => setSelected(null), !!selected, 20);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const returnTo = useRef<string | null>(null);
  useEffect(() => {
    if (selected) titleRef.current?.focus();
    else if (returnTo.current) {
      document.getElementById(returnTo.current)?.focus();
      returnTo.current = null;
    }
  }, [selected]);
  const q = useQuery({
    queryKey: ["admin-spin-participants", page, search, state],
    refetchInterval: 60000,
    queryFn: async () => {
      const r = await uiClient.rpc("admin_spin_participants", {
        _page: page,
        _search: search,
        _state: state,
      });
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
      return r.data as {
        summary: {
          total: number;
          people: number;
          used: number;
          available: number;
          expired: number;
          linked: number;
          campaigns: number;
          today: number;
        };
        prizes: {
          campaign: string;
          prize_id: string;
          name: string;
          coupon: string;
          won: number;
          used: number;
          available: number;
          expired: number;
        }[];
      };
    },
  });
  const summary = overview.data?.summary;
  const count = (n: number) => n.toLocaleString("bn-BD");
  const refresh = () => {
    void q.refetch();
    void overview.refetch();
  };
  if (selected) {
    const r = q.data?.rows.find((row) => row.id === selected.id) ?? selected;
    return (
      <section
        className="admin-record-view space-y-3"
        aria-label="অংশগ্রহণকারীর বিস্তারিত"
      >
        <button
          type="button"
          className="admin-back-link"
          onClick={() => setSelected(null)}
        >
          <ArrowLeft size={15} /> {t("অংশগ্রহণকারীর তালিকায় ফিরুন", "Back to participants")}
        </button>
        <h2 ref={titleRef} tabIndex={-1} className="text-lg font-semibold">
          {r.name} — {t("স্পিনের বিস্তারিত", "Spin details")}
        </h2>
        <div className="admin-spin-expanded">
          <dl className="admin-spin-detail-grid">
            <div>
              <dt>{t("নাম", "Name")}</dt>
              <dd>{r.name}</dd>
            </div>
            <div>
              <dt>{t("মোবাইল", "Phone")}</dt>
              <dd>
                <a href={"tel:" + r.phone}>{r.phone}</a>
              </dd>
            </div>
            <div>
              <dt>{t("ক্যাম্পেইন", "Campaign")}</dt>
              <dd>{r.campaign}</dd>
            </div>
            <div>
              <dt>{t("অ্যাকাউন্ট", "Account")}</dt>
              <dd>{r.linked ? "অ্যাকাউন্টে সংরক্ষিত" : "Guest Spin"}</dd>
            </div>
            <div>
              <dt>{t("স্পিনের সময়", "Spin time")}</dt>
              <dd>
                {new Date(r.created_at).toLocaleString("bn-BD", {
                  timeZone: "Asia/Dhaka",
                  hour12: true,
                })}
              </dd>
            </div>
            <div>
              <dt>{t("মেয়াদ", "Expiry")}</dt>
              <dd>
                {new Date(r.expires_at).toLocaleDateString("bn-BD", {
                  timeZone: "Asia/Dhaka",
                })}
              </dd>
            </div>
            <div>
              <dt>{t("কুপনের অবস্থা", "Coupon status")}</dt>
              <dd>{states[r.state] || r.state}</dd>
            </div>
          </dl>
          <section className="admin-spin-person-details">
            <div>
              {r.prize_details?.image && (
                <img
                  src={r.prize_details.image}
                  alt={r.prize}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
              <h4>{r.prize}</h4>
              <p>{r.prize_details?.details_bn || "আলাদা বিবরণ দেওয়া নেই।"}</p>
              <dl>
                <dt>{t("কুপন কোড", "Coupon code")}</dt>
                <dd>{r.coupon || "—"}</dd>
                <dt>{t("পুরস্কারের ধরন", "Reward type")}</dt>
                <dd>
                  {{
                    fixed: "টাকা ছাড়",
                    percent: "শতাংশ ছাড়",
                    delivery: "ডেলিভারি ছাড়",
                    offer: "অফার",
                    gift: "উপহার",
                  }[r.prize_details?.kind || ""] || "—"}
                </dd>
                {r.prize_details?.kind === "fixed" && (
                  <>
                    <dt>{t("ছাড়", "Discount")}</dt>
                    <dd>৳ {count(r.prize_details.value || 0)}</dd>
                  </>
                )}
                {r.prize_details?.kind === "percent" && (
                  <>
                    <dt>{t("ছাড়", "Discount")}</dt>
                    <dd>{count(r.prize_details.value || 0)}%</dd>
                  </>
                )}
                <dt>{t("সর্বনিম্ন কেনাকাটা", "Minimum spend")}</dt>
                <dd>
                  {r.prize_details
                    ? `৳ ${count(r.prize_details.minimum || 0)}`
                    : "—"}
                </dd>
                <dt>{t("অর্ডার", "Order")}</dt>
                <dd>{r.order_code || "এখনও ব্যবহার করেননি"}</dd>
              </dl>
            </div>
          </section>
        </div>
      </section>
    );
  }
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{t("স্পিন অংশগ্রহণকারী", "Spin participants")}</h2>
          <p className="mt-1 text-sm">
            নাম, মোবাইল নম্বর, জেতা পুরস্কার ও কুপনের ব্যবহার
          </p>
        </div>
        <button
          onClick={refresh}
          disabled={q.isFetching || overview.isFetching}
          className="rounded-xl border px-4 py-2 text-sm"
        >
          <RefreshCw size={14} /> রিফ্রেশ
        </button>
      </div>
      <div className="admin-spin-overview">
        <div className="admin-spin-section-title">
          <h3>{t("স্পিন ও পুরস্কারের হিসাব", "Spin and reward summary")}</h3>
          <span>সব ক্যাম্পেইন · পুরো সময়ের তথ্য</span>
        </div>
        {overview.isPending ? (
          <p role="status">হিসাব লোড হচ্ছে…</p>
        ) : overview.isError ? (
          <p role="alert" className="admin-report-error">
            স্পিনের মোট হিসাব লোড হয়নি। একটু পরে আবার চেষ্টা করুন; বারবার হলে ডেভেলপারকে জানান।
          </p>
        ) : (
          summary && (
            <>
              <div className="admin-spin-kpis">
                {[
                  {
                    label: "মোট স্পিন / পুরস্কার",
                    value: summary.total,
                    sub: `${count(summary.people)} জন স্বতন্ত্র অংশগ্রহণকারী`,
                    Icon: Users,
                  },
                  {
                    label: "অব্যবহৃত কুপন",
                    value: summary.available,
                    sub: "মেয়াদ আছে · ব্যবহার করা হয়নি",
                    Icon: Gift,
                  },
                  {
                    label: "ব্যবহৃত কুপন",
                    value: summary.used,
                    sub: summary.total
                      ? `${count(Math.round((summary.used / summary.total) * 100))}% কুপন ব্যবহৃত`
                      : "এখনও ব্যবহার হয়নি",
                    Icon: TicketCheck,
                  },
                  {
                    label: "মেয়াদ শেষ",
                    value: summary.expired,
                    sub: "ব্যবহার ছাড়াই মেয়াদ শেষ",
                    Icon: Clock3,
                  },
                ].map(({ label, value, sub, Icon }) => (
                  <article className="admin-metric-card" key={label}>
                    <div>
                      <p>{label}</p>
                      <strong>{count(value)}</strong>
                      <small>{sub}</small>
                    </div>
                    <span className="admin-kpi-icon">
                      <Icon size={20} />
                    </span>
                  </article>
                ))}
              </div>
              <div className="admin-spin-summary-strip">
                <span>
                  আজকের স্পিন <b>{count(summary.today)}</b>
                </span>
                <span>
                  {t("ক্যাম্পেইন", "Campaign")} <b>{count(summary.campaigns)}</b>
                </span>
                <span>
                  অ্যাকাউন্টে সংরক্ষিত <b>{count(summary.linked)}</b>
                </span>
              </div>
            </>
          )
        )}
      </div>
      {overview.data && (
        <section className="admin-spin-panel admin-spin-prize-report">
          <h3>{t("কোন পুরস্কার কতবার জিতেছেন", "Prize totals")}</h3>
          {!overview.data?.prizes.length ? (
            <p>এখনও কোনো পুরস্কারের তথ্য নেই।</p>
          ) : (
            <div className="admin-spin-rows">
              {overview.data.prizes.map((p) => (
                <details
                  key={p.campaign + "-" + p.prize_id + "-" + p.coupon}
                  className="admin-spin-row"
                >
                  <summary>
                    <span>
                      <strong>{p.name}</strong>
                      <small>
                        {p.campaign} · {p.coupon || "কুপন নেই"}
                      </small>
                    </span>
                    <span className="admin-spin-row-status">
                      {count(p.won)} বার জিতেছেন
                    </span>
                    <span className="admin-spin-row-toggle">
                      {t("বিস্তারিত", "Details")} <ChevronDown size={14} />
                    </span>
                  </summary>
                  <dl className="admin-spin-detail-grid">
                    <div>
                      <dt>{t("ক্যাম্পেইন", "Campaign")}</dt>
                      <dd>{p.campaign}</dd>
                    </div>
                    <div>
                      <dt>কুপন</dt>
                      <dd>{p.coupon || "—"}</dd>
                    </div>
                    <div>
                      <dt>জিতেছেন</dt>
                      <dd>{count(p.won)}</dd>
                    </div>
                    <div>
                      <dt>ব্যবহৃত</dt>
                      <dd>{count(p.used)}</dd>
                    </div>
                    <div>
                      <dt>অব্যবহৃত</dt>
                      <dd>{count(p.available)}</dd>
                    </div>
                    <div>
                      <dt>মেয়াদ শেষ</dt>
                      <dd>{count(p.expired)}</dd>
                    </div>
                  </dl>
                </details>
              ))}
            </div>
          )}
        </section>
      )}
      <section className="admin-spin-panel space-y-3">
        <div className="admin-spin-section-title">
          <h3>{t("অংশগ্রহণকারী ও বিজয়ী", "Participants and winners")}</h3>
          <span>নিচের Search ও Filter শুধু তালিকায় প্রযোজ্য</span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(0);
            setSearch(draft.trim());
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            aria-label="নাম / নম্বর / ক্যাম্পেইন খুঁজুন"
            value={draft}
            maxLength={100}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="নাম / নম্বর / ক্যাম্পেইন খুঁজুন"
            className="min-w-0 flex-1 rounded-xl border p-3 text-sm"
          />
          <button className="rounded-xl bg-primary px-4 py-2 text-sm text-white">
            {t("খুঁজুন", "Search")}
          </button>
          <select
            aria-label="কুপনের অবস্থা"
            value={state}
            onChange={(e) => {
              setPage(0);
              setState(e.target.value);
            }}
            className="rounded-xl border p-3 text-sm"
          >
            {Object.entries(states).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </form>
        {q.isPending ? (
          <p role="status">অংশগ্রহণকারীর তালিকা লোড হচ্ছে…</p>
        ) : q.isError ? (
          <p role="alert">
            তালিকা লোড হয়নি। একটু পরে আবার চেষ্টা করুন; বারবার হলে ডেভেলপারকে জানান।
          </p>
        ) : (
          <>
            <p className="text-sm">
              মোট {q.data?.total.toLocaleString("bn-BD")} জন
            </p>
            <div className="admin-spin-rows">
              {!!q.data?.rows.length && (
                <div className="admin-spin-row-head" aria-hidden="true">
                  <span>{t("নাম ও নম্বর", "Name and phone")}</span>
                  <span>{t("পুরস্কার ও কুপন", "Reward and coupon")}</span>
                  <span>{t("অবস্থা", "Status")}</span>
                  <span />
                </div>
              )}
              {q.data?.rows.map((r) => (
                <div key={r.id} className="admin-spin-row">
                  <button
                    type="button"
                    className="admin-spin-open"
                    id={"spin-participant-" + r.id}
                    onClick={(event) => {
                      returnTo.current = event.currentTarget.id;
                      setSelected(r);
                    }}
                  >
                    <span>
                      <strong>{r.name}</strong>
                      <small>{r.phone}</small>
                    </span>
                    <span className="admin-spin-row-prize">
                      <strong>{r.prize}</strong>
                      <small>{r.coupon || r.campaign}</small>
                    </span>
                    <span
                      className="admin-spin-row-status"
                      data-state={r.state}
                    >
                      {states[r.state] || r.state}
                    </span>
                    <span className="admin-spin-row-toggle">
                      {t("বিস্তারিত", "Details")} <ChevronRight size={14} />
                    </span>
                  </button>
                </div>
              ))}
            </div>
            {!q.data?.rows.length && <p>কোনো অংশগ্রহণকারী পাওয়া যায়নি।</p>}
            <div className="flex items-center justify-between gap-3">
              <button
                disabled={page === 0 || q.isFetching}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-xl border px-4 py-2 text-sm disabled:opacity-40"
              >
                {t("আগের পৃষ্ঠা", "Previous")}
              </button>
              <span className="text-sm">
                পৃষ্ঠা {(page + 1).toLocaleString("bn-BD")}
              </span>
              <button
                disabled={
                  q.isFetching || (page + 1) * 25 >= (q.data?.total || 0)
                }
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl border px-4 py-2 text-sm disabled:opacity-40"
              >
                {t("পরের পৃষ্ঠা", "Next")}
              </button>
            </div>
          </>
        )}
      </section>
    </section>
  );
}
