import type { Product, ProductVariant } from "@/lib/store";
export function offerPrice(product: Product, variant?: ProductVariant) {
  const price = variant?.price ?? product.price;
  // A variant never inherits another pack's crossed-out price.
  const old = variant ? variant.old_price : product.old_price;
  const oldPrice = old != null && old > price ? old : null;
  return {
    price,
    oldPrice,
    discount: oldPrice ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0,
  };
}
export function reviewStats(
  rows: { product_id: string | null; rating: number | null }[],
  productId: string,
) {
  const all = rows.filter((r) => r.product_id === productId);
  const rated = all.filter(
    (r) => r.rating != null && Number.isFinite(r.rating) && r.rating >= 1 && r.rating <= 5,
  );
  return {
    count: all.length,
    rating: rated.length ? rated.reduce((s, r) => s + r.rating!, 0) / rated.length : null,
  };
}
