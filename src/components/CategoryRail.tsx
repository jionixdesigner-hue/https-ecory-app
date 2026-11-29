import { UploadedIcon } from "@/lib/presentation";
import { EditableIcon } from "@/lib/presentation";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useCategories, type Lang } from "@/lib/store";
import { CATEGORY_ICONS } from "@/lib/catalog";
export function CategoryRail({
  lang,
  active,
  onSelect,
  excludeOffers = true,
  compact = false,
}: {
  lang: Lang;
  active?: string | null;
  onSelect?: (key: string) => void;
  excludeOffers?: boolean;
  compact?: boolean;
}) {
  const { data: cats = [] } = useCategories();
  const [expanded, setExpanded] = useState(false);
  const categories = excludeOffers ? cats.filter(c => !/offer|অফার/i.test(`${c.key} ${c.bn} ${c.en}`)) : cats;
  const visible = compact || expanded ? categories : categories.slice(0, 6);
  const hasPreview = !compact && !expanded && categories.length > 4;
  const iconSize = compact ? "h-5 w-5" : "h-9 w-9";
  return (
    <div className={compact ? undefined : "ecory-home-categories relative"}>
      <div
        className={compact ? "grid gap-1.5" : "grid grid-cols-2 gap-2"}
        style={compact ? { gridTemplateColumns: `repeat(${Math.max(1, Math.ceil(categories.length / 2))}, minmax(0, 1fr))` } : undefined}
      >
        {visible.map((c, index) => {
          const body = (
            <>
              <span className={compact ? "min-w-0 flex-1 break-words text-left text-[11px] font-bold leading-tight" : "min-w-0 flex-1 text-left text-xs font-bold"}>{c[lang]}</span>
              <UploadedIcon src={c.icon || undefined} className={`${iconSize} shrink-0`}><img src={CATEGORY_ICONS[c.key]} alt="" className={`${iconSize} shrink-0 object-contain`} /></UploadedIcon>
            </>
          );
          const layout = compact
            ? "ecory-catalog-category flex min-h-11 min-w-0 items-center gap-1.5 rounded-lg px-2 py-1.5"
            : "ecory-category-tile flex min-h-16 items-center gap-2 rounded-xl px-3 py-2";
          const cls = `${layout} border transition-colors ${active === c.key ? "border-primary bg-primary text-ink" : "border-transparent bg-[#ECEDE9] text-foreground"}`;
          if (hasPreview && index >= 4) {
            return <div key={c.key} aria-hidden="true" className={`${cls} ecory-category-preview-tile`}>{body}</div>;
          }
          return onSelect ? (
            <button key={c.key} type="button" aria-pressed={active === c.key} onClick={() => onSelect(c.key)} className={cls}>
              {body}
            </button>
          ) : (
            <Link key={c.key} to="/products" search={{ category: c.key }} className={cls}>
              {body}
            </Link>
          );
        })}
      </div>
      {!compact && categories.length > 4 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className={`z-10 flex items-center gap-2 rounded-full border bg-white px-5 py-2 text-xs font-bold shadow-sm ${hasPreview ? "absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap" : "mx-auto mt-3"}`}
        >
          {lang === "bn"
            ? expanded
              ? "কম দেখুন"
              : "আরও দেখুন"
            : expanded
              ? "See less"
              : "See more"}
          {expanded ? <EditableIcon name="icon_chevron_up"><ChevronUp size={14} /></EditableIcon> : <EditableIcon name="icon_chevron_down"><ChevronDown size={14} /></EditableIcon>}
        </button>
      )}
    </div>
  );
}
