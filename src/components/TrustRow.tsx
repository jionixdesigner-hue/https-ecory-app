import { useQuery } from "@/lib/query";
import { supabase } from "@/integrations/supabase/client";
import { EditableIcon } from "@/lib/presentation";
import { Link } from "@tanstack/react-router";
import { Award, BadgeCheck, ShieldCheck, Stamp, type LucideIcon } from "lucide-react";
import { useProducts } from "@/lib/store";

// Only certificates mapped to this product are displayed.
export function TrustRow({ productId, bn }: { productId: string; bn: boolean }) {
  const { data: products = [] } = useProducts();
  const badges = products.find((p) => p.id === productId)?.badges;
  const { data: certs = [] } = useQuery({
    queryKey: ["trust-certificates"],
    queryFn: async () => {
      const r = await supabase.from("certifications").select("id,title");
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const selected = certs.filter((c) => Array.isArray(badges) && badges.includes(`cert:${c.id}`));
  const hasIso =
    Array.isArray(badges) && (badges.includes("iso") || selected.some((c) => /ISO/i.test(c.title)));
  const hasGmp =
    Array.isArray(badges) && (badges.includes("gmp") || selected.some((c) => /GMP/i.test(c.title)));
  const hasBsti = Array.isArray(badges) && badges.includes("bsti");
  const otherCertificates = selected.filter(
    (c) => !/(ISO|GMP)/i.test(c.title) && !(hasBsti && /BSTI/i.test(c.title)),
  );
  const items: {
    key: string;
    icon: LucideIcon;
    label: string;
    to?: "/certifications";
    note: string;
  }[] = [
    ...otherCertificates.map((c) => ({
      key: `cert-${c.id}`,
      icon: ShieldCheck,
      label: c.title,
      to: "/certifications" as const,
      note: bn ? "সনদ / রিপোর্ট" : "Certificate / report",
    })),
    ...(hasIso
      ? [
          {
            key: "iso",
            icon: Award,
            label: bn ? "ISO সনদপ্রাপ্ত" : "ISO Certified",
            to: "/certifications" as const,
            note: bn ? "উৎপাদক" : "Manufacturer",
          },
        ]
      : []),
    ...(hasGmp
      ? [
          {
            key: "gmp",
            icon: BadgeCheck,
            label: bn ? "GMP সনদপ্রাপ্ত" : "GMP Certified",
            to: "/certifications" as const,
            note: bn ? "উৎপাদক" : "Manufacturer",
          },
        ]
      : []),
    {
      key: "authentic",
      icon: ShieldCheck,
      label: bn ? "আসল প্রোডাক্ট" : "Authentic Product",
      note: bn ? "ব্র্যান্ড নিশ্চয়তা" : "Brand assurance",
    },
    ...(hasBsti
      ? [
          {
            key: "bsti",
            icon: Stamp,
            label: bn ? "BSTI সনদপ্রাপ্ত" : "BSTI Certified",
            to: "/certifications" as const,
            note: bn ? "প্রোডাক্ট" : "Product",
          },
        ]
      : []),
  ];
  return (
    <div className="ecory-trust-badges">
      {items.map((i) => {
        const body = (
          <>
            <EditableIcon name={`trust_${i.key}`}>
              <i.icon className="h-[18px] w-[18px] text-primary" />
            </EditableIcon>
            <span className="text-[11px] font-normal leading-tight text-foreground">{i.label}</span>
            <span className="text-[10px] leading-none text-muted-foreground">{i.note}</span>
          </>
        );
        const cls = "ecory-trust-badge flex min-w-0 flex-col items-center gap-1 text-center";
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
