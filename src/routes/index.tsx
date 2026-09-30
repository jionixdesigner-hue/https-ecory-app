import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Search, Camera, Stethoscope, BadgeCheck } from "lucide-react";
import { Shell } from "@/components/Shell";
import { CategoryRail } from "@/components/CategoryRail";
import { ProductCard } from "@/components/ProductCard";
import { useProducts, useStore } from "@/lib/store";
import bannerMethimix from "@/assets/banner-methimix.png.asset.json";
import bannerHoney from "@/assets/banner-honey.png.asset.json";

const BANNERS = [bannerHoney.url, bannerMethimix.url];

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "ইকোরি — ন্যাচারাল সাপ্লিমেন্ট স্টোর" }, { name: "description", content: "খাঁটি ও প্রাকৃতিক সাপ্লিমেন্ট, মধু ও হারবাল পণ্য।" }] }),
  component: Home,
});

function Home() {
  const { t, lang, add, favourites, toggleFavourite } = useStore();
  const { data: products = [] } = useProducts();
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [slide, setSlide] = useState(0);
  const [dragX, setDragX] = useState(0);
  const drag = useRef<{ startX: number; startY: number; active: boolean; moved: boolean }>({ startX: 0, startY: 0, active: false, moved: false });

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { startX: e.clientX, startY: e.clientY, active: true, moved: false };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    const dy = e.clientY - drag.current.startY;
    if (!drag.current.moved && Math.abs(dy) > Math.abs(dx)) { drag.current.active = false; setDragX(0); return; }
    if (Math.abs(dx) > 6) drag.current.moved = true;
    setDragX(dx);
  };
  const onPointerUp = () => {
    if (!drag.current.active) return;
    drag.current.active = false;
    if (dragX < -60) setSlide((v) => Math.min(v + 1, BANNERS.length - 1));
    else if (dragX > 60) setSlide((v) => Math.max(v - 1, 0));
    setDragX(0);
  };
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

      <section className="relative mt-5 select-none">
        <div
          className="relative aspect-[2.15/1] touch-pan-y overflow-hidden rounded-[1.75rem] shadow-soft"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClickCapture={(e) => { if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false; } }}
        >
          <div
            className="flex h-full"
            style={{
              transform: `translateX(calc(${-slide * 100}% + ${dragX}px))`,
              transition: drag.current.active ? "none" : "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {BANNERS.map((src) => (
              <Link key={src} to="/products" search={{ category: undefined }} className="block h-full w-full shrink-0" draggable={false}>
                <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />
              </Link>
            ))}
          </div>
          {/* curved bottom cutout: page background rises into the banner */}
          <svg viewBox="0 0 100 14" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-px left-0 z-10 h-7 w-full" aria-hidden>
            <path d="M0,14 L0,10 C18,10 30,0 50,0 C70,0 82,10 100,10 L100,14 Z" fill="var(--background)" />
          </svg>
        </div>
        <div className="pointer-events-none absolute -bottom-0.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5">
          {BANNERS.map((_, i) => (
            <button
              key={i}
              aria-label={`Slide ${i + 1}`}
              onClick={() => setSlide(i)}
              className={`pointer-events-auto h-1.5 rounded-full transition-all duration-300 ${i === slide ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/30"}`}
            />
          ))}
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