import { Link } from "@tanstack/react-router";
import { useCategories, type Lang } from "@/lib/store";
import { CATEGORY_ICONS } from "@/lib/catalog";

export function CategoryRail({ lang, active, onSelect }: { lang: Lang; active?: string | null; onSelect?: (key: string) => void }) {
  const { data: cats = [] } = useCategories();
  return (
    <div className="no-scrollbar -mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1">
      {cats.map((c) => {
        const on = active === c.key;
        const body = (
          <>
            <span className="min-w-0 flex-1 truncate text-left text-[12px] font-bold leading-tight">{c[lang]}</span>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${on ? "bg-background/15" : "bg-card"}`}>
              <img src={c.icon || CATEGORY_ICONS[c.key]} alt="" className={`h-5 w-5 object-contain ${on ? "brightness-0" : ""}`} />
            </span>
          </>
        );
        const cls = `flex h-11 w-[136px] shrink-0 snap-start items-center gap-2 rounded-xl px-3 transition ${on ? "bg-primary text-primary-foreground" : "bg-[oklch(0.94_0.004_110)] text-foreground"}`;
        return onSelect ? <button key={c.key} type="button" onClick={() => onSelect(c.key)} className={cls}>{body}</button> : <Link key={c.key} to="/products" search={{ category: c.key }} className={cls}>{body}</Link>;
      })}
    </div>
  );
}
