import { EditableIcon } from "@/lib/presentation";
import { NumberText } from "@/components/NumberText";
import { Loader2, ShoppingBag, ShoppingCart } from "lucide-react";
import { takaBn } from "@/lib/auth";
import { useStore } from "@/lib/store";

export function OrderBar({
  total,
  onOrder,
  busy,
  disabled,
  onAdd,
}: {
  onAdd?: (() => void) | undefined;
  total: number;
  onOrder: () => void;
  busy?: boolean;
  disabled?: boolean;
}) {
  const { lang } = useStore();
  return (
    <div className="ecory-order-bar flex flex-wrap items-center justify-between gap-2 rounded-full bg-card py-1.5 pl-6 pr-1.5 shadow-[0_6px_24px_-8px_oklch(0.3_0.02_120/0.25)]">
      <div className="leading-tight">
        <p className="text-[11px] text-muted-foreground">{lang === "bn" ? "মোট মূল্য" : "Total"}</p>
        <p className="ecory-price text-lg font-extrabold text-accent-foreground"><NumberText value={takaBn(total, lang)} /></p>
      </div>
      <div className="ml-auto flex items-center gap-1.5">
        {onAdd && (
          <button
            type="button"
            disabled={busy || disabled}
            onClick={onAdd}
            className="ecory-action-secondary ecory-floating-action flex min-h-11 items-center gap-1 rounded-full bg-primary-soft px-3 text-[11px] font-bold text-accent-foreground disabled:opacity-60"
          >
            <EditableIcon name="icon_shopping_cart"><ShoppingCart size={14} /></EditableIcon>
            {lang === "bn" ? "কার্টে যোগ" : "Add to Cart"}
          </button>
        )}
        <button
          onClick={onOrder}
          disabled={busy || disabled}
          className="ecory-action-primary ecory-floating-action flex h-11 items-center gap-2 rounded-full bg-primary px-3 text-xs font-bold text-primary-foreground transition active:scale-95 disabled:opacity-60"
        >
          {busy ? (
            <EditableIcon name="icon_loader2"><Loader2 className="h-4 w-4 animate-spin" /></EditableIcon>
          ) : (
            <EditableIcon name="icon_shopping_bag"><ShoppingBag className="h-4 w-4" /></EditableIcon>
          )}
          {lang === "bn" ? "অর্ডার করুন" : "Order now"}
        </button>
      </div>
    </div>
  );
}
