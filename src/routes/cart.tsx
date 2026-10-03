import { NumberText } from "@/components/NumberText";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { OrderBar } from "@/components/OrderBar";
import { Shell } from "@/components/Shell";
import { BDT, pick, productVariants, useProducts, useStore } from "@/lib/store";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "কার্ট ও চেকআউট — ইকোরি" },
      {
        name: "description",
        content: "ক্যাশ অন ডেলিভারি, বিকাশ, নগদ বা অনলাইনে পেমেন্ট করে অর্ডার করুন।",
      },
      { property: "og:title", content: "কার্ট ও চেকআউট — ইকোরি" },
      {
        property: "og:description",
        content: "ক্যাশ অন ডেলিভারি, বিকাশ, নগদ বা অনলাইনে পেমেন্ট করে অর্ডার করুন।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { t, lang, cart, setQty, add, favourites, toggleFavourite } = useStore();
  const { data: products = [] } = useProducts();
  const nav = useNavigate();
  const lines = cart
    .map((c) => {
      const p = products.find((p) => p.id === c.id);
      const variant = p ? productVariants(p).find((v) => v.id === c.variantId) : undefined;
      return { ...c, p, variant, price: variant?.price ?? p?.price ?? 0 };
    })
    .filter((l) => l.p);
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  return (
    <Shell
      title={t("cart")}
      bottomBar={
        lines.length ? (
          <OrderBar total={subtotal} onOrder={() => nav({ to: "/checkout", search: {} })} />
        ) : undefined
      }
    >
      {lines.length === 0 ? (
        <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-2 text-center">
          <p className="text-lg font-bold">{t("emptyCart")}</p>
          <p className="text-xs text-muted-foreground">
            {lang === "bn"
              ? "নিচে স্ক্রল করে আপনার পছন্দের পণ্য বেছে নিন"
              : "Scroll down to choose your products"}
          </p>
          <span aria-hidden="true" className="mt-4 text-accent-foreground">
            ↓
          </span>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="space-y-2.5">
            {lines.map((l) => (
              <div
                key={`${l.id}-${l.variantId ?? "base"}`}
                className="flex items-center gap-3 rounded-3xl bg-card p-2.5 shadow-pill"
              >
                <img
                  src={l.variant?.image || l.p!.image}
                  alt=""
                  className="h-16 w-16 rounded-2xl bg-[oklch(0.95_0.004_110)] object-contain p-1.5"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{pick(l.p!, "name", lang)}</p>
                  {l.variant && (
                    <p className="ecory-number text-[10px] text-muted-foreground">
                      <NumberText value={lang === "bn" ? l.variant.label_bn : l.variant.label_en} />
                    </p>
                  )}
                  <p className="ecory-price text-sm font-bold text-accent-foreground"><NumberText value={BDT(l.price)} /></p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setQty(l.id, l.qty - 1, l.variantId)}
                    className="rounded-full bg-muted p-1.5"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-5 text-center text-sm font-bold">{l.qty}</span>
                  <button
                    onClick={() => setQty(l.id, l.qty + 1, l.variantId)}
                    className="rounded-full bg-primary p-1.5 text-primary-foreground"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 rounded-3xl bg-card p-4 text-sm shadow-pill">
            <div className="flex justify-between">
              <span>{t("subtotal")}</span>
              <span className="ecory-price"><NumberText value={BDT(subtotal)} /></span>
            </div>
            <p className="text-xs text-muted-foreground">
              {lang === "bn"
                ? "ডেলিভারি চার্জ চেকআউটে যোগ হবে (ঢাকা ৳৮০, বাইরে ৳১২০)"
                : "Delivery added at checkout (Dhaka ৳80, outside ৳120)"}
            </p>
          </div>
        </div>
      )}
      <section className="mt-6 border-t pt-5">
        <h2 className="mb-3 font-extrabold">{lang === "bn" ? "কেনাকাটা করুন" : "Shop products"}</h2>
        <div className="grid grid-cols-2 gap-3">
          {products
            .filter((p) => !lines.some((l) => l.id === p.id))
            .map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                lang={lang}
                favourite={favourites.includes(p.id)}
                onFavourite={() => toggleFavourite(p.id)}
                onAdd={() => add(p.id, 1)}
              />
            ))}
        </div>
      </section>
    </Shell>
  );
}
