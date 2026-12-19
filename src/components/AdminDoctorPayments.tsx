import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Check,
  CreditCard,
  ExternalLink,
  Link2,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { doctorPaymentMode, safeDoctorPaymentLink } from "@/lib/doctor-payment-link";
import { flagFields } from "@/lib/field-validation";

type Row = Record<string, unknown>;
const str = (v: unknown) => (v == null ? "" : String(v));
const FEE_KEYS = [
  "consultation_free",
  "consultation_fee",
  "in_person_free",
  "in_person_fee",
  "followup_fee",
  "followup_days",
  "consultation_payment_url",
] as const;
type Fees = Record<(typeof FEE_KEYS)[number], unknown>;
/** A fee of 0 means free, whatever the old switch said. */
const pick = (d: Row): Fees => {
  const f = Object.fromEntries(FEE_KEYS.map((k) => [k, d[k] ?? null])) as Fees;
  if (f.consultation_fee === 0) f.consultation_free = true;
  if (f.in_person_fee === 0) f.in_person_free = true;
  return f;
};
const amount = (s: string) =>
  s.trim() === "" ? null : Number(s.replace(/[০-৯]/g, (c) => String("০১২৩৪৫৬৭৮৯".indexOf(c))));
const SECRETS = "https://supabase.com/dashboard/project/zscgpczuneuqltbrgnck/functions/secrets";

