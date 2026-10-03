import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BadgeCheck, Heart, ShieldCheck, Sparkles } from "lucide-react";
import { OrderBar } from "@/components/OrderBar";
import { Shell } from "@/components/Shell";
import { ReviewGallery, useReviews } from "@/components/ReviewGallery";
import { ProductCard } from "@/components/ProductCard";
import { BDT, pick, productVariants, useProducts, useStore } from "@/lib/store";
import { TrustRow } from "@/components/TrustRow";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/product/$id")({
  head: () => ({ meta: [{ title: "প্রোডাক্ট বিস্তারিত — ইকোরি" }, { name: "description", content: "ইকোরি প্রোডাক্টের মূল্য, প্যাক, উপকারিতা ও ব্যবহারের তথ্য।" }, { property: "og:title", content: "প্রোডাক্ট বিস্তারিত — ইকোরি" }, { property: "og:description", content: "ইকোরি প্রোডাক্টের মূল্য, প্যাক, উপকারিতা ও ব্যবহারের তথ্য।" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { t, lang, add, favourites, toggleFavourite } = useStore();
  const nav = useNavigate();
  const { data: products = [], isLoading } = useProducts();
  const p = products.find((x) => x.id === id);
  const variants = p ? productVariants(p) : [];
  const [variantId, setVariantId] = useState<string | undefined>();
  const qty = 1;
  useEffect(() => setVariantId(variants[0]?.id), [id, variants.length]);
  const variant = variants.find((v) => v.id === variantId);
  const price = variant?.price ?? p?.price ?? 0;
  const image = variant?.image || p?.image;
  const related = p ? products.filter((x) => x.id !== p.id && x.category === p.category).slice(0, 4) : [];
  const sections = p ? [
    { title: t("benefits"), body: pick(p, "benefits", lang), icon: Sparkles },
    { title: t("usage"), body: pick(p, "usage", lang), icon: BadgeCheck },
    { title: t("caution"), body: pick(p, "caution", lang), icon: ShieldCheck },
  ].filter((x) => x.body) : [];

  const order = () => {
    if (!p) return;
    nav({ to: "/checkout", search: { buy: p.id, variant: variantId, qty } });
  };

  return <Shell title={p ? pick(p, "name", lang) : ""} bottomBar={p ? <OrderBar total={price * qty} onOrder={order} /> : undefined}>
    {isLoading ? null : !p ? <p className="py-10 text-center text-muted-foreground">—</p> : <div className="pb-4">
      <div className="relative overflow-hidden rounded-[2rem] bg-card p-2 shadow-soft">
        <img src={image} alt={p.name_bn} className="h-[clamp(100px,20dvh,190px)] w-full rounded-[1.6rem] bg-secondary object-contain p-3" />
        <Button variant="secondary" size="icon" onClick={() => toggleFavourite(p.id)} className="absolute right-5 top-5 rounded-full bg-card/90 shadow-pill backdrop-blur" aria-label={favourites.includes(p.id) ? "Remove favourite" : "Add favourite"}><Heart className={`h-5 w-5 ${favourites.includes(p.id) ? "fill-primary text-primary" : ""}`} /></Button>
      </div>
      <h2 className="mt-2 text-base font-extrabold leading-snug">{pick(p, "name", lang)}</h2>
      {variant && <p className="mt-1 text-[11px] font-semibold text-muted-foreground">{lang === "bn" ? variant.label_bn : variant.label_en}</p>}
      <div className="mt-1 flex items-baseline gap-2"><span className="text-xl font-extrabold text-primary">{BDT(price)}</span>{p.old_price && !variant && <span className="text-sm text-muted-foreground line-through">{BDT(p.old_price)}</span>}</div>

      {variants.length > 0 && <section className="mt-3"><h3 className="text-sm font-bold">{t("selectPack")}</h3><div className="mt-2 flex flex-wrap gap-2">{variants.map((v) => <button key={v.id} onClick={() => setVariantId(v.id)} className={`rounded-2xl border px-2.5 py-2 text-left text-xs font-bold transition ${variantId === v.id ? "border-primary bg-primary text-primary-foreground" : "border-transparent bg-card shadow-pill"}`}><span className="block">{lang === "bn" ? v.label_bn : v.label_en}</span><span className="mt-0.5 block opacity-75">{BDT(v.price)}</span></button>)}</div></section>}
      <TrustRow productId={p.id} bn={lang === "bn"} />

      <section className="mt-5 rounded-3xl bg-primary-soft p-4"><div className="flex gap-3"><ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-accent-foreground" /><div><h3 className="font-extrabold text-accent-foreground">{t("authenticity")}</h3><p className="mt-1 text-xs leading-relaxed text-accent-foreground/80">{lang === "bn" ? "অরিজিনাল পণ্য নিশ্চিত করতে সিল, লেবেল ও মেয়াদ যাচাই করুন। প্রকাশিত সনদ দেখতে সার্টিফিকেট বিভাগ দেখুন।" : "Check the seal, label and expiry to confirm an original product. See published documents in Certificates."}</p></div></div></section>
      <section className="mt-4 rounded-3xl bg-card p-4 shadow-pill"><h3 className="font-extrabold">{lang === "bn" ? "প্রোডাক্ট পরিচিতি" : "Product description"}</h3><p className="mt-2 whitespace-pre-line text-sm leading-7 text-muted-foreground">{pick(p, "desc", lang)}</p></section>
      {sections.map((s) => <section key={s.title} className="mt-3 rounded-3xl bg-card p-4 shadow-pill"><h3 className="flex items-center gap-2 font-extrabold"><s.icon className="h-5 w-5 text-primary" />{s.title}</h3><p className="mt-2 whitespace-pre-line text-sm leading-7 text-muted-foreground">{s.body}</p></section>)}
      {p.source_url && <a href={p.source_url} target="_blank" rel="noreferrer" className="mt-3 block text-center text-xs font-semibold text-primary">{t("verifiedSource")}</a>}

      {p && <ProductReviews id={p.id} />}
      {related.length > 0 && <><h3 className="mt-7 font-extrabold">{t("related")}</h3><div className="mt-3 grid grid-cols-2 gap-3">{related.map((x) => <ProductCard key={x.id} product={x} lang={lang} favourite={favourites.includes(x.id)} onFavourite={() => toggleFavourite(x.id)} onAdd={() => add(x.id, 1)} />)}</div></>}

    </div>}
  </Shell>;
}
function ProductReviews({ id }: { id: string }) {
  const { data = [] } = useReviews();
  if (!data.some((r) => r.product_id === id)) return null;
  return <><h3 className="mt-7 mb-3 font-extrabold">গ্রাহকদের অভিজ্ঞতা</h3><ReviewGallery productId={id} filters={false} /></>;
}
