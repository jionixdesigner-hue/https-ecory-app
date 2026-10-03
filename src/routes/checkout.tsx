import { NumberText } from "@/components/NumberText";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { ProductImageBox } from "@/components/ProductImageBox";
import { Shell } from "@/components/Shell";
import { OrderBar } from "@/components/OrderBar";
import { Star } from "lucide-react";
import { useReviews } from "@/components/ReviewGallery";
import { offerPrice, reviewStats } from "@/lib/merchandising";
import {
  BDT,
  deliveryFee,
  pick,
  productVariants,
  useProducts,
  useSettings,
  useStore,
} from "@/lib/store";
import { useSession } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

type Search = { buy?: string | undefined; variant?: string | undefined; qty?: number | undefined };

export const Route = createFileRoute("/checkout")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    buy: typeof s["buy"] === "string" ? s["buy"] : undefined,
    variant: typeof s["variant"] === "string" ? s["variant"] : undefined,
    qty: typeof s["qty"] === "number" ? Math.max(1, Math.min(99, s["qty"])) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "চেকআউট — ইকোরি" },
      { name: "description", content: "ঠিকানা ও পেমেন্ট দিয়ে ইকোরি অর্ডার সম্পন্ন করুন।" },
      { property: "og:title", content: "চেকআউট — ইকোরি" },
      { property: "og:description", content: "ঠিকানা ও পেমেন্ট দিয়ে ইকোরি অর্ডার সম্পন্ন করুন।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Checkout,
});

type Pay = "cod" | "bkash" | "nagad" | "online";

