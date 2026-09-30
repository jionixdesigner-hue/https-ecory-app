import { Link } from "@tanstack/react-router";
import { Heart, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BDT, pick, productVariants, type Product, type Lang } from "@/lib/store";

export function ProductCard({ product, lang, favourite, onFavourite, onAdd }: { product: Product; lang: Lang; favourite: boolean; onFavourite: () => void; onAdd: () => void }) {
  const variants = productVariants(product);
  const from = variants.length > 1;
  return (
    <article className="group relative">
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[1.35rem] bg-[oklch(0.95_0.005_110)] p-4">
        <Button variant="secondary" size="icon" onClick={onFavourite} aria-label={favourite ? "Remove favourite" : "Add favourite"} className="absolute right-2.5 top-2.5 z-10 h-8 w-8 rounded-full bg-card shadow-none">
          <Heart className={`h-4 w-4 ${favourite ? "fill-primary text-primary" : "text-foreground"}`} />
        </Button>
        <Link to="/product/$id" params={{ id: product.id }} className="flex h-full w-full items-center justify-center">
          <img src={product.image} alt={product.name_bn} loading="lazy" className="max-h-full max-w-full object-contain transition duration-500 group-hover:scale-105" />
        </Link>
      </div>
      <div className="mt-2 flex items-end justify-between gap-2 px-0.5">
        <Link to="/product/$id" params={{ id: product.id }} className="min-w-0">
          <p className="truncate text-sm font-bold leading-snug">{pick(product, "name", lang)}</p>
          <p className="mt-1 text-sm font-extrabold">
            {from && <span className="mr-1 text-[10px] font-medium text-muted-foreground">{lang === "bn" ? "শুরু" : "From"}</span>}
            {BDT(variants[0]?.price ?? product.price)}
            {product.old_price && <span className="ml-1.5 text-[11px] font-medium text-muted-foreground line-through">{BDT(product.old_price)}</span>}
          </p>
        </Link>
        <Button size="icon" onClick={onAdd} aria-label="Add to cart" className="h-8 w-8 shrink-0 rounded-full bg-primary text-primary-foreground shadow-none">
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}
