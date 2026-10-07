import { useState } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { DoctorBooking } from "@/components/DoctorBooking";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Phone, Stethoscope, ChevronRight, MapPin, Share2 } from "lucide-react";
import { Shell } from "@/components/Shell";
import { BDT, pick, contentText, useStore, useTable } from "@/lib/store";

export const Route = createFileRoute("/doctor")({
 validateSearch:(s:Record<string,unknown>)=>({doctor:typeof s["doctor"]==="string"?s["doctor"]:undefined}),
 head:()=>({meta:[{title:"ডাক্তার — ইকোরি"}]}),component:Doctor,
});
function Doctor(){
 const {doctor:id}=Route.useSearch();const navigate=useNavigate();const {t,lang}=useStore();const bn=lang==="bn";
 const {data=[],isLoading,error}=useTable("doctors");const {user}=useSession();
 const [mode,setMode]=useState<"phone"|"in_person">("phone");const [tab,setTab]=useState<"info"|"experience">("info");
 const bookings=useQuery({queryKey:["my-doctor-bookings-exists",user?.id],enabled:!!user,queryFn:async()=>{const r=await supabase.from("doctor_bookings").select("id").eq("user_id",user!.id).limit(1);if(r.error)throw r.error;return !!r.data.length;}});
 const payments=useQuery({queryKey:["doctor-paid-access",user?.id],enabled:!!user,refetchInterval:15000,queryFn:async()=>{const r=await supabase.from("doctor_bookings").select("doctor_id,payment_status,status,consultation_mode").eq("user_id",user!.id).eq("payment_status","paid").neq("status","cancelled");if(r.error)throw r.error;return r.data;}});
 const d=data.find(x=>x.id===id);
 function price(fee:number|null,free:boolean){return free||fee===0?(bn?"বিনামূল্যে":"Free"):fee==null?(bn?"এখনো নির্ধারিত নয়":"Not configured"):BDT(fee);}
 const avatar=(doctor:typeof data[number],large=false)=>doctor.photo?<img src={doctor.photo} alt={contentText(doctor,"name",lang)} className={large?"h-32 w-24 shrink-0 rounded-xl object-cover sm:h-40 sm:w-32":"aspect-square w-full rounded-lg object-cover"}/>:<span className={`flex items-center justify-center rounded-xl bg-primary-soft ${large?"h-32 w-24 shrink-0":"aspect-square w-full"}`}><Stethoscope size={40}/></span>;
 async function share(){const url=new URL(window.location.href);try{if(navigator.share)await navigator.share({title:d?contentText(d,"name",lang):"Ecory",url:url.href});else{await navigator.clipboard.writeText(url.href);toast.success(bn?"লিংক কপি হয়েছে":"Link copied");}}catch(e){if((e as Error).name!=="AbortError")toast.error(bn?"শেয়ার করা যায়নি":"Unable to share");}}
 const phoneFree=d&&(d.consultation_free||d.consultation_fee===0);
 const paid=payments.data?.some(b=>b.doctor_id===d?.id&&b.consultation_mode==="phone");
 return <Shell title={d?(bn?"Doctor প্রোফাইল":"Doctor profile"):t("doctor")} onBack={id?()=>void navigate({to:"/doctor",search:{doctor:undefined}}):undefined}>
 {isLoading&&<p>{bn?"লোড হচ্ছে…":"Loading…"}</p>}{error&&<p>{bn?"তালিকা লোড হয়নি।":"Could not load doctors."}</p>}
 {!isLoading&&!error&&id&&!d&&<p>{bn?"Doctor পাওয়া যায়নি।":"Doctor not found."}</p>}
 {!id&&<><h2 className="mb-3 text-base font-semibold">{bn?"আমাদের Doctor-গণ":"Our doctors"}</h2><div className="grid grid-cols-2 gap-3">{data.map(x=><Link key={x.id} to="/doctor" search={{doctor:x.id}} className="ecory-doctor-card min-w-0 rounded-xl border border-black/10 bg-white p-2">{avatar(x)}<h3 className="mt-2 text-sm font-semibold leading-snug">{contentText(x,"name",lang)}</h3><p className="mt-1 text-xs leading-snug">{pick(x,"specialty",lang)}</p><div className="mt-2 flex items-center justify-between gap-1"><strong className="ecory-price text-sm">{price(x.consultation_fee,x.consultation_free)}</strong><ChevronRight size={18}/></div></Link>)}</div>{!isLoading&&!error&&!data.length&&<p>{bn?"এখনো Doctor যুক্ত করা হয়নি।":"No doctors listed yet."}</p>}</>}
 {d&&<>
 <div className="mb-3 flex justify-end"><button aria-label={bn?"শেয়ার করুন":"Share"} onClick={()=>void share()}><Share2 size={21}/></button></div>
 <section className="rounded-xl bg-white p-3"><div className="flex items-start gap-3">{avatar(d,true)}<div className="min-w-0"><h2 className="text-lg font-semibold leading-snug">{contentText(d,"name",lang)}</h2><p className="mt-2 text-sm leading-relaxed">{contentText(d,"degree",lang)}</p><p className="mt-2 inline-block rounded-md bg-primary-soft px-2 py-1 text-sm font-semibold text-accent-foreground">{pick(d,"specialty",lang)}</p></div></div></section>
 <div className="my-4 grid grid-cols-2 divide-x rounded-xl border border-black/5 bg-white p-3 text-sm"><div className="pr-3"><p className="text-xs">{bn?"অভিজ্ঞতা":"Experience"}</p><strong>{contentText(d,"experience",lang)||"—"}</strong></div><div className="pl-3"><p className="text-xs">{bn?"BMDC নম্বর":"BMDC number"}</p><strong>{d.bmdc_number||"—"}</strong></div></div>
 {contentText(d,"workplace",lang)&&<section className="mb-4 text-sm"><p className="text-xs">{bn?"কর্মস্থল / চেম্বার":"Workplace / chamber"}</p><p className="mt-1 flex items-start gap-2 font-semibold"><MapPin size={16} className="shrink-0"/>{contentText(d,"workplace",lang)}</p></section>}
 <div className="mb-4 flex rounded-full bg-[#f3f4f2] p-1">{(["info","experience"] as const).map(x=><button key={x} onClick={()=>setTab(x)} className={`flex-1 rounded-full py-2 text-sm ${tab===x?"bg-white font-semibold":""}`}>{x==="info"?(bn?"তথ্য":"Information"):(bn?"অভিজ্ঞতা":"Experience")}</button>)}</div>
 {tab==="experience"?<p className="mb-4 whitespace-pre-line rounded-xl bg-[#fafbf9] p-4 text-sm">{contentText(d,"experience",lang)||"—"}</p>:<>
 {pick(d,"bio",lang)&&<p className="mb-4 whitespace-pre-line text-sm leading-relaxed">{pick(d,"bio",lang)}</p>}
 <div className="mb-3 grid grid-cols-2 gap-2">{(["phone","in_person"] as const).map(m=><button key={m} type="button" onClick={()=>setMode(m)} className={`rounded-xl border p-3 text-left ${mode===m?"border-primary bg-primary-soft":"border-black/10 bg-white"}`}><span className="block text-sm font-semibold">{m==="phone"?(bn?"ফোনে পরামর্শ":"Phone consultation"):(bn?"সরাসরি দেখান":"In-person visit")}</span><strong className="ecory-price mt-1 block text-base">{m==="phone"?price(d.consultation_fee,d.consultation_free):price(d.in_person_fee,d.in_person_free)}</strong></button>)}</div>
 <section className="rounded-xl bg-[#fafbf9] p-4 text-sm"><h3 className="mb-2 font-semibold">{bn?"সময়সূচি":"Schedule"}</h3><p className="whitespace-pre-line">{mode==="phone"?(contentText(d,"schedule",lang)||(bn?"সময়সূচি এখনো দেওয়া হয়নি":"Schedule not configured")):(contentText(d,"in_person_schedule",lang)||(bn?"সরাসরি দেখানোর সময়সূচি এখনো দেওয়া হয়নি":"In-person schedule not configured"))}</p></section>
 {(mode==="phone"?(d.consultation_free||d.consultation_fee!=null):(d.in_person_free||d.in_person_fee!=null))&&<DoctorBooking key={`${d.id}-${mode}`} doctor={d} bn={bn} mode={mode}/>}
 {mode==="phone"&&d.phone&&(phoneFree||paid?<a href={`tel:${d.phone}`} className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-primary bg-white p-3 text-sm font-semibold"><Phone size={17}/>{bn?"Doctor-কে কল করুন":"Call doctor"}</a>:<p className="mt-3 text-sm">{bn?"বুকিংয়ের ফি যাচাই হওয়ার পরে কল করতে পারবেন।":"Calling is available after your booking payment is verified."}</p>)}
 </>}
 </>}
 {bookings.data&&<Link to="/doctor-bookings" className="mt-6 block rounded-xl border bg-white px-4 py-3 text-center text-sm font-semibold">{bn?"আমার বুকিং":"My bookings"}</Link>}
 </Shell>;
}
