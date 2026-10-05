import { Link } from "@tanstack/react-router";
import { Heart, ShoppingBag, ShoppingCart } from "lucide-react";
import { useStore } from "@/lib/store";
import { EditableIcon } from "@/lib/presentation";
export function EmptyShopping({ wishlist = false }: { wishlist?: boolean }) {
  const { lang } = useStore();
  const bn = lang === "bn";
  return (
    <section className="flex flex-col items-center py-9 text-center">
      <div className="ecory-empty-illustration flex h-36 w-36 items-center justify-center rounded-full">
        <EditableIcon name={wishlist ? "empty_wishlist" : "empty_cart"} className="h-20 w-20">
          {wishlist ? (
            <EditableIcon name="icon_heart">
              <Heart size={58} strokeWidth={1.5} />
            </EditableIcon>
          ) : (
            <EditableIcon name="icon_shopping_cart">
              <ShoppingCart size={58} strokeWidth={1.5} />
            </EditableIcon>
          )}
        </EditableIcon>
      </div>
      <h2 className="mt-6 text-2xl font-semibold">
        {wishlist
          ? bn
            ? "পছন্দের তালিকা খালি"
            : "Your Wishlist is Empty"
          : bn
            ? "আপনার কার্ট খালি"
            : "Your Cart is Empty"}
      </h2>
      <p className="mt-3 max-w-72 text-sm leading-relaxed text-muted-foreground">
        {bn
          ? "আপনার পছন্দের প্রাকৃতিক পণ্য বেছে নিন, শুরু হোক যত্নের কেনাকাটা।"
          : "Discover natural products and find your everyday favourites."}
      </p>
      <Link
        to="/products"
        search={{ category: undefined }}
        className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
      >
        <EditableIcon name="icon_shopping_bag">
          <ShoppingBag size={16} />
        </EditableIcon>
        {bn ? "কেনাকাটা শুরু করুন" : "Start Shopping"}
      </Link>
    </section>
  );
}
