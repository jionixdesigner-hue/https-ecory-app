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
 {isLoading?<p>{bn?"লোড হচ্ছে…":"Loading…"}</p>:error?<p>{bn?"অফার লোড হয়নি। পরে চেষ্টা করুন।":"Unable to load offers. Try again later."}</p>:!data.length?<p>{bn?"এই মুহূর্তে কোনো অফার প্রকাশ করা হয়নি।":"No offers are published at the moment."}</p>:<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{data.map(o=>{
 const saved=o.price!=null&&o.old_price!=null&&o.old_price>o.price?o.old_price-o.price:0;const percent=saved&&o.old_price?Math.round(saved/o.old_price*100):0;
 const link=safeOfferLink(o.link || "");const title=(bn?o.title_bn:o.title_en)||o.title_bn;
 return <article key={o.id} className="product-card flex flex-col overflow-hidden rounded-xl border bg-white"><img src={o.image} alt={title} loading="lazy" decoding="async" className="h-[28vh] min-h-44 max-h-72 w-full object-contain bg-white p-3"/><div className="flex flex-1 flex-col gap-2 p-4"><h2 className="break-words text-base font-semibold leading-6">{title}</h2>{(bn?o.description_bn:o.description_en)&&<p className="whitespace-pre-line break-words text-sm font-normal leading-6 text-black"><NumberText value={bn?o.description_bn:o.description_en}/></p>}
 {o.price!=null&&<div className="flex flex-wrap items-center gap-x-2 gap-y-0.5"><strong className="ecory-price !text-2xl font-semibold">{BDT(o.price)}</strong>{o.old_price!=null&&<del className="text-xs">{BDT(o.old_price)}</del>}</div>}
 {saved>0&&<div className="mb-1 flex flex-wrap items-center gap-2 text-[10px]"><span className="rounded-full bg-[#4D741C] px-2 py-0.5 font-medium !text-white">{percent.toLocaleString(bn?"bn-BD":"en-US")}% {bn?"সাশ্রয়":"saved"}</span><span>{bn?"সাশ্রয়":"Save"} {BDT(saved)}</span></div>}
 {o.product_id?<Link to="/checkout" search={{buy:o.product_id,qty:1}} className="mt-2 block rounded-xl bg-primary px-3 py-3 text-center text-sm font-semibold text-primary-foreground">{bn?"এখনই কিনুন":"Buy now"}</Link>:link?<a href={link} target={link.startsWith("https://")?"_blank":undefined} rel="noopener noreferrer" className="mt-2 block rounded-xl bg-primary px-3 py-3 text-center text-sm font-semibold text-primary-foreground">{bn?"অফার কিনুন":"Shop offer"}</a>:<p className="text-xs">{bn?"অর্ডার লিংক শীঘ্রই যুক্ত হবে":"Ordering link coming soon"}</p>}
 </div></article>;
 })}</div>}
 </Shell>;
}
