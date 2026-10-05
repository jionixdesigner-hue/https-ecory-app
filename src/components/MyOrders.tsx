import { EditableIcon } from "@/lib/presentation";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Copy, Package, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { BDT, useStore } from "@/lib/store";
import { uiClient } from "@/lib/presentation";
type Order = {
  id: string;
  code: string;
  status: string;
  total: number;
  subtotal: number;
  delivery_fee: number;
  payment_method: string;
  payment_status?: string;
  paid_amount?: number | null;
  customer_name: string;
  phone: string;
  address: string;
  created_at: string;
  note: string;
  items: {
    name: string;
    name_en?: string;
    price: number;
    qty: number;
    variant?: string;
    variant_en?: string;
    image?: string;
  }[];
};
const STATUS: Record<string, [string, string]> = {
  pending: ["অপেক্ষমাণ", "Pending"],
  confirmed: ["নিশ্চিত", "Confirmed"],
  shipped: ["পথে আছে", "Shipping"],
  delivered: ["ডেলিভারি সম্পন্ন", "Delivered"],
  cancelled: ["বাতিল", "Cancelled"],
};
export function MyOrders({ userId }: { userId: string }) {
  const { lang } = useStore();
  const bn = lang === "bn";
  const [filter, setFilter] = useState("processing");
  const [open, setOpen] = useState<Order | null>(null);
  const q = useQuery({
    queryKey: ["myorders", userId],
    queryFn: async () => {
      const { data, error } = await uiClient
        .from("orders")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Order[];
    },
  });
  const events = useQuery({
    queryKey: ["order-events", open?.id],
    enabled: !!open,
    queryFn: async () => {
      const { data, error } = await uiClient
        .from("order_events")
        .select("status,occurred_at")
        .eq("order_id", open!.id)
        .order("occurred_at");
      if (error) throw error;
      return data as { status: string; occurred_at: string }[];
    },
  });
  const date = (d: string) =>
    new Date(d).toLocaleString(bn ? "bn-BD" : "en-GB", {
      timeZone: "Asia/Dhaka",
      dateStyle: "medium",
      timeStyle: "short",
    });
  const status = (s: string) => STATUS[s]?.[bn ? 0 : 1] || s;
  const money = (o: Order) => {
    const known = typeof o.paid_amount === "number";
    return {
      known,
      paid: known ? o.paid_amount! : 0,
      due: known ? Math.max(0, o.total - o.paid_amount!) : null,
    };
  };
  const bill = (o: Order) => {
    const m = money(o);
    return (
      <section className="ecory-section">
        <h3 className="ecory-section-title mb-4">{bn ? "পেমেন্টের হিসাব" : "Payment Summary"}</h3>
        <div className="space-y-2 text-sm">
          <p className="flex justify-between">
            <span>{bn ? "পণ্যের মূল্য" : "Product total"}</span>
            <span>{BDT(o.subtotal)}</span>
          </p>
          <p className="flex justify-between">
            <span>{bn ? "ডেলিভারি" : "Delivery"}</span>
            <span>{BDT(o.delivery_fee)}</span>
          </p>
          <p className="flex justify-between border-t pt-3 font-semibold">
            <span>{bn ? "মোট" : "Total"}</span>
            <span className="ecory-price">{BDT(o.total)}</span>
          </p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border bg-secondary/30 p-3 text-xs">
          <div>
            <p className="text-muted-foreground">{bn ? "পরিশোধিত" : "Paid"}</p>
            <p className="mt-1 text-base text-accent-foreground">{m.known ? BDT(m.paid) : "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">{bn ? "বাকি" : "Due"}</p>
            <p className="mt-1 text-base">{m.due === null ? "—" : BDT(m.due)}</p>
          </div>
        </div>
        {!m.known && (
          <p className="mt-2 text-xs text-muted-foreground">
            {bn
              ? "পেমেন্টের পরিমাণ এখনও যাচাই করা হয়নি"
              : "Payment amount has not been verified yet"}
          </p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          {o.payment_method.toUpperCase()} ·{" "}
          {o.payment_status === "paid"
            ? bn
              ? "পরিশোধিত"
              : "Paid"
            : bn
              ? "পেমেন্ট যাচাই অপেক্ষমাণ"
              : "Payment verification pending"}
        </p>
      </section>
    );
  };
  if (q.isLoading)
    return (
      <EditableIcon name="icon_loader2">
        <Loader2 className="mx-auto mt-10 animate-spin" />
      </EditableIcon>
    );
  if (q.error) return <p role="alert">{bn ? "অর্ডার লোড হয়নি" : "Could not load orders"}</p>;
  const orders = (q.data || []).filter((o) =>
    filter === "processing"
      ? ["pending", "confirmed"].includes(o.status)
      : filter === "shipping"
        ? o.status === "shipped"
        : o.status === filter,
  );
  return (
    <div>
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto border-b">
        {[
          ["processing", bn ? "প্রসেসিং" : "Processing"],
          ["shipping", bn ? "ডেলিভারির পথে" : "Shipping"],
          ["delivered", bn ? "সম্পন্ন" : "Delivered"],
          ["cancelled", bn ? "বাতিল" : "Cancelled"],
        ].map(([key, label]) => (
          <button
            key={key}
            className={`shrink-0 border-b-2 px-3 pb-3 text-xs font-semibold ${filter === key ? "border-primary text-accent-foreground" : "border-transparent text-muted-foreground"}`}
            onClick={() => setFilter(key!)}
          >
            {label}
          </button>
        ))}
      </div>
      {!orders.length ? (
        <p className="py-10 text-center text-muted-foreground">
          {bn ? "এই তালিকায় কোনো অর্ডার নেই" : "No orders in this list"}
        </p>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const m = money(o);
            return (
              <article key={o.id} className="ecory-section">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft">
                    <EditableIcon name="icon_package">
                      <Package size={17} />
                    </EditableIcon>
                  </span>
                  <h3 className="min-w-0 flex-1 break-all font-semibold">
                    {bn ? "অর্ডার" : "Order"} #{o.code}
                  </h3>
                  <button
                    aria-label={bn ? "অর্ডার নম্বর কপি" : "Copy order number"}
                    onClick={() =>
                      void navigator.clipboard
                        .writeText(o.code)
                        .then(() => toast.success(bn ? "কপি হয়েছে" : "Copied"))
                        .catch(() => toast.info(o.code))
                    }
                  >
                    <EditableIcon name="icon_copy">
                      <Copy size={18} />
                    </EditableIcon>
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-[1fr_auto] gap-3 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">{bn ? "ঠিকানা" : "Destination"}</p>
                    <p className="mt-1 line-clamp-2">{o.address}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">{bn ? "মোট" : "Payment"}</p>
                    <p className="ecory-price mt-1">{BDT(o.total)}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{date(o.created_at)}</p>
                <div className="mt-3 flex justify-between gap-2 rounded-lg border border-primary/20 bg-primary-soft p-3 text-xs">
                  <span>
                    {bn ? "পরিশোধিত" : "Paid"}: {m.known ? BDT(m.paid) : "—"}
                  </span>
                  <span>
                    {bn ? "বাকি" : "Due"}: {m.due === null ? "—" : BDT(m.due)}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <span className="rounded-lg bg-secondary p-3 text-center text-sm">
                    {status(o.status)}
                  </span>
                  <button
                    className="rounded-lg border border-primary p-3 text-sm text-accent-foreground"
                    onClick={() => setOpen(o)}
                  >
                    {bn ? "বিস্তারিত" : "Details"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Dialog
        open={!!open}
        onOpenChange={(v) => {
          if (!v) setOpen(null);
        }}
      >
        <DialogContent
          lang={lang}
          className="max-h-[90dvh] w-[calc(100%-24px)] max-w-md overflow-y-auto rounded-2xl bg-background p-4"
        >
          <DialogTitle>{bn ? "অর্ডারের বিস্তারিত" : "Order Details"}</DialogTitle>
          <DialogDescription className="sr-only">
            {bn
              ? "পণ্য, পেমেন্ট, ঠিকানা ও অর্ডারের সময়"
              : "Items, payment, address and order timeline"}
          </DialogDescription>
          {open && (
            <div className="space-y-4">
              <section className="ecory-section">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="break-all font-semibold">#{open.code}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{status(open.status)}</p>
                  </div>
                  <Link
                    to="/track"
                    search={{ code: open.code }}
                    className="rounded-lg border border-primary px-3 py-2 text-xs"
                  >
                    {bn ? "ট্র্যাক" : "Track"}
                  </Link>
                </div>
                <p className="mt-3 text-xs">{date(open.created_at)}</p>
              </section>
              <section className="ecory-section">
                <h3 className="ecory-section-title mb-3">
                  {bn ? "অর্ডারের পণ্য" : "Order Items"} ({open.items.length})
                </h3>
                <div className="space-y-3">
                  {open.items.map((it, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <img
                        src={it.image}
                        alt=""
                        className="h-16 w-16 shrink-0 rounded-lg bg-secondary object-contain p-2"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">
                          {bn ? it.name : it.name_en || it.name}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {bn ? it.variant : it.variant_en || it.variant} · {bn ? "পরিমাণ" : "Qty"}:{" "}
                          {it.qty}
                        </p>
                        <p className="ecory-price mt-1 text-sm">{BDT(it.price * it.qty)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
              {bill(open)}
              <section className="ecory-section">
                <h3 className="ecory-section-title mb-3">
                  {bn ? "ডেলিভারি ঠিকানা" : "Delivery Address"}
                </h3>
                <p className="font-semibold">{open.customer_name}</p>
                <p className="mt-1 text-sm">{open.phone}</p>
                <p className="mt-2 text-sm leading-relaxed">{open.address}</p>
                {open.note && <p className="mt-2 text-xs text-muted-foreground">{open.note}</p>}
              </section>
              <section className="ecory-section">
                <h3 className="ecory-section-title mb-3">
                  {bn ? "অর্ডারের সময়রেখা" : "Order Timeline"}
                </h3>
                {events.isLoading ? (
                  <p>…</p>
                ) : (
                  events.data?.map((ev, i) => (
                    <p key={i} className="mb-3 flex gap-3 text-xs">
                      <EditableIcon name="icon_check">
                        <Check size={16} className="shrink-0 text-primary" />
                      </EditableIcon>
                      <span>
                        {status(ev.status)}
                        <span className="mt-1 block text-muted-foreground">
                          {date(ev.occurred_at)}
                        </span>
                      </span>
                    </p>
                  )) || (
                    <p className="text-xs">{bn ? "সময়রেখা লোড হয়নি" : "Could not load timeline"}</p>
                  )
                )}
              </section>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
