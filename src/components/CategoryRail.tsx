import { Link } from "@tanstack/react-router";
import { CATEGORIES, type Lang } from "@/lib/store";
import { CATEGORY_ICONS } from "@/lib/catalog";

export function CategoryRail({ lang, active, onSelect }: { lang: Lang; active?: string | null; onSelect?: (key: string) => void }) {
  return (
    <div className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2">
      {CATEGORIES.map((c) => {
        const body = (
          <>
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${active === c.key ? "bg-card" : "bg-primary-soft"}`}>
              <img src={CATEGORY_ICONS[c.key]} alt="" className="h-8 w-8 object-contain" />
            </span>
            <span className="line-clamp-2 text-center text-[11px] font-bold leading-tight">{c[lang]}</span>
          </>
        );
        const cls = `flex h-[104px] w-[94px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-2xl border p-2 shadow-pill transition ${active === c.key ? "border-primary bg-primary text-primary-foreground" : "border-transparent bg-card"}`;
        return onSelect ? <button key={c.key} type="button" onClick={() => onSelect(c.key)} className={cls}>{body}</button> : <Link key={c.key} to="/products" search={{ category: c.key }} className={cls}>{body}</Link>;
      })}
    </div>
  );
}