import { Link } from "@tanstack/react-router";
import { Heart, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BDT, pick, productVariants, type Product, type Lang } from "@/lib/store";

export function ProductCard({ product, lang, favourite, onFavourite, onAdd }: { product: Product; lang: Lang; favourite: boolean; onFavourite: () => void; onAdd: () => void }) {
  const variants = productVariants(product);
  const from = variants.length > 1;
  return (
    <article className="group relative overflow-hidden rounded-[1.35rem] bg-card shadow-pill motion-card">
      <Button variant="secondary" size="icon" onClick={onFavourite} aria-label={favourite ? "Remove favourite" : "Add favourite"} className="absolute right-2.5 top-2.5 z-10 h-8 w-8 rounded-full bg-card/90 shadow-pill backdrop-blur">
        <Heart className={`h-4 w-4 ${favourite ? "fill-primary text-primary" : "text-foreground"}`} />
      </Button>
      <Link to="/product/$id" params={{ id: product.id }} className="block">
        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-[1.35rem] bg-secondary p-5">
          <img src={product.image} alt={product.name_bn} loading="lazy" className="h-4/5 w-4/5 object-contain transition duration-500 group-hover:scale-105" />
        </div>
        <div className="px-3.5 pb-3 pt-2.5">
          <p className="line-clamp-2 min-h-10 text-sm font-bold leading-snug">{pick(product, "name", lang)}</p>
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              {from && <span className="block text-[10px] text-muted-foreground">{lang === "bn" ? "শুরু" : "From"}</span>}
              <span className="text-base font-extrabold text-primary">{BDT(variants[0]?.price ?? product.price)}</span>
            </div>
            {product.old_price && <span className="text-[11px] text-muted-foreground line-through">{BDT(product.old_price)}</span>}
          </div>
        </div>
      </Link>
      <Button size="icon" onClick={onAdd} aria-label="Add to cart" className="absolute bottom-3 right-3 h-8 w-8 rounded-full bg-ink text-background shadow-pill">
        <Plus className="h-4 w-4" />
      </Button>
    </article>
  );
}