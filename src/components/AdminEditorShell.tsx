import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, ImageIcon, Languages, Loader2, type LucideIcon } from "lucide-react";
import { useAppBack } from "@/lib/app-back";

/**
 * One look for every admin editor: header with picture and status, short numbered tabs,
 * an optional Bangla/English switch, one card of fields, and a save bar that stays in view.
 */
export type ShellTab<T extends string = string> = {
  id: T;
  label: string;
  icon?: LucideIcon;
  error?: boolean;
};

export function AdminEditorShell<T extends string>({
  title,
  subtitle,
  thumb,
  thumbFit = "cover",
  headerRight,
  tabs,
  tab,
  onTab,
  lang,
  onLang,
  missingEn = 0,
  cardTitle,
  cardSub,
  children,
  aside,
  below,
  dirtyCount,
  saving,
  saveLabel = "সেভ করুন",
  onSave,
  onBack,
  extraActions,
  shellRef,
  backLabel = "তালিকা",
}: {
  title: string;
  subtitle?: string | undefined;
  thumb?: string | ReactNode | undefined;
  thumbFit?: "cover" | "contain" | undefined;
  headerRight?: ReactNode | undefined;
  tabs?: ShellTab<T>[] | undefined;
  tab?: T | undefined;
  onTab?: ((t: T) => void) | undefined;
  lang?: "bn" | "en" | undefined;
  onLang?: ((l: "bn" | "en") => void) | undefined;
  missingEn?: number | undefined;
  cardTitle?: string | undefined;
  cardSub?: string | undefined;
  children: ReactNode;
  aside?: ReactNode | undefined;
  below?: ReactNode | undefined;
  dirtyCount: number;
  saving?: boolean | undefined;
  saveLabel?: string | undefined;
  onSave: () => void;
  onBack: () => void;
  extraActions?: ReactNode | undefined;
  shellRef?: React.RefObject<HTMLDivElement | null> | undefined;
  backLabel?: string | undefined;
}) {
  const own = useRef<HTMLDivElement>(null);
  const root = shellRef ?? own;
  const dirty = dirtyCount > 0;
  const back = () => {
    if (dirty && !window.confirm("পরিবর্তন সেভ হয়নি। তবুও ফিরে যাবেন?")) return;
    onBack();
  };
  useAppBack(back, true, 30, backLabel);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useLayoutEffect(() => {
    const top = root.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight * 0.5)
      root.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);
  return (
    <div ref={root} className="eca-page eca-doc eca-ed">
      <header className="eca-doc-top">
        <button
          type="button"
          className="eca-doc-back"
          onClick={back}
          aria-label="তালিকায় ফিরে যান"
        >
          <ChevronLeft size={18} />
        </button>
        <div className={`eca-doc-avatar${thumbFit === "contain" ? " is-contain" : ""}`}>
          {typeof thumb === "string" ? (
            thumb ? (
              <img src={thumb} alt="" />
            ) : (
              <ImageIcon size={20} />
            )
          ) : (
            (thumb ?? <ImageIcon size={20} />)
          )}
        </div>
        <div className="eca-doc-id">
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {headerRight}
      </header>

      {(tabs?.length || onLang) && (
        <div className="eca-doc-bar">
          {tabs && tabs.length > 1 ? (
            <nav className="eca-doc-tabs" aria-label="অংশ">
              {tabs.map((t, i) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-current={tab === t.id ? "step" : undefined}
                    className={`eca-doc-tab${tab === t.id ? " is-on" : ""}${t.error ? " has-error" : ""}`}
                    onClick={() => onTab?.(t.id)}
                  >
                    <span className="eca-doc-tab-no">{i + 1}</span>
                    {Icon && <Icon size={16} />}
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>
          ) : (
            <span />
          )}
          {onLang && (
            <div className="eca-doc-lang" role="radiogroup" aria-label="কোন ভাষার লেখা">
              <Languages size={15} />
              {(["bn", "en"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  role="radio"
                  aria-checked={lang === l}
                  className={lang === l ? "is-on" : ""}
                  onClick={() => onLang(l)}
                >
                  {l === "bn" ? "বাংলা" : "English"}
                  {l === "en" && missingEn > 0 && (
                    <em title="বাংলা আছে কিন্তু English নেই">{missingEn}</em>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className={aside ? "eca-ed-layout" : undefined}>
        <section className="eca-doc-card">
          {cardTitle && (
            <div className="eca-doc-card-head">
              <h4>{cardTitle}</h4>
              {(cardSub || lang === "en") && (
                <p>
                  {cardSub}
                  {lang === "en" ? `${cardSub ? " · " : ""}English-এ লেখা হচ্ছে` : ""}
                </p>
              )}
            </div>
          )}
          {children}
        </section>
        {aside && <aside className="eca-ed-aside">{aside}</aside>}
      </div>

      {below}

      <footer className={`eca-doc-save${dirty ? " is-dirty" : ""}`}>
        <span>
          {dirty
            ? `${dirtyCount.toLocaleString("bn-BD")}টি পরিবর্তন সেভ হয়নি`
            : "সব পরিবর্তন সেভ করা আছে"}
        </span>
        <div>
          {extraActions}
          <button type="button" className="eca-doc-btn is-ghost" onClick={back}>
            বাতিল
          </button>
          <button
            type="button"
            className="eca-doc-btn is-primary"
            disabled={saving}
            onClick={onSave}
          >
            {saving && <Loader2 size={15} className="animate-spin" />}
            {saving ? "সেভ হচ্ছে…" : saveLabel}
          </button>
        </div>
      </footer>
    </div>
  );
}

/** Grid of fields inside a card. */
export function EdGrid({ children, pad = true }: { children: ReactNode; pad?: boolean }) {
  return <div className={`eca-doc-grid${pad ? "" : " is-flush"}`}>{children}</div>;
}

export function EdField({
  label,
  required,
  hint,
  wide,
  note,
  children,
  as = "label",
}: {
  label: ReactNode;
  required?: boolean | undefined;
  hint?: ReactNode | undefined;
  wide?: boolean | undefined;
  note?: ReactNode | undefined;
  children: ReactNode;
  as?: "label" | "div" | undefined;
}) {
  const Tag = as;
  return (
    <Tag className={`eca-doc-field${wide ? " is-wide" : ""}`}>
      <span className="eca-doc-label">
        {label}
        {required && <b aria-hidden="true">*</b>}
        {note && <small>{note}</small>}
      </span>
      {children}
      {hint && <span className="eca-doc-hint">{hint}</span>}
    </Tag>
  );
}

export function EdInput({
  value,
  onChange,
  check,
  type = "text",
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: unknown;
  onChange: (s: string) => void;
  check?: string | undefined;
}) {
  return (
    <input
      {...rest}
      type={type}
      data-check={check}
      className={`eca-doc-input ${rest.className ?? ""}`}
      value={value == null ? "" : String(value)}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function EdArea({
  value,
  onChange,
  check,
  max = 360,
  ...rest
}: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange"> & {
  value: unknown;
  onChange: (s: string) => void;
  check?: string | undefined;
  max?: number | undefined;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const text = value == null ? "" : String(value);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, max)}px`;
  }, [text, max]);
  return (
    <textarea
      ref={ref}
      rows={2}
      {...rest}
      data-check={check}
      className={`eca-doc-input ${rest.className ?? ""}`}
      value={text}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function EdSelect({
  value,
  onChange,
  options,
  check,
}: {
  value: string;
  onChange: (s: string) => void;
  options: [string, string][];
  check?: string | undefined;
}) {
  return (
    <select
      data-check={check}
      className="eca-doc-input eca-ed-select"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map(([k, l]) => (
        <option key={k} value={k}>
          {l}
        </option>
      ))}
    </select>
  );
}

/** Small segmented choice (e.g. দেখানো / লুকানো). */
export function EdSeg<V extends string>({
  value,
  onChange,
  options,
  label,
  tones,
}: {
  value: V;
  onChange: (v: V) => void;
  options: [V, string][];
  label: string;
  tones?: Partial<Record<V, "green" | "amber" | "red" | "gray">> | undefined;
}) {
  return (
    <div className="eca-doc-seg eca-ed-seg" role="radiogroup" aria-label={label}>
      {options.map(([k, l]) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          data-tone={tones?.[k]}
          className={value === k ? "is-on" : ""}
          onClick={() => onChange(k)}
        >
          {tones?.[k] && <i />}
          {l}
        </button>
      ))}
    </div>
  );
}

/** A setting row with title, short text and a switch on the right. */
export function EdSwitch({
  title,
  text,
  checked,
  onChange,
  wide = true,
}: {
  title: string;
  text?: string | undefined;
  checked: boolean;
  onChange: (v: boolean) => void;
  wide?: boolean | undefined;
}) {
  return (
    <label className={`eca-ed-switch${wide ? " is-wide" : ""}${checked ? " is-on" : ""}`}>
      <span>
        <strong>{title}</strong>
        {text && <small>{text}</small>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <i aria-hidden="true" />
    </label>
  );
}

/** A titled block inside a card, for media and lists. */
export function EdBlock({
  title,
  text,
  action,
  children,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="eca-ed-block">
      <div className="eca-ed-block-head">
        <span>
          <strong>{title}</strong>
          {text && <small>{text}</small>}
        </span>
        {action}
      </div>
      {children}
    </div>
  );
}
