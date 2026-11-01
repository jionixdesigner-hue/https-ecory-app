import {
  ArrowUpRight,
  Clock3,
  PackageCheck,
  PackageX,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { BDT } from "@/lib/store";
export type OverviewReport = {
  summary: {
    count: number;
    total: number;
    delivered_count: number;
    delivered_total: number;
    cancelled_count: number;
    cancelled_total: number;
    open_count: number;
    open_total: number;
    active_total: number;
  };
  daily: { day: string; count: number; total: number }[];
  statuses: { status: string; count: number; total: number }[];
};
const number = (v: number) => v.toLocaleString("bn-BD");
export function AdminReportOverview({ report }: { report: OverviewReport }) {
  const s = report.summary;
  const maximum = Math.max(...report.daily.map((d) => d.total), 1);
  const points = report.daily.map((d, i, a) => [
    22 + (i * 556) / Math.max(a.length - 1, 1),
    150 - (d.total / maximum) * 115,
  ]);
  const line = points.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const area = points.length > 1 ? `${line} L578,165 L22,165 Z` : "";
  const rate = s.count ? Math.round((s.delivered_count / s.count) * 100) : 0;
  return (
    <div className="admin-overview-layout">
      <section className="admin-overview-hero">
        <div className="admin-overview-title">
          <div>
            <span>BUSINESS OVERVIEW</span>
            <h3>ব্যবসার এক নজর</h3>
          </div>
          <TrendingUp size={23} />
        </div>
        <div className="admin-hero-value">
          <strong>{BDT(s.total)}</strong>
          <span>নির্বাচিত সময়ের মোট অর্ডার মূল্য</span>
        </div>
        {points.length ? (
          <svg
            role="img"
            aria-label="প্রতিদিনের অর্ডার মূল্যের চার্ট"
            viewBox="0 0 600 182"
            className="admin-overview-chart"
          >
            <defs>
              <linearGradient id="admin-order-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="white" stopOpacity="0.3" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[45, 100, 155].map((y) => (
              <line key={y} x1="22" x2="578" y1={y} y2={y} stroke="white" strokeOpacity="0.13" />
            ))}
            {area && <path d={area} fill="url(#admin-order-area)" />}
            <path d={line} fill="none" stroke="#e0f8b6" strokeWidth="3" strokeLinejoin="round" />
            {[0, Math.floor((report.daily.length - 1) / 2), report.daily.length - 1]
              .filter((n, i, a) => a.indexOf(n) === i)
              .map((i) => (
                <text
                  key={i}
                  x={points[i]?.[0]}
                  y="180"
                  fill="white"
                  fillOpacity="0.8"
                  fontSize="10"
                  textAnchor="middle"
                >
                  {report.daily[i]?.day.slice(5)}
                </text>
              ))}
            {points.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={points.length === 1 ? 5 : 3} fill="#e0f8b6">
                <title>
                  {report.daily[i]!.day}: {BDT(report.daily[i]!.total)}
                </title>
              </circle>
            ))}
          </svg>
        ) : (
          <div className="admin-chart-empty">এই সময়ে কোনো অর্ডার নেই</div>
        )}
        <div className="admin-hero-footer">
          <div>
            <span>মোট অর্ডার</span>
            <b>{number(s.count)} টি</b>
          </div>
          <div>
            <span>বাতিল বাদে মূল্য</span>
            <b>{BDT(s.active_total)}</b>
          </div>
          <div>
            <span>ডেলিভারির হার</span>
            <b>{number(rate)}%</b>
          </div>
        </div>
      </section>
      <aside className="admin-overview-side">
        <div className="admin-insight-card">
          <div className="admin-insight-top">
            <PackageCheck size={23} />
            <span>ডেলিভারড অর্ডার</span>
          </div>
          <strong>{BDT(s.delivered_total)}</strong>
          <p>{number(s.delivered_count)} টি অর্ডার</p>
          <div className="admin-progress">
            <i style={{ width: rate + "%" }} />
          </div>
          <small>মোট অর্ডারের {number(rate)}%</small>
        </div>
        <div className="admin-insight-card is-soft">
          <div className="admin-insight-top">
            <Clock3 size={22} />
            <span>চলমান অর্ডার</span>
            <ArrowUpRight size={18} />
          </div>
          <strong>{number(s.open_count)} টি</strong>
          <p>{BDT(s.open_total)} অর্ডার মূল্য</p>
        </div>
      </aside>
      <div className="admin-kpi-row">
        {[
          {
            label: "অর্ডার এসেছে",
            value: number(s.count) + " টি",
            detail: BDT(s.total),
            icon: ShoppingBag,
          },
          {
            label: "ডেলিভারি সম্পন্ন",
            value: number(s.delivered_count) + " টি",
            detail: BDT(s.delivered_total),
            icon: PackageCheck,
          },
          {
            label: "বাতিল হয়েছে",
            value: number(s.cancelled_count) + " টি",
            detail: BDT(s.cancelled_total),
            icon: PackageX,
          },
        ].map((c) => (
          <article key={c.label}>
            <div className="admin-kpi-icon">
              <c.icon size={23} />
            </div>
            <span>{c.label}</span>
            <strong>{c.value}</strong>
            <p>{c.detail}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
