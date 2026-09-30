import { Link } from "@tanstack/react-router";
import { CATEGORIES, type Lang } from "@/lib/store";
import { CATEGORY_ICONS } from "@/lib/catalog";

export function CategoryRail({ lang, active, onSelect }: { lang: Lang; active?: string | null; onSelect?: (key: string) => void }) {
  return (
    <div className="no-scrollbar -mx-5 flex snap-x gap-2.5 overflow-x-auto px-5 pb-2">
      {CATEGORIES.map((c) => {
        const on = active === c.key;
        const body = (
          <>
            <span className="min-w-0 flex-1 truncate text-left text-[12px] font-bold leading-tight">{c[lang]}</span>
            <img src={CATEGORY_ICONS[c.key]} alt="" className={`h-9 w-9 shrink-0 object-contain ${on ? "brightness-0 invert" : ""}`} />
          </>
        );
        const cls = `flex h-14 w-[150px] shrink-0 snap-start items-center gap-2 rounded-2xl px-3.5 shadow-pill transition ${on ? "bg-ink text-background" : "bg-[oklch(0.93_0.004_110)] text-foreground"}`;
        return onSelect ? <button key={c.key} type="button" onClick={() => onSelect(c.key)} className={cls}>{body}</button> : <Link key={c.key} to="/products" search={{ category: c.key }} className={cls}>{body}</Link>;
      })}
    </div>
  );
}
