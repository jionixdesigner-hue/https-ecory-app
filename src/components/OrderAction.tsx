import { Loader2, ShoppingBag } from "lucide-react";
import { EditableIcon } from "@/lib/presentation";
import { BDT, useStore } from "@/lib/store";
export function OrderAction({
  onClick,
  busy = false,
  disabled = false,
  total,
  label,
}: {
  onClick?: () => void;
  label?: string;
  busy?: boolean;
  disabled?: boolean;
  total?: number;
}) {
  const { lang } = useStore();
  return (
    <button
      type={onClick ? "button" : "submit"}
      disabled={busy || disabled}
      onClick={onClick}
      className="ecory-primary-action flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-primary-foreground disabled:opacity-50"
    >
      {busy ? (
        <EditableIcon name="icon_loader2">
          <Loader2 size={20} className="animate-spin" />
        </EditableIcon>
      ) : (
        <EditableIcon name="button_order">
          <EditableIcon name="icon_shopping_bag">
            <ShoppingBag size={19} />
          </EditableIcon>
        </EditableIcon>
      )}
      <span>{label ?? (lang === "bn" ? "অর্ডার করুন" : "Order Now")}</span>
      {total !== undefined && (
        <span className="border-l border-current/25 pl-3 tabular-nums">
          {BDT(total)}
        </span>
      )}
    </button>
  );
}
