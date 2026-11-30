import "./products.css";
import { EditableIcon } from "@/lib/presentation";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Shell } from "@/components/Shell";
import { CategoryRail } from "@/components/CategoryRail";
import { ProductCard } from "@/components/ProductCard";
import { useCategories, useProducts, useStore } from "@/lib/store";

export const Route = createFileRoute("/products")({
  staticData: { sitemap: true },
  validateSearch: (s: Record<string, unknown>) => ({ category: typeof s["category"] === "string" ? s["category"] : undefined }),
  head: () => ({ meta: [{ title: "সব প্রোডাক্ট — ইকোরি" }, { name: "description", content: "ইকোরির সব প্রাকৃতিক সাপ্লিমেন্ট ও হারবাল পণ্য দেখুন।" }, { property: "og:title", content: "সব প্রোডাক্ট — ইকোরি" }, { property: "og:description", content: "ইকোরির সব প্রাকৃতিক সাপ্লিমেন্ট ও হারবাল পণ্য দেখুন।" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Products,
});

function Products() {
  const { category } = Route.useSearch();
  const { t, lang, add, favourites, toggleFavourite } = useStore();
  const { data: products = [] } = useProducts();
  const { data: categories = [] } = useCategories();
  const [cat, setCat] = useState<string | null>(category ?? null);
  useEffect(() => setCat(category ?? null), [category]);
  const [q, setQ] = useState("");
  const list = products.filter((p) => (!cat || p.category === cat) && (!q || `${p.name_bn} ${p.name_en}`.toLowerCase().includes(q.toLowerCase())));
  const title = categories.find((item) => item.key === cat)?.[lang] ?? t("allProducts");
  return <Shell title={title} commerceActions>
    <h1 className="mb-2 text-xl font-extrabold leading-snug text-foreground">{title}</h1>
    <div className="ecory-catalog-search flex items-center gap-2 rounded-full bg-card px-4 py-3 shadow-pill"><EditableIcon name="icon_search"><Search className="h-4 w-4 text-muted-foreground" /></EditableIcon><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="w-full bg-transparent text-sm outline-none" /></div>
    <div className="mt-2"><CategoryRail compact excludeOffers lang={lang} active={cat} onSelect={(key) => setCat(cat === key ? null : key)} /></div>
    <p className="mt-4 text-xs font-semibold text-muted-foreground">{list.length} {t("products")}</p>
    <div className="ecory-products-grid mt-3 grid grid-cols-2 gap-3">{list.map((p, index) => <ProductCard priorityImage={index < 2} key={p.id} product={p} lang={lang} favourite={favourites.includes(p.id)} onFavourite={() => toggleFavourite(p.id)} onAdd={() => add(p.id, 1)} />)}</div>
  </Shell>;
}