import { Link } from "@tanstack/react-router";
import { Award, BadgeCheck, ShieldCheck, Stamp } from "lucide-react";
import { BSTI_PRODUCT_IDS } from "@/lib/contacts";

// Lab Tested omitted until a genuine lab report is supplied.
export function TrustRow({ productId, bn }: { productId: string; bn: boolean }) {
  const items = [
    { icon: Award, label: "ISO Certified", to: "/certifications" as const, note: bn ? "উৎপাদক" : "Manufacturer" },
    { icon: BadgeCheck, label: "GMP Certified", to: "/certifications" as const, note: bn ? "উৎপাদক" : "Manufacturer" },
    { icon: ShieldCheck, label: "Authentic Product", note: bn ? "ব্র্যান্ড নিশ্চয়তা" : "Brand assurance" },
    ...(BSTI_PRODUCT_IDS.has(productId) ? [{ icon: Stamp, label: "BSTI Certified", to: "/certifications" as const, note: bn ? "প্রোডাক্ট" : "Product" }] : []),
  ];
  return (
    <div className="mt-5 flex flex-wrap justify-between gap-y-3 rounded-2xl bg-card px-3 py-3 shadow-pill">
      {items.map((i) => {
        const body = <>
          <i.icon className="h-[18px] w-[18px] text-primary" />
          <span className="text-[9.5px] font-bold leading-tight text-foreground">{i.label}</span>
          <span className="text-[9px] leading-none text-muted-foreground">{i.note}</span>
        </>;
        const cls = "flex min-w-[68px] flex-1 flex-col items-center gap-1 text-center";
        return i.to ? <Link key={i.label} to={i.to} className={cls}>{body}</Link> : <div key={i.label} className={cls}>{body}</div>;
      })}
    </div>
  );
}
