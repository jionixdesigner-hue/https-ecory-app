import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/Shell";
import { BDT, pick, productVariants, useProducts, useSettings, useStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "কার্ট ও চেকআউট — ইকোরি" },
      { name: "description", content: "ক্যাশ অন ডেলিভারি, বিকাশ, নগদ বা অনলাইনে পেমেন্ট করে অর্ডার করুন।" },
      { property: "og:title", content: "কার্ট ও চেকআউট — ইকোরি" },
      { property: "og:description", content: "ক্যাশ অন ডেলিভারি, বিকাশ, নগদ বা অনলাইনে পেমেন্ট করে অর্ডার করুন।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CartPage,
});

type Pay = "cod" | "bkash" | "nagad" | "online";

function CartPage() {
  const { t, lang, cart, setQty, clear } = useStore();
  const { data: products = [] } = useProducts();
  const { data: s } = useSettings();
  const [f, setF] = useState({ name: "", phone: "", address: "", note: "", trx: "" });
  const [area, setArea] = useState<"dhaka" | "outside">("dhaka");
  const [pay, setPay] = useState<Pay>("cod");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const lines = cart.map((c) => { const p = products.find((p) => p.id === c.id); const variant = p ? productVariants(p).find((v) => v.id === c.variantId) : undefined; return { ...c, p, variant, price: variant?.price ?? p?.price ?? 0 }; }).filter((l) => l.p);
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const fee = area === "dhaka" ? 80 : 120;
  const payNumber = pay === "bkash" ? s?.bkash : pay === "nagad" ? s?.nagad : pay === "online" ? s?.bkash : "";

  const submit = async () => {
    if (!f.name.trim() || !f.phone.trim() || !f.address.trim() || (pay !== "cod" && !f.trx.trim())) {
      toast.error(t("required"));
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("place_order", {
      _name: f.name, _phone: f.phone, _address: f.address, _area: area, _payment: pay, _trx: f.trx, _note: f.note,
       _items: lines.map((l) => ({ id: l.id, qty: l.qty, variantId: l.variantId })),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    clear();
    setDone(data as string);
  };

  if (done)
    return (
      <Shell title={t("cart")}>
        <div className="mt-10 flex flex-col items-center rounded-4xl bg-card p-8 text-center shadow-soft">
          <CheckCircle2 className="h-16 w-16 text-primary" />
          <h2 className="mt-4 text-xl font-extrabold">{t("orderDone")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t("orderCode")}</p>
          <p className="mt-1 text-2xl font-extrabold tracking-wider">{done}</p>
          <Link to="/track" search={{ code: done }} className="mt-6 rounded-full bg-ink px-6 py-3 font-semibold text-background">{t("track")}</Link>
        </div>
      </Shell>
    );

  const input = "w-full rounded-2xl bg-card px-4 py-3 text-sm shadow-pill outline-none focus:ring-2 focus:ring-ring";
  const chip = (on: boolean) => `rounded-2xl px-3 py-3 text-sm font-semibold shadow-pill ${on ? "bg-primary text-primary-foreground" : "bg-card"}`;

  return (
    <Shell title={t("cart")} bottomBar={lines.length ? <OrderBar total={subtotal} onOrder={() => nav({ to: "/checkout", search: {} })} /> : undefined}>
      {lines.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">{t("emptyCart")}</p>
      ) : (
        <div className="space-y-5">
          <div className="space-y-2.5">
            {lines.map((l) => (
              <div key={`${l.id}-${l.variantId ?? "base"}`} className="flex items-center gap-3 rounded-3xl bg-card p-2.5 shadow-pill">
                <img src={l.variant?.image || l.p!.image} alt="" className="h-16 w-16 rounded-2xl bg-[oklch(0.95_0.004_110)] object-contain p-1.5" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{pick(l.p!, "name", lang)}</p>
                  {l.variant && <p className="text-[10px] text-muted-foreground">{lang === "bn" ? l.variant.label_bn : l.variant.label_en}</p>}
                  <p className="text-sm font-bold text-primary">{BDT(l.price)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setQty(l.id, l.qty - 1, l.variantId)} className="rounded-full bg-muted p-1.5"><Minus className="h-3.5 w-3.5" /></button>
                  <span className="w-5 text-center text-sm font-bold">{l.qty}</span>
                  <button onClick={() => setQty(l.id, l.qty + 1, l.variantId)} className="rounded-full bg-primary p-1.5 text-primary-foreground"><Plus className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 rounded-3xl bg-card p-4 text-sm shadow-pill">
            <div className="flex justify-between"><span>{t("subtotal")}</span><span>{BDT(subtotal)}</span></div>
            <p className="text-xs text-muted-foreground">{lang === "bn" ? "ডেলিভারি চার্জ চেকআউটে যোগ হবে (ঢাকা ৳৮০, বাইরে ৳১২০)" : "Delivery added at checkout (Dhaka ৳80, outside ৳120)"}</p>
          </div>
        </div>
      )}
    </Shell>
  );
}
