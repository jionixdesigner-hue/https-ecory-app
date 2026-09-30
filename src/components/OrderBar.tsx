import { Loader2, ShoppingBag } from "lucide-react";
import { takaBn } from "@/lib/auth";
import { useStore } from "@/lib/store";

export function OrderBar({ total, onOrder, busy, disabled }: { total: number; onOrder: () => void; busy?: boolean; disabled?: boolean }) {
  const { lang } = useStore();
  return (
    <div className="flex items-center justify-between gap-3 rounded-full bg-card py-1.5 pl-6 pr-1.5 shadow-[0_6px_24px_-8px_oklch(0.3_0.02_120/0.25)]">
      <div className="leading-tight">
        <p className="text-[11px] text-muted-foreground">{lang === "bn" ? "মোট মূল্য" : "Total"}</p>
        <p className="text-lg font-extrabold">{takaBn(total, lang)}</p>
      </div>
      <button onClick={onOrder} disabled={busy || disabled} className="flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition active:scale-95 disabled:opacity-60">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
        {lang === "bn" ? "অর্ডার করুন" : "Order now"}
      </button>
    </div>
  );
}
