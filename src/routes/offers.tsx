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
 {isLoading?<p>{bn?"লোড হচ্ছে…":"Loading…"}</p>:error?<p>{bn?"অফার লোড হয়নি। পরে চেষ্টা করুন।":"Unable to load offers. Try again later."}</p>:!data.length?<p>{bn?"এই মুহূর্তে কোনো অফার প্রকাশ করা হয়নি।":"No offers are published at the moment."}</p>:<div className="grid grid-cols-2 gap-3">{data.map(o=>{
 const saved=o.price!=null&&o.old_price!=null&&o.old_price>o.price?o.old_price-o.price:0;const percent=saved&&o.old_price?Math.round(saved/o.old_price*100):0;
 const link=safeOfferLink(o.link || "");const title=(bn?o.title_bn:o.title_en)||o.title_bn;
 return <article key={o.id} className="product-card flex flex-col overflow-hidden rounded-xl border bg-white"><img src={o.image} alt={title} loading="lazy" decoding="async" className="aspect-square w-full object-contain bg-white p-2"/><div className="flex flex-1 flex-col gap-1 p-2.5"><h2 className="ecory-product-name line-clamp-2 min-h-10 text-sm font-semibold leading-5">{title}</h2>{(bn?o.description_bn:o.description_en)&&<p className="line-clamp-2 text-xs font-normal text-black"><NumberText value={bn?o.description_bn:o.description_en}/></p>}
 {o.price!=null&&<div className="flex flex-wrap items-center gap-x-2 gap-y-0.5"><strong className="ecory-price">{BDT(o.price)}</strong>{o.old_price!=null&&<del className="text-xs">{BDT(o.old_price)}</del>}</div>}
 {saved>0&&<div className="mb-1 flex flex-wrap items-center gap-1 text-xs"><span className="rounded-full bg-[#4D741C] px-2 py-0.5 font-semibold !text-white">{percent.toLocaleString(bn?"bn-BD":"en-US")}% {bn?"সাশ্রয়":"saved"}</span><span>{bn?"সাশ্রয়":"Save"} {BDT(saved)}</span></div>}
 {link?<a href={link} target={link.startsWith("https://")?"_blank":undefined} rel="noopener noreferrer" className="mt-auto block rounded-lg bg-primary-soft px-1 py-2.5 text-center text-xs font-semibold">{bn?"অফার দেখুন":"View offer"}</a>:o.product_id?<Link to="/product/$id" params={{id:o.product_id}} className="mt-auto block rounded-lg bg-primary-soft px-1 py-2.5 text-center text-xs font-semibold">{bn?"Product দেখুন":"View product"}</Link>:null}
 </div></article>;
 })}</div>}
 </Shell>;
}
