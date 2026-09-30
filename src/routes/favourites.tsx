import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { OrderBar } from "@/components/OrderBar";
import { Shell } from "@/components/Shell";
import { productVariants, useProducts, useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/favourites")({
  head: () => ({ meta: [{ title: "পছন্দের পণ্য — ইকোরি" }, { name: "description", content: "আপনার সেভ করা ইকোরি প্রোডাক্ট দেখুন এবং অর্ডার করুন।" }, { property: "og:title", content: "পছন্দের পণ্য — ইকোরি" }, { property: "og:description", content: "আপনার সেভ করা ইকোরি প্রোডাক্ট দেখুন এবং অর্ডার করুন।" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: FavouritesPage,
});

function FavouritesPage() {
  const { lang, favourites, toggleFavourite, add, cart } = useStore();
  const { data: products = [], isLoading } = useProducts();
  const navigate = useNavigate();
  const saved = products.filter((product) => favourites.includes(product.id));
  const cartTotal = cart.reduce((total, item) => {
    const product = products.find((candidate) => candidate.id === item.id);
    const variant = product ? productVariants(product).find((candidate) => candidate.id === item.variantId) : undefined;
    return total + (variant?.price ?? product?.price ?? 0) * item.qty;
  }, 0);
  const orderBar = cartTotal > 0 ? <OrderBar total={cartTotal} onOrder={() => navigate({ to: "/checkout", search: {} })} /> : undefined;

  return <Shell title={lang === "bn" ? "পছন্দের পণ্য" : "Favourites"} bottomBar={orderBar}>
    {isLoading ? <div className="grid grid-cols-2 gap-3.5" aria-label="Loading"><div className="aspect-square animate-pulse rounded-[13.3%] bg-secondary" /><div className="aspect-square animate-pulse rounded-[13.3%] bg-secondary" /></div> : saved.length ? <div className="grid grid-cols-2 gap-3.5">{saved.map((product) => <ProductCard key={product.id} product={product} lang={lang} favourite onFavourite={() => toggleFavourite(product.id)} onAdd={() => add(product.id, 1)} />)}</div> : <div className="flex min-h-72 flex-col items-center justify-center text-center"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft"><Heart className="h-7 w-7 text-accent-foreground" /></span><h2 className="mt-4 font-extrabold">{lang === "bn" ? "এখনও কোনো পণ্য সেভ করা হয়নি" : "No saved products yet"}</h2><p className="mt-1 max-w-64 text-sm text-muted-foreground">{lang === "bn" ? "পছন্দের পণ্যের হার্টে চাপ দিলে এখানে পাওয়া যাবে।" : "Tap a product heart to find it here."}</p><Button asChild className="mt-5 rounded-full px-6"><Link to="/products" search={{ category: undefined }}>{lang === "bn" ? "প্রোডাক্ট দেখুন" : "Browse products"}</Link></Button></div>}
  </Shell>;
}