/** General method for collecting doctor fees: gateway/API or a payment link. */
function PaymentMethod() {
  const qc = useQueryClient();
  const [init, setInit] = useState<Row | null>(null);
  const [v, setV] = useState<Row | null>(null);
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<"" | "ok" | "off">("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    void supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .single()
      .then(({ data, error }) => {
        if (error) return void toast.error(error.message);
        setInit(data as Row);
        setV(data as Row);
      });
  }, []);
  if (!v || !init) return <div className="eca-pay-card is-loading">লোড হচ্ছে…</div>;
  const mode = doctorPaymentMode(v);
  const provider = v["doctor_gateway_provider"] === "sslcommerz" ? "sslcommerz" : "bkash";
  const linkInput = str(v["doctor_bkash_payment_link"]).trim();
  const keys = ["doctor_payment_mode", "doctor_gateway_provider", "doctor_bkash_payment_link"];
  const dirty = keys.some((k) => str(v[k]) !== str(init[k]));
  const set = (k: string, value: unknown) => setV({ ...v, [k]: value });
  async function check() {
    setChecking(true);
    try {
      const r = await supabase.functions.invoke("doctor-payment-start", {
        body: { action: "ready", provider },
      });
      setStatus(r.error || r.data?.ready !== true ? "off" : "ok");
    } finally {
      setChecking(false);
    }
  }
  async function save() {
    const link = safeDoctorPaymentLink(linkInput);
    if (
      flagFields({
        doctor_bkash_payment_link:
          (mode === "link" || linkInput) &&
          !link &&
          "https:// দিয়ে শুরু হওয়া সঠিক পেমেন্ট লিংক দিন",
      })
    )
      return;
    const update = {
      doctor_payment_mode: mode,
      doctor_gateway_provider: provider,
      doctor_bkash_payment_link: link,
    };
    setSaving(true);
    try {
      const { error } = await supabase
        .from("site_settings")
        .update(update as never)
        .eq("id", 1);
      if (error) throw error;
      const saved = { ...v, ...update };
      setV(saved);
      setInit(saved);
      await qc.invalidateQueries({ queryKey: ["settings"] });
      toast.success("পেমেন্ট পদ্ধতি সেভ হয়েছে");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="eca-pay-card">
      <header className="eca-pay-head">
        <div>
          <h4>পেমেন্ট পদ্ধতি</h4>
          <p>যে ডাক্তারের ফি আছে, রোগী কীভাবে টাকা দেবেন। সব ডাক্তারের জন্য একই।</p>
        </div>
        {dirty && <span className="eca-pay-dirty">সেভ হয়নি</span>}
      </header>
      <div className="eca-pay-modes" role="radiogroup" aria-label="পেমেন্ট পদ্ধতি">
        {(
          [
            [
              "gateway",
              ShieldCheck,
              "Payment Gateway / API",
              "bKash Merchant API বা SSLCommerz — টাকা দিলে নিজে থেকে Paid হবে",
            ],
            [
              "link",
              Link2,
              "Payment Link",
              "bKash লিংকে টাকা দিয়ে রোগী TrxID দেবেন, আপনারা মিলিয়ে Paid করবেন",
            ],
          ] as const
        ).map(([key, Icon, title, text]) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={mode === key}
            className={`eca-pay-mode${mode === key ? " is-on" : ""}`}
            onClick={() => set("doctor_payment_mode", key)}
          >
            <Icon size={20} />
            <span>
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
            <i aria-hidden="true">{mode === key && <Check size={13} />}</i>
          </button>
        ))}
      </div>
      {mode === "gateway" ? (
        <div className="eca-pay-detail">
          <div className="eca-pay-seg" role="radiogroup" aria-label="পেমেন্ট কোম্পানি">
            {(
              [
                ["bkash", "bKash Merchant API"],
                ["sslcommerz", "SSLCommerz"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={provider === key}
                className={provider === key ? "is-on" : ""}
                onClick={() => {
                  set("doctor_gateway_provider", key);
                  setStatus("");
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="eca-pay-check">
            <button
              type="button"
              className="eca-doc-btn is-ghost"
              disabled={checking}
              onClick={() => void check()}
            >
              {checking ? <Loader2 size={14} className="animate-spin" /> : <CreditCard size={14} />}
              {checking ? "দেখা হচ্ছে…" : "চালু আছে কিনা দেখুন"}
            </button>
            {status && (
              <span className={`eca-pay-status is-${status}`} role="status">
                {status === "ok"
                  ? "চালু আছে — সার্ভারে কী পাওয়া গেছে"
                  : "এখনও চালু নয় — কী (key) বসানো বাকি"}
              </span>
            )}
          </div>
          <details className="eca-pay-dev">
            <summary>ডেভেলপারের জন্য: কী কোথায় বসাবেন</summary>
            <p>
              {provider === "bkash"
                ? "Supabase → Edge Function Secrets-এ BKASH_APP_KEY, BKASH_APP_SECRET, BKASH_USERNAME, BKASH_PASSWORD দিন। লাইভ হলে BKASH_LIVE=true।"
                : "Supabase → Edge Function Secrets-এ SSLCommerz Store ID ও Store Password দিন।"}
            </p>
            <a href={SECRETS} target="_blank" rel="noopener noreferrer">
              সেটআপ পাতা খুলুন <ExternalLink size={12} />
            </a>
          </details>
        </div>
      ) : (
        <div className="eca-pay-detail">
          <label className="eca-doc-field is-wide">
            <span className="eca-doc-label">সাধারণ পেমেন্ট লিংক</span>
            <input
              className="eca-doc-input"
              data-check="doctor_bkash_payment_link"
              placeholder="https://shop.bkash.com/…"
              value={str(v["doctor_bkash_payment_link"])}
              onChange={(e) => set("doctor_bkash_payment_link", e.target.value)}
            />
            <span className="eca-doc-hint">
              কোনো ডাক্তারের নিজের লিংক না থাকলে এটা ব্যবহার হবে।
            </span>
          </label>
        </div>
      )}
      <footer className="eca-pay-foot">
        <button
          type="button"
          className="eca-doc-btn is-ghost"
          disabled={!dirty}
          onClick={() => setV(init)}
        >
          বাতিল
        </button>
        <button
          type="button"
          className="eca-doc-btn is-primary"
          disabled={!dirty || saving}
          onClick={() => void save()}
        >
          {saving && <Loader2 size={14} className="animate-spin" />}
          সেভ করুন
        </button>
      </footer>
    </section>
  );
}

function FeeCell({
  label,
  free,
  fee,
  freeKey,
  feeKey,
  onChange,
}: {
  label: string;
  free: boolean;
  fee: unknown;
  freeKey: string;
  feeKey: string;
  onChange: (patch: Partial<Fees>) => void;
}) {
  return (
    <div className="eca-fee-cell">
      <span className="eca-fee-label">{label}</span>
      <div className="eca-fee-seg" role="radiogroup" aria-label={label}>
        <button
          type="button"
          role="radio"
          aria-checked={free}
          className={free ? "is-on" : ""}
          onClick={() => onChange({ [freeKey]: true, [feeKey]: 0 } as Partial<Fees>)}
        >
          ফ্রি
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={!free}
          className={!free ? "is-on" : ""}
          onClick={() =>
            onChange({ [freeKey]: false, [feeKey]: Number(fee) > 0 ? fee : null } as Partial<Fees>)
          }
        >
          টাকা
        </button>
      </div>
      {!free && (
        <label className="eca-fee-money" data-field-frame>
          <span>৳</span>
          <input
            data-check={feeKey}
            inputMode="numeric"
            placeholder="0"
            value={str(fee)}
            onChange={(e) => onChange({ [feeKey]: amount(e.target.value) } as Partial<Fees>)}
          />
        </label>
      )}
    </div>
  );
}

function DoctorFeeRow({ doctor, onSaved }: { doctor: Row; onSaved: () => void }) {
  const [base] = useState<Fees>(
    () => Object.fromEntries(FEE_KEYS.map((k) => [k, doctor[k] ?? null])) as Fees,
  );
  const [init, setInit] = useState<Fees>(base);
  // Shown normalised (fee 0 = free) but only counts as a change when the admin edits something.
  const [v, setV] = useState<Fees>(() => pick(doctor));
  const [saving, setSaving] = useState(false);
  const id = str(doctor["id"]);
  const dirty = JSON.stringify(v) !== JSON.stringify(pick(init as Row));
  const phoneFree = v.consultation_free === true;
  const roomFree = v.in_person_free === true;
  const change = (patch: Partial<Fees>) => setV((cur) => ({ ...cur, ...patch }));
  const scope = () => document.getElementById(`fee-${id}`);
  async function save() {
    const link = str(v.consultation_payment_url).trim();
    const bad = (x: unknown) => x == null || !Number.isInteger(Number(x)) || Number(x) <= 0;
    const errors = {
      consultation_fee: !phoneFree && bad(v.consultation_fee) && "টাকার পরিমাণ দিন, অথবা ফ্রি করুন",
      in_person_fee: !roomFree && bad(v.in_person_fee) && "টাকার পরিমাণ দিন, অথবা ফ্রি করুন",
      followup_fee:
        v.followup_fee != null &&
        !(Number.isInteger(Number(v.followup_fee)) && Number(v.followup_fee) >= 0) &&
        "সঠিক টাকা দিন",
      followup_days:
        v.followup_days != null &&
        !(Number.isInteger(Number(v.followup_days)) && Number(v.followup_days) > 0) &&
        "১ দিন বা বেশি দিন",
      consultation_payment_url:
        !!link && !safeDoctorPaymentLink(link) && "https:// দিয়ে শুরু হওয়া সঠিক লিংক দিন",
    };
    if (flagFields(errors, scope())) return;
    const patch: Fees = {
      ...v,
      consultation_free: phoneFree,
      consultation_fee: phoneFree ? 0 : Number(v.consultation_fee),
      in_person_free: roomFree,
      in_person_fee: roomFree ? 0 : Number(v.in_person_fee),
      consultation_payment_url: link ? safeDoctorPaymentLink(link) : "",
    };
    setSaving(true);
    try {
      const { error } = await supabase
        .from("doctors")
        .update(patch as never)
        .eq("id", id);
      if (error) throw error;
      setInit(patch);
      setV(patch);
      toast.success(`${str(doctor["name"])} — ফি সেভ হয়েছে`);
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <article id={`fee-${id}`} className={`eca-fee-row${dirty ? " is-dirty" : ""}`}>
      <div className="eca-fee-who">
        <span className="eca-fee-avatar">
          {str(doctor["photo"]) ? (
            <img
              src={str(doctor["photo"])}
              alt=""
              style={{ objectPosition: str(doctor["profile_position"]) || "center top" }}
            />
          ) : (
            <Stethoscope size={18} />
          )}
        </span>
        <span>
          <strong>{str(doctor["name"]) || "নাম নেই"}</strong>
          <small>{str(doctor["specialty_bn"]) || str(doctor["degree"])}</small>
        </span>
      </div>
      <FeeCell
        label="ফোনে পরামর্শ"
        free={phoneFree}
        fee={v.consultation_fee}
        freeKey="consultation_free"
        feeKey="consultation_fee"
        onChange={change}
      />
      <FeeCell
        label="সরাসরি দেখানো"
        free={roomFree}
        fee={v.in_person_fee}
        freeKey="in_person_free"
        feeKey="in_person_fee"
        onChange={change}
      />
      <div className="eca-fee-cell">
        <span className="eca-fee-label">ফলো-আপ</span>
        <div className="eca-fee-follow">
          <label className="eca-fee-money" data-field-frame>
            <span>৳</span>
            <input
              data-check="followup_fee"
              inputMode="numeric"
              placeholder="0"
              value={str(v.followup_fee)}
              onChange={(e) => change({ followup_fee: amount(e.target.value) })}
            />
          </label>
          <label className="eca-fee-money is-days" data-field-frame>
            <input
              data-check="followup_days"
              inputMode="numeric"
              placeholder="7"
              value={str(v.followup_days)}
              onChange={(e) => change({ followup_days: amount(e.target.value) })}
            />
            <span>দিনে</span>
          </label>
        </div>
      </div>
      <div className="eca-fee-cell is-link">
        <span className="eca-fee-label">
          নিজের পেমেন্ট লিংক <small>ঐচ্ছিক</small>
        </span>
        <input
          className="eca-doc-input"
          data-check="consultation_payment_url"
          placeholder="খালি = সাধারণ লিংক"
          value={str(v.consultation_payment_url)}
          onChange={(e) => change({ consultation_payment_url: e.target.value })}
        />
      </div>
      <div className="eca-fee-actions">
        {dirty ? (
          <>
            <button
              type="button"
              className="eca-doc-btn is-icon"
              title="আগের মতো করুন"
              aria-label="আগের মতো করুন"
              onClick={() => setV(pick(init as Row))}
            >
              <RotateCcw size={14} />
            </button>
            <button
              type="button"
              className="eca-doc-btn is-primary"
              disabled={saving}
              onClick={() => void save()}
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              সেভ
            </button>
          </>
        ) : (
          <span className="eca-fee-saved">
            <Check size={14} /> সেভ করা
          </span>
        )}
      </div>
    </article>
  );
}

export function AdminDoctorPayments() {
  const qc = useQueryClient();
  const {
    data = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["admin", "doctors", "fees"],
    queryFn: async () => {
      const r = await supabase
        .from("doctors")
        .select("*")
        .order("created_at", { ascending: false });
      if (r.error) throw r.error;
      return (r.data ?? []) as Row[];
    },
  });
  const counts = useMemo(() => {
    const free = data.filter(
      (d) => d["consultation_free"] === true || Number(d["consultation_fee"]) === 0,
    ).length;
    return { free, paid: data.length - free };
  }, [data]);
  return (
    <div className="eca-page eca-doc eca-pay">
      <PaymentMethod />
      <section className="eca-pay-card">
        <header className="eca-pay-head">
          <div>
            <h4>প্রতিটি ডাক্তারের ফি</h4>
            <p>ফ্রি না টাকা, কত টাকা, ফলো-আপ — প্রতিটি সারি আলাদা সেভ হয়।</p>
          </div>
          {!!data.length && (
            <span className="eca-pay-count">
              {counts.free.toLocaleString("bn-BD")} ফ্রি · {counts.paid.toLocaleString("bn-BD")}{" "}
              টাকা লাগে
            </span>
          )}
        </header>
        {isLoading && <p className="eca-pay-empty">লোড হচ্ছে…</p>}
        {isError && (
          <p className="eca-pay-empty">
            তালিকা আসেনি।{" "}
            <button type="button" className="eca-link" onClick={() => void refetch()}>
              আবার চেষ্টা করুন
            </button>
          </p>
        )}
        {!isLoading && !isError && !data.length && (
          <p className="eca-pay-empty">এখনো কোনো ডাক্তার নেই।</p>
        )}
        <div className="eca-fee-list">
          {data.map((d) => (
            <DoctorFeeRow
              key={str(d["id"])}
              doctor={d}
              onSaved={() => {
                void qc.invalidateQueries({ queryKey: ["admin", "doctors"] });
                void qc.invalidateQueries({ queryKey: ["doctors"] });
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
