import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check } from "lucide-react";
import { Shell } from "@/components/Shell";
import { BDT, useStore, type DictKey } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/track")({
  validateSearch: (s: Record<string, unknown>) => ({ code: typeof s["code"] === "string" ? s["code"] : undefined }),
  head: () => ({
    meta: [
      { title: "অর্ডার ট্র্যাকিং — ইকোরি" },
      { name: "description", content: "অর্ডার কোড ও মোবাইল নম্বর দিয়ে আপনার অর্ডারের অবস্থা দেখুন।" },
      { property: "og:title", content: "অর্ডার ট্র্যাকিং — ইকোরি" },
      { property: "og:description", content: "অর্ডার কোড ও মোবাইল নম্বর দিয়ে আপনার অর্ডারের অবস্থা দেখুন।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Track,
});

const STEPS = ["pending", "confirmed", "shipped", "delivered"] as const;
type Result = { code: string; status: string; total: number; items: { name: string; qty: number }[] };

function Track() {
  const { t } = useStore();
  const search = Route.useSearch();
  const [code, setCode] = useState(search.code ?? "");
  const [phone, setPhone] = useState("");
  const [res, setRes] = useState<Result | null | "none">(null);

  const go = async () => {
    const { data } = await supabase.rpc("track_order", { _code: code, _phone: phone });
    const row = (data as unknown as Result[] | null)?.[0];
    setRes(row ?? "none");
  };
  const input = "w-full rounded-2xl bg-card px-4 py-3 text-sm shadow-pill outline-none focus:ring-2 focus:ring-ring";
  const idx = res && res !== "none" ? STEPS.indexOf(res.status as (typeof STEPS)[number]) : -1;

  return (
    <Shell title={t("track")}>
      <div className="space-y-2.5">
        <input className={input} placeholder={t("orderCode2")} value={code} onChange={(e) => setCode(e.target.value)} />
        <input className={input} placeholder={t("phone")} value={phone} onChange={(e) => setPhone(e.target.value)} />
        <button onClick={go} className="w-full rounded-full bg-ink py-3.5 font-semibold text-background">{t("trackBtn")}</button>
      </div>
      {res === "none" && <p className="mt-6 text-center text-muted-foreground">{t("notFound")}</p>}
      {res && res !== "none" && (
        <div className="mt-6 rounded-4xl bg-card p-5 shadow-soft">
          <p className="text-lg font-extrabold">{res.code}</p>
          {res.status === "cancelled" ? (
            <p className="mt-3 font-semibold text-destructive">{t("cancelled")}</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {STEPS.map((s, i) => (
                <li key={s} className="flex items-center gap-3">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full ${i <= idx ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                    {i <= idx && <Check className="h-4 w-4" />}
                  </span>
                  <span className={i <= idx ? "font-semibold" : "text-muted-foreground"}>{t(s as DictKey)}</span>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-4 border-t pt-3 text-sm">
            {res.items.map((it, i) => <p key={i}>{it.name} × {it.qty}</p>)}
            <p className="mt-2 font-bold">{t("total")}: {BDT(res.total)}</p>
          </div>
        </div>
      )}
    </Shell>
  );
}
