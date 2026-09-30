import { Link } from "@tanstack/react-router";
import { Award, BadgeCheck, ShieldCheck, Stamp } from "lucide-react";
import { useProducts } from "@/lib/store";

// Lab Tested omitted until a genuine lab report is supplied.
export function TrustRow({ productId, bn }: { productId: string; bn: boolean }) {
  const { data: products = [] } = useProducts();
  const badges = products.find((p) => p.id === productId)?.badges;
  const hasBsti = Array.isArray(badges) && badges.includes("bsti");
  const items = [
    { icon: Award, label: "ISO Certified", to: "/certifications" as const, note: bn ? "উৎপাদক" : "Manufacturer" },
    { icon: BadgeCheck, label: "GMP Certified", to: "/certifications" as const, note: bn ? "উৎপাদক" : "Manufacturer" },
    { icon: ShieldCheck, label: "Authentic Product", note: bn ? "ব্র্যান্ড নিশ্চয়তা" : "Brand assurance" },
    ...(hasBsti ? [{ icon: Stamp, label: "BSTI Certified", to: "/certifications" as const, note: bn ? "প্রোডাক্ট" : "Product" }] : []),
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
