import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Search, Camera, Stethoscope, BadgeCheck, Phone, MessageCircle } from "lucide-react";
import { useContacts } from "@/lib/contacts";
import { Shell } from "@/components/Shell";
import { CategoryRail } from "@/components/CategoryRail";
import { ProductCard } from "@/components/ProductCard";
import { ReviewGallery } from "@/components/ReviewGallery";
import { useBanners, useProducts, useStore } from "@/lib/store";
import bannerMethimix from "@/assets/banner-methimix.png.asset.json";
import bannerHoney from "@/assets/banner-honey.png.asset.json";

import prodMM from "@/assets/prod-mm.png.asset.json";
import ecoryLogo from "@/assets/ecory-logo.png.asset.json";

const METHI_ID = "f33eca21-6626-4a0f-9379-5a94ceb6df49";
type Slide = { kind: "image"; src: string; alt?: string; link?: string } | { kind: "clean" } | { kind: "nature" };
const SLIDES: Slide[] = [{ kind: "clean" }, { kind: "nature" }, { kind: "image", src: bannerHoney.url }, { kind: "image", src: bannerMethimix.url }];

function MethiSlide({ variant }: { variant: "clean" | "nature" }) {
  const dark = variant === "nature";
  return (
    <div className={`relative flex h-full w-full items-center overflow-hidden px-[5%] pb-3 font-['Hind_Siliguri'] ${dark ? "bg-[radial-gradient(circle_at_75%_50%,oklch(0.48_0.09_150)_0%,oklch(0.27_0.05_155)_55%)]" : "bg-[linear-gradient(120deg,oklch(0.98_0.012_90)_0%,oklch(0.93_0.03_140)_100%)]"}`}>
      {dark && <><span className="absolute -left-4 -top-4 h-16 w-16 rotate-45 rounded-[60%_0] bg-primary/25" /><span className="absolute -bottom-5 right-2 h-14 w-14 -rotate-12 rounded-[60%_0] bg-primary/20" /></>}
      <div className="relative z-10 flex w-[56%] flex-col items-start gap-1">
        <img src={ecoryLogo.url} alt="Ecory" draggable={false} className="h-6 w-6 rounded-md object-contain" />
        <span className={`text-[10px] font-semibold ${dark ? "text-primary" : "text-[oklch(0.4_0.08_150)]"}`}>ইকোরি মেথিমিক্স</span>
        <h2 className={`text-[clamp(15px,4.6vw,22px)] font-bold leading-[1.15] ${dark ? "text-[oklch(0.98_0.01_110)]" : "text-[oklch(0.25_0.05_155)]"}`}>
          {dark ? <>প্রকৃতির যত্নে,<br />প্রতিদিনের স্বস্তি</> : <>পেট ভালো থাকলে,<br />জীবন ভালো</>}
        </h2>
        <span className={`mt-1 rounded-full px-3 py-1 text-[10px] font-bold ${dark ? "bg-primary text-[oklch(0.2_0.04_155)]" : "bg-[oklch(0.3_0.06_155)] text-[oklch(0.98_0.01_110)]"}`}>
          {dark ? "বিস্তারিত দেখুন ↗" : "এখনই কিনুন ↗"}
        </span>
      </div>
      <img src={prodMM.url} alt="ইকোরি মেথিমিক্স" draggable={false} className="relative z-10 ml-auto h-[82%] w-[40%] object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.25)]" />
    </div>
  );
}

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "ইকোরি — ন্যাচারাল সাপ্লিমেন্ট স্টোর" }, { name: "description", content: "খাঁটি ও প্রাকৃতিক সাপ্লিমেন্ট, মধু ও হারবাল পণ্য।" }, { property: "og:title", content: "ইকোরি — ন্যাচারাল সাপ্লিমেন্ট স্টোর" }, { property: "og:description", content: "খাঁটি ও প্রাকৃতিক সাপ্লিমেন্ট, মধু ও হারবাল পণ্য।" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Home,
});