function Checkout() {
  const search = Route.useSearch();
  const { t, lang, cart, clear } = useStore();
  const { data: products = [] } = useProducts();
  const { data: s } = useSettings();
  const { data: reviews = [] } = useReviews();
  const { user } = useSession();
  const [f, setF] = useState({ name: "", phone: "", address: "", note: "", trx: "" });
  const [area, setArea] = useState<"dhaka" | "outside">("dhaka");
  const [pay, setPay] = useState<Pay>("cod");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const lock = useRef(false);

  const items = useMemo(
    () =>
      search.buy ? [{ id: search.buy, variantId: search.variant, qty: search.qty ?? 1 }] : cart,
    [search, cart],
  );
  const lines = items
    .map((c) => {
      const p = products.find((x) => x.id === c.id);
      const variant = p ? productVariants(p).find((v) => v.id === c.variantId) : undefined;
      return { ...c, p, variant, price: variant?.price ?? p?.price ?? 0 };
    })
    .filter((l) => l.p);
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const fee = deliveryFee(s, area, subtotal);
  const payNumber =
    pay === "bkash" ? s?.bkash : pay === "nagad" ? s?.nagad : pay === "online" ? s?.bkash : "";

  // Prefill from default saved address / profile
  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: a }, { data: pr }] = await Promise.all([
        supabase.from("addresses").select("*").eq("is_default", true).maybeSingle(),
        supabase.from("profiles").select("full_name, phone").maybeSingle(),
      ]);
      setF((cur) => ({
        ...cur,
        name: cur.name || a?.name || pr?.full_name || "",
        phone: cur.phone || a?.phone || pr?.phone || "",
        address: cur.address || a?.address || "",
      }));
      if (a?.area === "outside" || a?.area === "dhaka") setArea(a.area);
    })();
  }, [user?.id]);

  const submit = async () => {
    if (lock.current) return;
    if (
      !f.name.trim() ||
      !/^01\d{9}$/.test(f.phone.trim()) ||
      f.address.trim().length < 5 ||
      (pay !== "cod" && !f.trx.trim())
    ) {
      toast.error(
        lang === "bn"
          ? "নাম, সঠিক ১১ সংখ্যার মোবাইল নম্বর ও ঠিকানা দিন"
          : "Enter name, valid 11-digit mobile and address",
      );
      return;
    }
    lock.current = true;
    setBusy(true);
    const { data, error } = await supabase.rpc("place_order", {
      _name: f.name.trim(),
      _phone: f.phone.trim(),
      _address: f.address.trim(),
      _area: area,
      _payment: pay,
      _trx: f.trx.trim(),
      _note: f.note.trim(),
      _items: lines.map((l) => ({ id: l.id, qty: l.qty, variantId: l.variantId })),
    });
    lock.current = false;
    setBusy(false);
    if (error || !data) {
      toast.error(
        lang === "bn" ? "অর্ডার সম্পন্ন হয়নি, আবার চেষ্টা করুন" : "Order failed, please retry",
      );
      return;
    }
    if (!search.buy) clear();
    setDone(data as string);
  };

  if (done)
    return (
      <Shell title={t("checkout")}>
        <div className="mt-10 flex flex-col items-center rounded-4xl bg-card p-8 text-center shadow-soft">
          <CheckCircle2 className="h-16 w-16 text-primary" />
          <h2 className="mt-4 text-xl font-extrabold">{t("orderDone")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t("orderCode")}</p>
          <p className="mt-1 text-2xl font-extrabold tracking-wider">{done}</p>
          <Link
            to="/track"
            search={{ code: done }}
            className="mt-6 rounded-full bg-ink px-6 py-3 font-semibold text-background"
          >
            {t("track")}
          </Link>
        </div>
      </Shell>
    );

  const input =
    "w-full rounded-2xl bg-card px-4 py-3 text-sm shadow-pill outline-none focus:ring-2 focus:ring-ring";
  const chip = (on: boolean) =>
    `rounded-2xl px-3 py-3 text-sm font-semibold shadow-pill ${on ? "bg-primary text-primary-foreground" : "bg-card"}`;

  return (
    <Shell
      title={t("checkout")}
      bottomBar={
        lines.length ? <OrderBar total={subtotal + fee} onOrder={submit} busy={busy} /> : undefined
      }
    >
      {lines.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">{t("emptyCart")}</p>
      ) : (
        <div className="space-y-5">
          <div className="space-y-2.5">
            {lines.map((l) => (
              <div
                key={`${l.id}-${l.variantId ?? "base"}`}
                className="space-y-2"
              >
                <ProductImageBox src={l.variant?.image || l.p!.image} alt={pick(l.p!, "name", lang)} />
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{pick(l.p!, "name", lang)}</p>
                    {l.variant && <p className="ecory-number text-[11px] text-muted-foreground"><NumberText value={lang === "bn" ? l.variant.label_bn : l.variant.label_en} /></p>}
                  </div>
                  <strong className="ecory-price text-sm text-accent-foreground"><NumberText value={l.qty} /> × <NumberText value={BDT(l.price)} /></strong>
                </div>
                <div className="flex flex-wrap items-center gap-2 px-1 text-[11px] text-muted-foreground">
                  {offerPrice(l.p!, l.variant).oldPrice && <del><NumberText value={BDT(offerPrice(l.p!, l.variant).oldPrice!)} /></del>}
                  {offerPrice(l.p!, l.variant).discount > 0 && <span className="font-bold text-accent-foreground">{offerPrice(l.p!, l.variant).discount}% {lang === "bn" ? "ছাড়" : "off"}</span>}
                  <Star size={11} className="text-primary" />
                  {reviewStats(reviews, l.id).rating?.toFixed(1) ?? "—"} · {reviewStats(reviews, l.id).count} {t("reviews")}
                </div>
              </div>
            ))}
          </div>
          {!user && (
            <p className="rounded-2xl bg-primary-soft p-3 text-xs text-accent-foreground">
              {lang === "bn" ? "লগইন ছাড়াই অর্ডার করতে পারবেন। " : "You can order as a guest. "}
              <Link to="/profile" className="font-bold underline">
                {lang === "bn"
                  ? "লগইন করলে অর্ডার হিস্টরি সেভ থাকবে"
                  : "Log in to save order history"}
              </Link>
            </p>
          )}
          <div className="space-y-2.5">
            <input
              className={input}
              maxLength={100}
              placeholder={t("name")}
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
            <input
              className={input}
              maxLength={11}
              placeholder={t("phone")}
              inputMode="tel"
              value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })}
            />
            <textarea
              className={input}
              maxLength={500}
              rows={2}
              placeholder={t("address")}
              value={f.address}
              onChange={(e) => setF({ ...f, address: e.target.value })}
            />
            <input
              className={input}
              maxLength={500}
              placeholder={t("note")}
              value={f.note}
              onChange={(e) => setF({ ...f, note: e.target.value })}
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-bold">{t("area")}</p>
            <div className="grid grid-cols-2 gap-2">
              <button className={chip(area === "dhaka")} onClick={() => setArea("dhaka")}>
                {t("dhaka")}
              </button>
              <button className={chip(area === "outside")} onClick={() => setArea("outside")}>
                {t("outside")}
              </button>
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-bold">{t("payment")}</p>
            <div className="grid grid-cols-2 gap-2">
              {(["cod", "bkash", "nagad", "online"] as Pay[])
                .filter((m) => {
                  const pm = s?.payments as Record<string, boolean> | undefined;
                  return pm
                    ? pm[m] !== false && (m !== "online" || pm[m] === true)
                    : m !== "online";
                })
                .map((m) => (
                  <button key={m} className={chip(pay === m)} onClick={() => setPay(m)}>
                    {t(m)}
                  </button>
                ))}
            </div>
            {pay !== "cod" && (
              <div className="mt-3 rounded-3xl bg-primary-soft p-4">
                <p className="text-xs text-accent-foreground">{t("sendMoney")}</p>
                <p className="mt-1 text-lg font-extrabold text-accent-foreground">{payNumber}</p>
                <input
                  className={`${input} mt-3`}
                  maxLength={50}
                  placeholder={t("trx")}
                  value={f.trx}
                  onChange={(e) => setF({ ...f, trx: e.target.value })}
                />
              </div>
            )}
          </div>
          <div className="space-y-1.5 rounded-3xl bg-card p-4 text-sm shadow-pill">
            <div className="flex justify-between">
              <span>{t("subtotal")}</span>
              <span className="ecory-price"><NumberText value={BDT(subtotal)} /></span>
            </div>
            <div className="flex justify-between">
              <span>{t("delivery")}</span>
              <span className="ecory-price"><NumberText value={BDT(fee)} /></span>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-extrabold text-accent-foreground">
              <span>{t("total")}</span>
              <span className="ecory-price"><NumberText value={BDT(subtotal + fee)} /></span>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
