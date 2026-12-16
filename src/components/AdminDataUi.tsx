import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Shared pieces for the admin list screens (orders, coupons, spin): one look everywhere. */

export const bn = (n: number) => n.toLocaleString("bn-BD");
export const taka = (n: number) => `৳${n.toLocaleString("bn-BD")}`;

export type Tone = "amber" | "blue" | "violet" | "green" | "red" | "gray";

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`eca-pill eca-tone-${tone}`}>{children}</span>;
}

export function KpiCard({
  label,
  value,
  note,
  tone = "gray",
  icon,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
}) {
  return (
    <div className={`eca-kpi eca-kpi-${tone}`}>
      <div className="eca-kpi-top">
        <span className="eca-kpi-label">{label}</span>
        {icon && <span className="eca-kpi-icon">{icon}</span>}
      </div>
      <strong className="eca-kpi-value">{value}</strong>
      {note && <span className="eca-kpi-note">{note}</span>}
    </div>
  );
}

export function SegTabs<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: { key: T; label: string; count?: number | null; tone?: Tone }[];
  value: T;
  onChange: (key: T) => void;
  label: string;
}) {
  return (
    <div className="eca-tabs" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="tab"
          aria-selected={value === item.key}
          className={`eca-tab${value === item.key ? " is-active" : ""}`}
          onClick={() => onChange(item.key)}
        >
          {item.tone && <i className={`eca-dot eca-tone-${item.tone}`} aria-hidden="true" />}
          <span>{item.label}</span>
          {item.count != null && <span className="eca-tab-count">{bn(item.count)}</span>}
        </button>
      ))}
    </div>
  );
}

export function Pager({
  page,
  perPage,
  total,
  onPage,
  onPerPage,
  perPageOptions = [10, 25, 50, 100],
}: {
  page: number;
  perPage: number;
  total: number;
  onPage: (page: number) => void;
  onPerPage?: (n: number) => void;
  perPageOptions?: number[];
}) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total ? page * perPage + 1 : 0;
  const to = Math.min(total, (page + 1) * perPage);
  const around = [page - 1, page, page + 1].filter((p) => p > 0 && p < pages - 1);
  const list = [0, ...around, pages - 1].filter((p, i, all) => p >= 0 && all.indexOf(p) === i);
  return (
    <div className="eca-pager">
      <span className="eca-pager-info">
        {bn(total)}-এর মধ্যে {bn(from)}–{bn(to)}
      </span>
      {onPerPage && (
        <label className="eca-pager-size">
          প্রতি পাতায়
          <select value={perPage} onChange={(e) => onPerPage(Number(e.target.value))}>
            {perPageOptions.map((n) => (
              <option key={n} value={n}>
                {bn(n)}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="eca-pager-pages">
        <button type="button" aria-label="আগের পাতা" disabled={page === 0} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={16} />
        </button>
        {list.map((p, i) => (
          <span key={p} className="contents">
            {i > 0 && p - list[i - 1]! > 1 && <span className="eca-pager-gap">…</span>}
            <button
              type="button"
              className={p === page ? "is-active" : ""}
              aria-current={p === page ? "page" : undefined}
              onClick={() => onPage(p)}
            >
              {bn(p + 1)}
            </button>
          </span>
        ))}
        <button
          type="button"
          aria-label="পরের পাতা"
          disabled={page >= pages - 1}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`eca-panel ${className}`}>
      {(title || action) && (
        <header className="eca-panel-head">
          {title && <h3>{title}</h3>}
          {action}
        </header>
      )}
      <div className="eca-panel-body">{children}</div>
    </section>
  );
}

export function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`eca-field${wide ? " eca-field-wide" : ""}`}>
      <span>{label}</span>
      <div>{children}</div>
    </div>
  );
}

export function EmptyRow({ text }: { text: string }) {
  return <div className="eca-empty">{text}</div>;
}

/** "অর্ডার › 901394 › দেখুন" style trail; the first item goes back to the list. */
export function Crumbs({ back, onBack, items }: { back: string; onBack: () => void; items: string[] }) {
  return (
    <nav className="eca-crumbs" aria-label="অবস্থান">
      <button type="button" onClick={onBack}>{back}</button>
      {items.map((t, n) => (
        <span key={n}><i aria-hidden="true">›</i>{t}</span>
      ))}
    </nav>
  );
}

/** Figures shown side by side under a table: সাবটোটাল | ডেলিভারি | ডিসকাউন্ট | মোট. */
export function Totals({ items }: { items: { label: string; value: ReactNode; note?: ReactNode; strong?: boolean }[] }) {
  return (
    <dl className="eca-totals">
      {items.map((i) => (
        <div key={i.label} className={i.strong ? "is-total" : undefined}>
          <dt>{i.label}</dt>
          <dd>{i.value}</dd>
          {i.note ? <small>{i.note}</small> : null}
        </div>
      ))}
    </dl>
  );
}
