import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Shell } from "@/components/Shell";
import { NumberText } from "@/components/NumberText";
import { supabase } from "@/integrations/supabase/client";
import { useStore, BDT } from "@/lib/store";
import { safeOfferLink } from "@/lib/presentation";
export const Route = createFileRoute("/offers")({ validateSearch: (s: Record<string, unknown>) => ({ offer: typeof s["offer"] === "string" ? s["offer"] : undefined }), component: Offers });
function Offers() {
 const {lang}=useStore();const bn=lang==="bn";const {offer}=Route.useSearch();
 const {data=[],isLoading,error}=useQuery({queryKey:["offers"],refetchInterval:60000,refetchOnWindowFocus:true,queryFn:async()=>{const r=await supabase.from("offers").select("*").eq("visible",true).order("sort");if(r.error)throw r.error;return r.data;}});
 const selected=data.find(o=>o.id===offer);
 const title=(o:typeof data[number])=>(bn?o.title_bn:o.title_en)||o.title_bn;
 const price=(o:typeof data[number])=>{const saved=o.price!=null&&o.old_price!=null&&o.old_price>o.price?o.old_price-o.price:0;return <div className="mt-1 flex flex-wrap items-center gap-1.5">{o.price!=null&&<strong className="ecory-price"><NumberText value={BDT(o.price)}/></strong>}{saved>0&&<><del className="text-xs"><NumberText value={BDT(o.old_price!)}/></del><span className="rounded-full bg-[#4D741C] px-2 py-0.5 text-[10px] text-white">{Math.round(saved/o.old_price!*100).toLocaleString(bn?"bn-BD":"en-US")}% {bn?"সাশ্রয়":"saved"}</span></>}</div>;};
 const order=(o:typeof data[number])=>{const href=safeOfferLink(o.link||"")||(o.product_id?`/checkout?buy=${encodeURIComponent(o.product_id)}&qty=1`:"");return href?<a href={href} className="mt-2 block w-full rounded-lg bg-primary px-3 py-2.5 text-center text-sm font-semibold text-white">{bn?"অর্ডার করুন":"Order now"}</a>:<p className="mt-2 text-xs">{bn?"অর্ডার লিংক এখনো দেওয়া হয়নি":"Ordering link is not configured"}</p>;};
 return <Shell title={selected?title(selected):bn?"সব অফার":"All offers"} commerceActions>
 {isLoading?<p>{bn?"লোড হচ্ছে…":"Loading…"}</p>:error?<p>{bn?"অফার লোড হয়নি। পরে চেষ্টা করুন।":"Unable to load offers."}</p>:offer&&!selected?<p>{bn?"অফারটি আর পাওয়া যাচ্ছে না":"Offer unavailable"}</p>:selected?<>
 <Link to="/offers" search={{offer:undefined}} className="mb-3 inline-block text-sm">{bn?"সব অফারে ফিরুন":"Back to offers"}</Link>
 <div className="aspect-square rounded-xl bg-white p-6"><img src={selected.image} alt={title(selected)} className="h-full w-full object-contain"/></div>
 <h1 className="mt-3 text-xl font-semibold">{title(selected)}</h1>{price(selected)}
 <h2 className="mt-4 text-base font-semibold">{bn?"অফারের বিস্তারিত":"Offer details"}</h2>
 <p className="mt-1 whitespace-pre-line break-words text-sm leading-6"><NumberText value={(bn?selected.description_bn:selected.description_en)||selected.description_bn}/></p>
 <div className="sticky bottom-2 mt-4 rounded-xl bg-white p-2 shadow-sm">{order(selected)}</div>
 </>:!data.length?<p>{bn?"এই মুহূর্তে কোনো অফার প্রকাশ করা হয়নি।":"No offers are published."}</p>:<div className="grid grid-cols-2 gap-3">{data.map(o=><article key={o.id} className="product-card flex min-w-0 flex-col rounded-lg bg-white p-2.5">
 <Link to="/offers" search={{offer:o.id}} className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-white p-[10%]"><img src={o.image} alt={title(o)} loading="lazy" decoding="async" className="max-h-full max-w-full object-contain"/></Link>
 <Link to="/offers" search={{offer:o.id}} className="ecory-product-name mt-1.5 break-words text-sm font-semibold leading-snug">{title(o)}</Link>
 {price(o)}<div className="mt-auto pt-1">{order(o)}</div>
 </article>)}</div>}
 </Shell>;
}
