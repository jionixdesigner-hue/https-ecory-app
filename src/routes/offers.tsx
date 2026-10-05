import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Shell } from "@/components/Shell";
import { NumberText } from "@/components/NumberText";
import { supabase } from "@/integrations/supabase/client";
import { useStore, BDT } from "@/lib/store";
import { safeOfferLink } from "@/lib/presentation";
export const Route = createFileRoute("/offers")({ component: Offers });
function Offers() {
 const {lang}=useStore();const bn=lang==="bn";
 const {data=[],isLoading,error}=useQuery({queryKey:["offers"],refetchInterval:60000,refetchOnWindowFocus:true,queryFn:async()=>{const r=await supabase.from("offers").select("*").eq("visible",true).order("sort");if(r.error)throw r.error;return r.data;}});
 return <Shell title={bn?"সব অফার":"All offers"} commerceActions>
 {isLoading?<p>{bn?"লোড হচ্ছে…":"Loading…"}</p>:error?<p>{bn?"অফার লোড হয়নি। পরে চেষ্টা করুন।":"Unable to load offers. Try again later."}</p>:!data.length?<p>{bn?"এই মুহূর্তে কোনো অফার প্রকাশ করা হয়নি।":"No offers are published at the moment."}</p>:<div className="space-y-4">{data.map(o=>{
 const link=safeOfferLink(o.link || "");const title=(bn?o.title_bn:o.title_en)||o.title_bn;
 return <article key={o.id} className="overflow-hidden rounded-xl border bg-white"><img src={o.image} alt={title} className="aspect-video w-full object-contain bg-white"/><div className="space-y-2 p-4"><h2 className="text-base font-semibold">{title}</h2>{(bn?o.description_bn:o.description_en)&&<p className="whitespace-pre-line text-sm"><NumberText value={bn?o.description_bn:o.description_en}/></p>}
 {o.price!=null&&<div className="flex items-center gap-3"><strong className="ecory-price">{BDT(o.price)}</strong>{o.old_price!=null&&<del>{BDT(o.old_price)}</del>}</div>}
 {link?<a href={link} target={link.startsWith("https://")?"_blank":undefined} rel="noopener noreferrer" className="block rounded-lg bg-primary-soft p-3 text-center font-semibold">{bn?"অফার দেখুন":"View offer"}</a>:o.product_id?<Link to="/product/$id" params={{id:o.product_id}} className="block rounded-lg bg-primary-soft p-3 text-center font-semibold">{bn?"Product দেখুন":"View product"}</Link>:null}
 </div></article>;
 })}</div>}
 </Shell>;
}