function Home() {
  const SUPPORT = useContacts().support;
  const { data: dbBanners = [] } = useBanners();
  const BANNERS: Slide[] = dbBanners.length ? dbBanners.map((b) => ({ kind: "image" as const, src: b.image, alt: b.alt_bn, link: b.link })) : SLIDES;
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
    <Shell commerceActions>
      <div className="flex items-center gap-2 rounded-full bg-card py-3 pl-5 pr-3 shadow-pill">
        <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
      </div>

      <section className="relative mt-5 select-none">
        <div
          className="banner-mask relative aspect-[2.15/1] touch-pan-y overflow-hidden rounded-[1.75rem]"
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
            {BANNERS.map((s, i) => (
              <Link key={i} to="/product/$id" params={{ id: METHI_ID }} className="block h-full w-full shrink-0" draggable={false}>
                {s.kind === "image" ? (s.link ? <a href={s.link} onClick={(e) => { if (drag.current.moved) e.preventDefault(); }} className="block h-full w-full"><img src={s.src} alt={s.alt ?? ""} draggable={false} className="h-full w-full object-cover" /></a> : <img src={s.src} alt={s.alt ?? ""} draggable={false} className="h-full w-full object-cover" />) : <MethiSlide variant={s.kind} />}
              </Link>
            ))}
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-0 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1">
          {BANNERS.map((_, i) => (
            <button
              key={i}
              aria-label={`Slide ${i + 1}`}
              onClick={() => setSlide(i)}
              className={`pointer-events-auto h-1.5 rounded-full transition-all duration-300 ${i === slide ? "w-4 bg-primary" : "w-1.5 bg-muted-foreground/30"}`}
            />
          ))}
        </div>
      </section>

      <div className="mt-5 grid grid-cols-3 gap-2">
        {shortcuts.map((x) => <Link key={x.to} to={x.to} className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl bg-card px-1 py-3 text-center shadow-pill"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft"><x.icon className="h-4.5 w-4.5 text-accent-foreground" /></span><span className="line-clamp-1 text-[11px] font-bold">{x.label}</span></Link>)}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <a href={SUPPORT.callHref} className="flex min-w-0 items-center justify-center gap-1.5 rounded-full bg-card px-2 py-2.5 text-[11px] font-bold shadow-pill"><Phone className="h-4 w-4 shrink-0 text-primary" /><span className="min-w-0 truncate whitespace-nowrap" dir="ltr">{SUPPORT.callDisplay}</span></a>
        <a href={SUPPORT.whatsappHref} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-card py-2.5 text-xs font-bold shadow-pill"><MessageCircle className="h-4 w-4 text-primary" />WhatsApp</a>
      </div>
      <div className="mt-6 flex items-center justify-between"><h3 className="font-extrabold">{t("categories")}</h3><Link to="/products" search={{ category: undefined }} className="text-xs font-bold text-primary">{lang === "bn" ? "সব ক্যাটাগরি" : "All categories"}</Link></div>
      <div className="mt-3"><CategoryRail lang={lang} active={cat} onSelect={(key) => setCat(cat === key ? null : key)} /></div>

      <div className="mt-5 flex items-center justify-between"><h3 className="font-extrabold">{cat ? t("products") : t("allProducts")}</h3><Link to="/products" search={{ category: undefined }} className="text-xs font-bold text-primary">{t("seeAll")}</Link></div>
      <div className="mt-3 grid grid-cols-2 gap-3.5">
        {list.slice(0, 12).map((p) => <ProductCard key={p.id} product={p} lang={lang} favourite={favourites.includes(p.id)} onFavourite={() => toggleFavourite(p.id)} onAdd={() => add(p.id, 1)} />)}
      </div>
      <section className="mt-7">
        <div className="mb-3 flex items-center justify-between"><h3 className="font-extrabold">গ্রাহকদের অভিজ্ঞতা</h3><Link to="/reviews" className="text-xs font-bold text-primary">সব দেখুন</Link></div>
        <ReviewGallery limit={4} />
      </section>
    </Shell>
  );
}