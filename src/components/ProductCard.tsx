import { Link } from "@tanstack/react-router";
import { Heart, ShoppingCart, Star } from "lucide-react";
import { toast } from "sonner";
import { BDT, pick, productVariants, type Product, type Lang } from "@/lib/store";
import { useReviews } from "@/components/ReviewGallery";
import { offerPrice, reviewStats } from "@/lib/merchandising";
export function ProductCard({
  product,
  lang,
  favourite,
  onFavourite,
  onAdd,
}: {
  product: Product;
  lang: Lang;
  favourite: boolean;
  onFavourite: () => void;
  onAdd: () => void;
}) {
  const variants = productVariants(product),
    v = variants[0];
  const { price, oldPrice, discount } = offerPrice(product, v);
  const { data: reviews = [] } = useReviews();
  const { rating } = reviewStats(reviews, product.id);
  const available = product.in_stock && v?.in_stock !== false;
  return (
    <article className="product-card relative flex min-w-0 flex-col rounded-lg bg-white p-2.5">
      <div className="relative flex aspect-square items-center justify-center bg-white p-[10%]">
        {product.best_selling && (
          <span className="absolute left-0 top-0 z-10 rounded-md bg-accent-foreground px-2 py-1 text-[9px] font-bold text-white">
            {lang === "bn" ? "সর্বাধিক বিক্রিত" : "Best Selling"}
          </span>
        )}
        <button
          onClick={onFavourite}
          aria-label={
            lang === "bn"
              ? favourite
                ? "পছন্দ থেকে সরান"
                : "পছন্দে রাখুন"
              : favourite
                ? "Remove favourite"
                : "Add favourite"
          }
          aria-pressed={favourite}
          className="absolute right-0 top-0 z-10 bg-white p-1"
        >
          <Heart
            size={16}
            className={favourite ? "fill-primary text-primary" : "text-muted-foreground"}
          />
        </button>
        <Link
          to="/product/$id"
          params={{ id: product.id }}
          className="flex h-full w-full items-center justify-center"
        >
          <img
            src={v?.image || product.image}
            alt={pick(product, "name", lang)}
            loading="lazy"
            className="max-h-full max-w-full object-contain"
          />
        </Link>
      </div>
      <Link
        to="/product/$id"
        params={{ id: product.id }}
        className="mt-2 line-clamp-2 min-h-9 text-xs font-bold leading-snug"
      >
        {pick(product, "name", lang)}
      </Link>
      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <strong className="text-sm text-accent-foreground">{BDT(price)}</strong>
        {oldPrice && <del className="text-[10px] text-muted-foreground">{BDT(oldPrice)}</del>}
        <span
          className="ml-auto flex items-center gap-0.5 text-[10px] text-muted-foreground"
          aria-label={lang === "bn" ? "রেটিং" : "Rating"}
        >
          <Star size={11} className={rating ? "fill-primary text-primary" : ""} />
          {rating?.toFixed(1) ?? "—"}
        </span>
      </div>
      {discount > 0 && (
        <span className="mt-1 text-[10px] font-semibold text-accent-foreground">
          {discount}% {lang === "bn" ? "ছাড়" : "off"}
        </span>
      )}
      <button
        type="button"
        disabled={!available}
        onClick={() => {
          onAdd();
          toast.success(lang === "bn" ? "কার্টে যোগ হয়েছে" : "Added to cart");
        }}
        className="mt-2 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-primary-soft px-1 py-2 text-[11px] font-bold text-accent-foreground disabled:opacity-50"
      >
        <ShoppingCart size={14} />
        {available
          ? lang === "bn"
            ? "কার্টে যোগ করুন"
            : "Add to Cart"
          : lang === "bn"
            ? "স্টক নেই"
            : "Out of stock"}
      </button>
    </article>
  );
}
