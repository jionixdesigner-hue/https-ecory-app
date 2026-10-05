import { EditableIcon } from "@/lib/presentation";
import { Link } from "@tanstack/react-router";
import { Award, BadgeCheck, ShieldCheck, Stamp } from "lucide-react";
import { useProducts } from "@/lib/store";

// Lab Tested omitted until a genuine lab report is supplied.
export function TrustRow({ productId, bn }: { productId: string; bn: boolean }) {
  const { data: products = [] } = useProducts();
  const badges = products.find((p) => p.id === productId)?.badges;
  const hasBsti = Array.isArray(badges) && badges.includes("bsti");
  const items = [
    {
      key: "iso", icon: Award,
      label: bn ? "ISO সনদপ্রাপ্ত" : "ISO Certified",
      to: "/certifications" as const,
      note: bn ? "উৎপাদক" : "Manufacturer",
    },
    {
      key: "gmp", icon: BadgeCheck,
      label: bn ? "GMP সনদপ্রাপ্ত" : "GMP Certified",
      to: "/certifications" as const,
      note: bn ? "উৎপাদক" : "Manufacturer",
    },
    {
      key: "authentic", icon: ShieldCheck,
      label: bn ? "আসল প্রোডাক্ট" : "Authentic Product",
      note: bn ? "ব্র্যান্ড নিশ্চয়তা" : "Brand assurance",
    },
    ...(hasBsti
      ? [
          {
            key: "bsti", icon: Stamp,
            label: bn ? "BSTI সনদপ্রাপ্ত" : "BSTI Certified",
            to: "/certifications" as const,
            note: bn ? "প্রোডাক্ট" : "Product",
          },
        ]
      : []),
  ];
  return (
    <div className="mt-3 grid grid-flow-col auto-cols-fr gap-1 rounded-2xl bg-card px-2 py-2 shadow-pill">
      {items.map((i) => {
        const body = (
          <>
            <EditableIcon name={`trust_${i.key}`}><i.icon className="h-[18px] w-[18px] text-primary" /></EditableIcon>
            <span className="text-[8.5px] font-bold leading-tight text-foreground">{i.label}</span>
            <span className="text-[8px] leading-none text-muted-foreground">{i.note}</span>
          </>
        );
        const cls = "flex min-w-0 flex-col items-center gap-1 text-center";
        return i.to ? (
          <Link key={i.label} to={i.to} className={cls}>
            {body}
          </Link>
        ) : (
          <div key={i.label} className={cls}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
