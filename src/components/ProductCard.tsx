import { useRef } from "react";
import { flyToCart } from "@/lib/cart-animation";
import { productPurpose } from "@/lib/product-purpose";
import { EditableIcon } from "@/lib/presentation";
import { NumberText } from "@/components/NumberText";
import { useNavigate, Link } from "@tanstack/react-router";
import { Heart, ShoppingCart, Star } from "lucide-react";
import { toast } from "sonner";
import {
  BDT,
  pick,
  productVariants,
  productVariantImage,
  type Product,
  type Lang,
} from "@/lib/store";
import { useReviewRatings } from "@/components/ReviewGallery";
import { offerPrice, reviewStats } from "@/lib/merchandising";
export function ProductCard({
  product,
  lang,
  favourite,
  onFavourite,
  onAdd,
  appearance = "default",
  offerId,
  priorityImage = false,
}: {
  product: Product;
  lang: Lang;
  favourite: boolean;
  onFavourite: () => void;
  onAdd: () => void;
  appearance?: "default" | "home";
  offerId?: string;
  priorityImage?: boolean;
}) {
  const navigate = useNavigate();
  const productImage = useRef<HTMLImageElement>(null);
  const destination = offerId
    ? { to: "/offers" as const, search: { offer: offerId } }
    : { to: "/product/$id" as const, params: { id: product.id } };
  const variants = productVariants(product),
    v = variants[0];
  const { price, oldPrice, discount } = offerPrice(product, v);
  const { data: ratings } = useReviewRatings();
  const rating = ratings?.[product.id]?.rating ?? null;
  const isHome = appearance === "home";
  const image = productVariantImage(product, v);
  const available = product.in_stock && v?.in_stock !== false && !!image;
  return (
    <article
      className={`product-card relative flex min-w-0 flex-col ${isHome ? "ecory-product-card-home" : "rounded-lg bg-white p-2.5"}`}
    >
      {product.best_selling && (
        <span
          className="ecory-best-selling absolute -top-2 left-1 z-20 rounded-full bg-accent-foreground px-3 py-1 text-[10px] font-semibold text-white"
          style={{ borderRadius: 9999 }}
        >
          {lang === "bn" ? "সর্বাধিক বিক্রিত" : "Best Selling"}
        </span>
      )}
      <div
        className={`ecory-product-media relative flex aspect-square items-center justify-center overflow-hidden ${isHome ? "p-[12%]" : "bg-white p-[10%]"}`}
        style={isHome ? { backgroundColor: "#ECEDE9", borderRadius: "13.3%" } : undefined}
      >
        {discount > 0 && (
          <span
            className="absolute bottom-2 left-2 bg-primary-soft px-1.5 py-0.5 text-[9px] font-bold text-accent-foreground"
            style={{ borderRadius: 6 }}
          >
            {discount}% {lang === "bn" ? "ছাড়" : "off"}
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
          className={`absolute z-10 flex items-center justify-center bg-white ${isHome ? "right-2.5 top-2.5 h-8 w-8" : "right-0 top-0 p-1"}`}
          style={isHome ? { borderRadius: "50%" } : undefined}
        >
          <EditableIcon name="icon_heart">
            <Heart
              size={16}
              className={favourite ? "fill-primary text-primary" : "text-muted-foreground"}
            />
          </EditableIcon>
        </button>
        <Link {...destination} preload="intent" className="flex h-full w-full items-center justify-center">
          <img
            ref={productImage}
            decoding="async"
            src={image || undefined}
            alt={pick(product, "name", lang)}
            loading={priorityImage ? "eager" : "lazy"}
            className="max-h-full max-w-full object-contain"
          />
        </Link>
      </div>
      <div className="ecory-product-copy">
        <Link
          {...destination}
          className={`ecory-product-name mt-1.5 line-clamp-2 font-bold leading-snug ${isHome ? "text-sm" : "text-xs"}`}
        >
          {pick(product, "name", lang)}
        </Link>
        {productPurpose(product, lang) && (
          <p
            title={productPurpose(product, lang)}
            className="ecory-product-purpose mt-0 line-clamp-2 text-[11px] font-normal leading-[14px] text-black"
          >
            {productPurpose(product, lang)}
          </p>
        )}
        <div className="ecory-product-price-row mt-0 flex min-h-5 flex-wrap items-center gap-x-1.5 gap-y-1">
          <strong className="ecory-price text-sm text-accent-foreground">
            {isHome && variants.length > 1 && (
              <span className="mr-1 text-[10px] font-medium text-muted-foreground">
                {lang === "bn" ? "শুরু" : "From"}
              </span>
            )}
            <NumberText value={BDT(price)} />
          </strong>
          {oldPrice && (
            <del className="text-[10px] text-muted-foreground">
              <NumberText value={BDT(oldPrice)} />
            </del>
          )}
          <span
            className="ml-auto flex items-center gap-0.5 text-[10px] text-muted-foreground"
            aria-label={lang === "bn" ? "রেটিং" : "Rating"}
          >
            <EditableIcon name="icon_star">
              <Star size={11} className={rating ? "fill-primary text-primary" : ""} />
            </EditableIcon>
            {rating?.toFixed(1) ?? "—"}
          </span>
        </div>
      </div>
      <button
        type="button"
        disabled={!available}
        onClick={() => {
          if (offerId) {
            navigate({ to: "/checkout", search: { offer: offerId, qty: 1 } });
            return;
          }
          onAdd();
          flyToCart(productImage.current);
          toast.success(lang === "bn" ? "কার্টে যোগ হয়েছে" : "Added to cart");
        }}
        className={`ecory-action-primary ecory-card-action mt-2 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-primary-soft px-1 py-2 text-[11px] font-bold text-accent-foreground disabled:opacity-50`}
      >
        <EditableIcon name="icon_shopping_cart">
          <ShoppingCart size={14} />
        </EditableIcon>
        {available && offerId
          ? lang === "bn"
            ? "অর্ডার করুন"
            : "Order Now"
          : available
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
