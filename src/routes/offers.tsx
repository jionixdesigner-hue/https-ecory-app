import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
import { ProductCard } from "@/components/ProductCard";
import { useProducts,useStore,productVariants,pick } from "@/lib/store";
import { offerPrice } from "@/lib/merchandising";
export const Route=createFileRoute("/offers")({component:Offers});
function Offers(){const {lang,favourites,toggleFavourite,add}=useStore();const {data:products=[],isLoading,isError}=useProducts();const offers=products.filter(p=>!!pick(p,"offer_text",lang)||offerPrice(p).discount>0||productVariants(p).some(v=>offerPrice(p,v).discount>0));return <Shell title={lang==="bn"?"সব অফার":"All Offers"} commerceActions>{isLoading?<p>{lang==="bn"?"লোড হচ্ছে…":"Loading…"}</p>:isError?<p>{lang==="bn"?"অফার লোড করা যায়নি":"Unable to load offers"}</p>:!offers.length?<p>{lang==="bn"?"এই মুহূর্তে নতুন অফার নেই":"No current offers"}</p>:<div className="grid grid-cols-2 gap-4">{offers.map(p=><section key={p.id}><ProductCard product={p} lang={lang} favourite={favourites.includes(p.id)} onFavourite={()=>toggleFavourite(p.id)} onAdd={()=>add(p.id,1)}/>{pick(p,"offer_text",lang)&&<p className="mt-2 text-sm font-semibold">{pick(p,"offer_text",lang)}</p>}</section>)}</div>}</Shell>;}
