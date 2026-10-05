import { EditableIcon, usePresentation } from "@/lib/presentation";
import type { ReactNode } from "react";
import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export function ImoContact({ number, bn, children, className }: { number: string; bn: boolean; children: ReactNode; className: string }) {
  const [copied, setCopied] = useState(false);
  const {data:ui}=usePresentation();
  let officialLink="";
  try { const u=new URL(ui?.shortcuts["imo_link"]?.en || ""); if(u.protocol==="https:"&&(u.hostname==="imo.im"||u.hostname.endsWith(".imo.im"))) officialLink=u.href; } catch {}
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(number);
      setCopied(true);
    } catch {
      toast.info(bn ? "নম্বরের ঘরে চাপ দিয়ে নম্বরটি কপি করুন" : "Select the number below and copy it");
    }
  };
  if(officialLink) return <a href={officialLink} aria-label={bn ? "IMO খুলুন" : "Open IMO"} className={className}>{children}</a>;
  return (
    <Dialog onOpenChange={() => setCopied(false)}>
      <DialogTrigger asChild><button type="button" aria-label={bn ? "IMO যোগাযোগ" : "IMO contact"} className={className}>{children}</button></DialogTrigger>
      <DialogContent lang={bn ? "bn" : "en"} className="w-[calc(100%-32px)] max-w-sm rounded-2xl">
        <DialogTitle>{bn ? "IMO-তে যোগাযোগ করুন" : "Contact us on IMO"}</DialogTitle>
        <DialogDescription>{bn ? "নম্বরটি কপি করে IMO-তে Contact খুঁজে মেসেজ বা কল করুন।" : "Copy this number and find the contact in IMO to message or call."}</DialogDescription>
        <input aria-label={bn ? "IMO নম্বর" : "IMO number"} readOnly value={number} onFocus={(e) => e.currentTarget.select()} className="w-full rounded-lg border bg-white p-3 text-center text-lg font-semibold" />
        <button type="button" onClick={copy} className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground"><EditableIcon name="icon_copy"><Copy size={18} /></EditableIcon>{copied ? (bn ? "কপি হয়েছে" : "Copied") : (bn ? "নম্বর কপি করুন" : "Copy number")}</button>
      </DialogContent>
    </Dialog>
  );
}
