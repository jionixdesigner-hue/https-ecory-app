import type React from "react";
import { useContacts } from "@/lib/contacts";

const ICONS: Record<string, React.ReactNode> = {
  instagram: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>,
  tiktok: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6Z" /></svg>,
  youtube: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.8 15.1V8.9l5.4 3.1-5.4 3.1Z" /></svg>,
};

export function SocialLinks({ bn }: { bn: boolean }) {
  const { socials } = useContacts();
  if (!socials.length) return null;
  return (
    <section className="mt-4 rounded-3xl bg-card p-4 shadow-pill">
      <h3 className="text-sm font-extrabold">{bn ? "আমাদের সঙ্গে যুক্ত থাকুন" : "Stay connected"}</h3>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {socials.map((s) => (
          <a key={s.key} href={s.href} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-1.5 rounded-2xl py-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-accent-foreground">{ICONS[s.key] ?? s.name[0]}</span>
            <span className="text-[10.5px] font-semibold text-muted-foreground">{s.name}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
