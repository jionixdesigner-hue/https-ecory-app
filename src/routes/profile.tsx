import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, MapPin, PackageSearch, Phone, Settings } from "lucide-react";
import { Shell } from "@/components/Shell";
import { ProductCard } from "@/components/ProductCard";
import { useProducts, useSettings, useStore } from "@/lib/store";

export const Route = createFileRoute("/profile")({ component: Profile });

function Profile() {
  const { t, lang, favourites, toggleFavourite, add } = useStore();
  const { data: products = [] } = useProducts();
  const { data: s } = useSettings();
  const saved = products.filter((p) => favourites.includes(p.id));
  return <Shell title={t("profile")}>
    <div className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-soft"><div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-card/20"><Heart className="h-6 w-6" /></span><div><h2 className="font-extrabold">{t("favourites")}</h2><p className="text-xs opacity-80">{saved.length} {t("saved")}</p></div></div></div>
    <div className="mt-4 grid grid-cols-2 gap-2">
      <Link to="/track" search={{ code: undefined }} className="flex items-center gap-2 rounded-2xl bg-card p-3 text-xs font-bold shadow-pill"><PackageSearch className="h-5 w-5 text-primary" />{t("track")}</Link>
      <Link to="/admin" className="flex items-center gap-2 rounded-2xl bg-card p-3 text-xs font-bold shadow-pill"><Settings className="h-5 w-5 text-primary" />Admin</Link>
    </div>
    <section className="mt-5 rounded-3xl bg-card p-4 shadow-pill"><h3 className="flex items-center gap-2 font-extrabold"><MapPin className="h-5 w-5 text-primary" />{t("outlets")}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">10/A, Sector 7, Hotel Al-Safa-এর নিচে, New Market Bus Stand, Sadar, Jashore 7400</p>{s?.support_phone && <a href={`tel:${s.support_phone}`} className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary"><Phone className="h-4 w-4" />{s.support_phone}</a>}</section>
    <h3 className="mt-6 font-extrabold">{t("favourites")}</h3>
    {saved.length ? <div className="mt-3 grid grid-cols-2 gap-3">{saved.map((p) => <ProductCard key={p.id} product={p} lang={lang} favourite onFavourite={() => toggleFavourite(p.id)} onAdd={() => add(p.id, 1)} />)}</div> : <p className="mt-6 text-center text-sm text-muted-foreground">{lang === "bn" ? "এখনও কোনো প্রোডাক্ট সেভ করা হয়নি।" : "No products saved yet."}</p>}
  </Shell>;
}