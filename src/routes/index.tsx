import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, ArrowUpRight, Sparkles, Camera, Stethoscope, BadgeCheck } from "lucide-react";
import { Shell } from "@/components/Shell";
import { CategoryRail } from "@/components/CategoryRail";
import { ProductCard } from "@/components/ProductCard";
import { pick, useProducts, useSettings, useStore } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "ইকোরি — ন্যাচারাল সাপ্লিমেন্ট স্টোর" }, { name: "description", content: "খাঁটি ও প্রাকৃতিক সাপ্লিমেন্ট, মধু ও হারবাল পণ্য।" }] }),
  component: Home,
});

function Home() {
  const { t, lang, add, favourites, toggleFavourite } = useStore();
  const { data: products = [] } = useProducts();
  const { data: s } = useSettings();
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [slide, setSlide] = useState(0);
  const banners = useMemo(() => [s?.banner_image, ...products.slice(0, 3).map((p) => p.image)].filter((x): x is string => Boolean(x)).filter((x, i, a) => a.indexOf(x) === i), [s?.banner_image, products]);
  useEffect(() => {
    if (banners.length < 2) return;
    const timer = window.setInterval(() => setSlide((v) => (v + 1) % banners.length), 4200);
    return () => window.clearInterval(timer);
  }, [banners.length]);
  const list = products.filter((p) => (!cat || p.category === cat) && (!q || `${p.name_bn} ${p.name_en}`.toLowerCase().includes(q.toLowerCase())));
  const shortcuts = [
    { to: "/doctor", icon: Stethoscope, label: t("doctor") },
    { to: "/reviews", icon: Camera, label: t("reviews") },
    { to: "/certifications", icon: BadgeCheck, label: t("certs") },
  ] as const;

  return (
    <Shell>
      <div className="flex items-center gap-2 rounded-full bg-card py-3 pl-5 pr-3 shadow-pill">
        <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
      </div>

      <section className="relative mt-5 h-48 overflow-hidden rounded-[1.75rem] bg-banner shadow-soft">
        {banners.map((src, i) => <img key={src} src={src} alt="" className={`absolute inset-0 h-full w-full object-cover transition duration-700 ${i === slide ? "scale-100 opacity-100" : "scale-105 opacity-0"}`} />)}
        <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/25 to-transparent" />
        <div className="relative z-10 flex h-full max-w-[68%] flex-col justify-center p-5 text-white">
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-[10px] font-bold"><Sparkles className="h-3 w-3" /> {s ? pick(s, "banner_sub", lang) : "Natural wellness"}</span>
          <h2 className="mt-3 text-xl font-extrabold leading-snug">{s ? pick(s, "banner_title", lang) : ""}</h2>
          <Link to="/products" search={{ category: undefined }} className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-card px-4 py-2 text-xs font-bold text-foreground">{t("buy")} <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </div>
        <div className="absolute bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/20 px-2 py-1.5 backdrop-blur">
          {banners.map((_, i) => <button key={i} aria-label={`Slide ${i + 1}`} onClick={() => setSlide(i)} className={`h-1.5 rounded-full transition-all ${i === slide ? "w-5 bg-primary" : "w-1.5 bg-white/70"}`} />)}
        </div>
      </section>

      <div className="mt-5 grid grid-cols-3 gap-2">
        {shortcuts.map((x) => <Link key={x.to} to={x.to} className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl bg-card px-1 py-3 text-center shadow-pill"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft"><x.icon className="h-4.5 w-4.5 text-accent-foreground" /></span><span className="line-clamp-1 text-[11px] font-bold">{x.label}</span></Link>)}
      </div>

      <div className="mt-6 flex items-center justify-between"><h3 className="font-extrabold">{t("categories")}</h3><button onClick={() => setCat(null)} className="text-xs font-bold text-primary">{t("seeAll")}</button></div>
      <div className="mt-3"><CategoryRail lang={lang} active={cat} onSelect={(key) => setCat(cat === key ? null : key)} /></div>

      <div className="mt-5 flex items-center justify-between"><h3 className="font-extrabold">{cat ? t("products") : t("allProducts")}</h3><Link to="/products" search={{ category: undefined }} className="text-xs font-bold text-primary">{t("seeAll")}</Link></div>
      <div className="mt-3 grid grid-cols-2 gap-3.5">
        {list.slice(0, 12).map((p) => <ProductCard key={p.id} product={p} lang={lang} favourite={favourites.includes(p.id)} onFavourite={() => toggleFavourite(p.id)} onAdd={() => add(p.id, 1)} />)}
      </div>
    </Shell>
  );
}