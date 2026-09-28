import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/Shell";
import { BDT, pick, useProducts, useStore } from "@/lib/store";

export const Route = createFileRoute("/product/$id")({
  head: () => ({
    meta: [
      { title: "প্রোডাক্ট বিস্তারিত — ইকোরি" },
      { name: "description", content: "ইকোরির প্রাকৃতিক প্রোডাক্টের বিস্তারিত ও দাম।" },
      { property: "og:title", content: "প্রোডাক্ট বিস্তারিত — ইকোরি" },
      { property: "og:description", content: "ইকোরির প্রাকৃতিক প্রোডাক্টের বিস্তারিত ও দাম।" },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { t, lang, add } = useStore();
  const nav = useNavigate();
  const { data: products = [], isLoading } = useProducts();
  const p = products.find((x) => x.id === id);
  const [qty, setQty] = useState(1);

  return (
    <Shell title={p ? pick(p, "name", lang) : ""}>
      {isLoading ? null : !p ? (
        <p className="py-10 text-center text-muted-foreground">—</p>
      ) : (
        <>
          <div className="overflow-hidden rounded-4xl bg-card shadow-soft">
            <img src={p.image} alt={p.name_bn} className="aspect-square w-full object-cover" />
          </div>
          <h2 className="mt-5 text-xl font-extrabold">{pick(p, "name", lang)}</h2>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-primary">{BDT(p.price)}</span>
            {p.old_price && <span className="text-sm text-muted-foreground line-through">{BDT(p.old_price)}</span>}
          </div>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{pick(p, "desc", lang)}</p>
          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center gap-3 rounded-full bg-card p-1.5 shadow-pill">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="rounded-full bg-muted p-2"><Minus className="h-4 w-4" /></button>
              <span className="w-6 text-center font-bold">{qty}</span>
              <button onClick={() => setQty(qty + 1)} className="rounded-full bg-primary p-2 text-primary-foreground"><Plus className="h-4 w-4" /></button>
            </div>
            <button
              onClick={() => {
                add(p.id, qty);
                toast.success(t("added"));
                nav({ to: "/cart" });
              }}
              className="flex-1 rounded-full bg-ink py-3.5 font-semibold text-background"
            >
              {t("addToCart")}
            </button>
          </div>
        </>
      )}
    </Shell>
  );
}
