import { Link } from "@tanstack/react-router";
import { EditableIcon } from "@/lib/presentation";
import { Minus, Plus, X } from "lucide-react";
import {
  useStore,
  BDT,
  pick,
  productVariants,
  productVariantImage,
  type Product,
} from "@/lib/store";
export function OrderItemRow({
  product,
  variantId,
  qty,
  onQty,
  onVariant,
  onRemove,
  extra,
  offerId,
}: {
  product: Product;
  variantId?: string | undefined;
  qty: number;
  onQty?: (qty: number) => void;
  onVariant?: (variantId: string) => void;
  onRemove: () => void;
  extra?: React.ReactNode;
  offerId?: string | undefined;
}) {
  const { lang } = useStore();
  const destination = offerId
    ? { to: "/offers" as const, search: { offer: offerId } }
    : { to: "/product/$id" as const, params: { id: product.id } };
  const bn = lang === "bn";
  const variants = productVariants(product);
  const missingVariant = !!variantId && !variants.some((x) => x.id === variantId);
  const v = missingVariant ? undefined : (variants.find((x) => x.id === variantId) ?? variants[0]);
  const image = productVariantImage(product, v);
  const available = !missingVariant && product.in_stock && v?.in_stock !== false && !!image;
  return (
    <article className="ecory-item-row relative flex items-center gap-2.5 rounded-xl border border-border/50 bg-white p-2.5 pr-8">
      <Link
        {...destination}
        className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-lg border bg-white p-1"
      >
        {!missingVariant ? (
          <img
            decoding="async"
            alt={pick(product, "name", lang)}
            src={image || undefined}
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="text-center text-[10px] text-muted-foreground">
            {bn ? "সাইজটি আর নেই" : "Size unavailable"}
          </span>
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <h3 className="ecory-product-name pr-1 text-sm font-semibold leading-snug">
          <Link {...destination}>{pick(product, "name", lang)}</Link>
        </h3>
        {variants.length > 0 && (
          <label className="mt-0.5 block text-[11px]">
            <span className="sr-only">{bn ? "ফাইল / সাইজ" : "File / Size"}</span>
            <select
              aria-label={bn ? "ফাইল / সাইজ নির্বাচন" : "Select file / size"}
              value={missingVariant ? "" : v?.id}
              onChange={(e) => onVariant?.(e.target.value)}
              disabled={!onVariant}
              className="max-w-full rounded-md border-0 bg-white px-0 py-0.5 text-xs"
            >
              {missingVariant && (
                <option value="" disabled>
                  {bn ? "আবার সাইজ নির্বাচন করুন" : "Select a size again"}
                </option>
              )}
              {variants.map((x) => (
                <option key={x.id} value={x.id} disabled={x.in_stock === false}>
                  {bn ? x.label_bn : x.label_en}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="mt-1 flex items-center justify-between gap-1">
          <p className="ecory-price text-sm font-semibold">{BDT(v?.price ?? product.price)}</p>
          {onQty && (
            <div className="inline-flex items-center rounded-lg border bg-white">
              <button
                type="button"
                aria-label={bn ? "একটি কমান" : "Decrease quantity"}
                className="p-1.5"
                disabled={qty <= 1}
                onClick={() => onQty(qty - 1)}
              >
                <EditableIcon name="icon_minus">
                  <Minus size={13} />
                </EditableIcon>
              </button>
              <span className="min-w-6 text-center text-xs">{qty}</span>
              <button
                type="button"
                aria-label={bn ? "একটি বাড়ান" : "Increase quantity"}
                className="p-1.5 text-accent-foreground"
                disabled={qty >= 99 || !available}
                onClick={() => onQty(qty + 1)}
              >
                <EditableIcon name="icon_plus">
                  <Plus size={13} />
                </EditableIcon>
              </button>
            </div>
          )}
          {extra}
        </div>
        {!available && (
          <p className="mt-1 text-xs text-destructive">{bn ? "স্টক নেই" : "Out of stock"}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={bn ? "পণ্য সরান" : "Remove item"}
        className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-destructive/10 text-destructive"
      >
        <EditableIcon name="icon_x">
          <X size={14} />
        </EditableIcon>
      </button>
    </article>
  );
}
