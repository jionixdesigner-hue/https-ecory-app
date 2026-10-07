import {DoctorProfileMedia} from "@/components/DoctorProfileMedia";
import {bookingDate} from "@/lib/booking-format";
import { useState,useEffect } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { DoctorBooking } from "@/components/DoctorBooking";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Phone, Stethoscope, ChevronRight, MapPin, Share2, Heart, Video, CalendarDays } from "lucide-react";
import { Shell } from "@/components/Shell";
import { BDT, pick, contentText, useStore, useTable } from "@/lib/store";

export const Route = createFileRoute("/doctor")({
 validateSearch:(s:Record<string,unknown>)=>({doctor:typeof s["doctor"]==="string"?s["doctor"]:undefined}),
 head:()=>({meta:[{title:"ডাক্তার — ইকোরি"}]}),component:Doctor,
});
function Doctor(){
 const {doctor:id}=Route.useSearch();const navigate=useNavigate();const {t,lang}=useStore();const bn=lang==="bn";
 const {data=[],isLoading,error}=useTable("doctors");const {user}=useSession();
 const [mode,setMode]=useState<"phone"|"in_person">("phone");const [tab,setTab]=useState<"info"|"experience"|"reviews"|"clips">("info");const [openRequest,setOpenRequest]=useState(0);const [saved,setSaved]=useState<string[]>([]);
 useEffect(()=>{try{const a=JSON.parse(localStorage.getItem("ecory-saved-doctors")||"[]");if(Array.isArray(a))setSaved(a.filter(x=>typeof x==="string"));}catch{}},[]);
 useEffect(()=>{setTab("info");setMode("phone");setOpenRequest(0);},[id]);
 function favourite(){if(!id)return;const a=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];setSaved(a);try{localStorage.setItem("ecory-saved-doctors",JSON.stringify(a));}catch{}}
 const bookings=useQuery({queryKey:["my-doctor-bookings-exists",user?.id],enabled:!!user,queryFn:async()=>{const r=await supabase.from("doctor_bookings").select("id").eq("user_id",user!.id).limit(1);if(r.error)throw r.error;return !!r.data.length;}});
 const payments=useQuery({queryKey:["doctor-paid-access",user?.id],enabled:!!user,refetchInterval:15000,queryFn:async()=>{const r=await supabase.from("doctor_bookings").select("doctor_id,payment_status,status,consultation_mode").eq("user_id",user!.id).eq("payment_status","paid").neq("status","cancelled");if(r.error)throw r.error;return r.data;}});
 const d=data.find(x=>x.id===id);
 function price(fee:number|null,free:boolean){return free||fee===0?(bn?"বিনামূল্যে":"Free"):fee==null?(bn?"এখনো নির্ধারিত নয়":"Not configured"):BDT(fee);}
 const avatar=(doctor:typeof data[number],large=false)=>doctor.photo?<img src={doctor.photo} alt={contentText(doctor,"name",lang)} className={large?"h-32 w-24 shrink-0 rounded-xl object-cover sm:h-40 sm:w-32":"aspect-square w-full rounded-lg object-cover"}/>:<span className={`flex items-center justify-center rounded-xl bg-primary-soft ${large?"h-32 w-24 shrink-0":"aspect-square w-full"}`}><Stethoscope size={40}/></span>;
 async function share(){const url=new URL(window.location.href);try{if(navigator.share)await navigator.share({title:d?contentText(d,"name",lang):"Ecory",url:url.href});else{await navigator.clipboard.writeText(url.href);toast.success(bn?"লিংক কপি হয়েছে":"Link copied");}}catch(e){if((e as Error).name!=="AbortError")toast.error(bn?"শেয়ার করা যায়নি":"Unable to share");}}
 const phoneFree=d&&(d.consultation_free||d.consultation_fee===0);
 const paid=payments.data?.some(b=>b.doctor_id===d?.id&&b.consultation_mode==="phone");
 const selectedFee=d?(mode==="phone"?d.consultation_fee:d.in_person_fee):null;
 const selectedFree=d?(mode==="phone"?d.consultation_free:d.in_person_free):false;
 const configured=!!d&&(selectedFree||selectedFee!=null);
 function startBooking(){setTab("info");setOpenRequest(x=>x+1);requestAnimationFrame(()=>document.getElementById("doctor-booking-form")?.scrollIntoView({block:"center",behavior:"smooth"}));}
 const footer=d?<div className="flex items-center gap-3 border-t border-black/10 bg-white p-3"><div className="min-w-0 flex-1"><p className="text-xs font-semibold">{bn?"কনসালটেশন ফি":"Consultation fee"}</p><strong className="ecory-price text-xl">{price(selectedFee,selectedFree)}</strong></div><button disabled={!configured} onClick={startBooking} className="min-w-[60%] rounded-lg bg-primary px-4 py-3.5 text-sm font-semibold text-primary-foreground disabled:bg-black/20">{bn?(mode==="phone"?"ফোনে পরামর্শ বুক করুন":"সরাসরি দেখানোর বুকিং"):(mode==="phone"?"Book phone consultation":"Book in-person visit")}</button></div>:undefined;
 return <Shell title={d?(bn?"Doctor প্রোফাইল":"Doctor profile"):t("doctor")} hideNavigation={!!d} bottomBar={footer} headerAction={d?<div className="flex gap-4"><button onClick={favourite} aria-label={bn?"Doctor সংরক্ষণ":"Save doctor"}><Heart size={23} className="text-red-400" fill={saved.includes(d.id)?"currentColor":"none"}/></button><button aria-label={bn?"শেয়ার করুন":"Share"} onClick={()=>void share()}><Share2 size={22}/></button></div>:undefined} onBack={id?()=>void navigate({to:"/doctor",search:{doctor:undefined}}):undefined}>
 {isLoading&&<p>{bn?"লোড হচ্ছে…":"Loading…"}</p>}{error&&<p>{bn?"তালিকা লোড হয়নি।":"Could not load doctors."}</p>}
 {!isLoading&&!error&&id&&!d&&<p>{bn?"Doctor পাওয়া যায়নি।":"Doctor not found."}</p>}
 {!id&&<><h2 className="mb-3 text-base font-semibold">{bn?"আমাদের Doctor-গণ":"Our doctors"}</h2><div className="grid grid-cols-2 gap-3">{data.map(x=><Link key={x.id} to="/doctor" search={{doctor:x.id}} className="ecory-doctor-card min-w-0 rounded-xl border border-black/10 bg-white p-2">{avatar(x)}<h3 className="mt-2 text-sm font-semibold leading-snug">{contentText(x,"name",lang)}</h3><p className="mt-1 text-xs leading-snug">{pick(x,"specialty",lang)}</p><div className="mt-2 flex items-center justify-between gap-1"><strong className="ecory-price text-sm">{price(x.consultation_fee,x.consultation_free)}</strong><ChevronRight size={18}/></div></Link>)}</div>{!isLoading&&!error&&!data.length&&<p>{bn?"এখনো Doctor যুক্ত করা হয়নি।":"No doctors listed yet."}</p>}</>}
 {d&&<>
 <section className="rounded-xl bg-white p-3"><div className="flex items-start gap-3"><div className="relative shrink-0 rounded-xl border-4 border-white">{avatar(d,true)}{d.availability&&d.availability!=="unknown"&&<span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] text-white ${d.availability==="online"?"bg-green-600":"bg-red-400"}`}>{d.availability==="online"?(bn?"অনলাইন":"Online"):(bn?"অফলাইন":"Offline")}</span>}</div><div className="min-w-0"><h2 className="text-lg font-semibold leading-snug">{contentText(d,"name",lang)}</h2><p className="mt-2 text-sm leading-relaxed">{contentText(d,"degree",lang)}</p><p className="mt-2 inline-block ecory-doctor-specialty bg-primary px-2 py-1 pr-4 text-sm font-semibold text-primary-foreground">{pick(d,"specialty",lang)}</p></div></div></section>
 <div className="my-4 grid grid-cols-2 divide-x divide-dashed divide-black/20 bg-white px-3 py-4 text-sm"><div className="pr-3"><p className="text-xs">{bn?"অভিজ্ঞতা":"Experience"}</p><strong>{contentText(d,"experience",lang)||"—"}</strong></div><div className="pl-3"><p className="text-xs">{bn?"BMDC নম্বর":"BMDC number"}</p><strong>{d.bmdc_number||"—"}</strong></div></div>
 {contentText(d,"workplace",lang)&&<section className="mb-4 text-sm"><p className="text-xs">{bn?"কর্মস্থল / চেম্বার":"Workplace / chamber"}</p><p className="mt-1 flex items-start gap-2 font-semibold"><MapPin size={16} className="shrink-0"/>{contentText(d,"workplace",lang)}</p></section>}
 <div className="mb-4 flex rounded-full bg-[#f3f4f2] p-1">{(["info","experience","reviews","clips"] as const).map(x=><button key={x} onClick={()=>setTab(x)} className={`flex-1 rounded-full py-2 text-sm ${tab===x?"bg-white font-semibold":""}`}>{x==="info"?(bn?"তথ্য":"Information"):x==="experience"?(bn?"অভিজ্ঞতা":"Experience"):x==="reviews"?(bn?"রিভিউ":"Reviews"):(bn?"ক্লিপস":"Clips")}</button>)}</div>
 {tab==="reviews"?<DoctorProfileMedia value={d.profile_reviews} bn={bn}/>:tab==="clips"?<DoctorProfileMedia value={d.profile_clips} bn={bn} clips/>:tab==="experience"?<p className="mb-4 whitespace-pre-line rounded-xl bg-[#fafbf9] p-4 text-sm">{contentText(d,"experience",lang)||"—"}</p>:<>
 <h3 className="mb-3 text-sm font-semibold text-accent-foreground">{bn?"সংক্ষেপে":"Overview"}</h3>
 {pick(d,"bio",lang)&&<p className="mb-4 whitespace-pre-line text-sm leading-relaxed">{pick(d,"bio",lang)}</p>}
 <div className="mb-3 grid grid-cols-2 gap-2">{(["phone","in_person"] as const).map(m=><button key={m} type="button" onClick={()=>{setMode(m);setOpenRequest(0);}} className={`rounded-xl border p-3 text-left ${mode===m?"border-primary bg-primary-soft":"border-black/10 bg-white"}`}><span className="block text-sm font-semibold">{m==="phone"?(bn?"ফোনে পরামর্শ":"Phone consultation"):(bn?"সরাসরি দেখান":"In-person visit")}</span><strong className="ecory-price mt-1 block text-base">{m==="phone"?price(d.consultation_fee,d.consultation_free):price(d.in_person_fee,d.in_person_free)}</strong></button>)}</div>
 <section className="rounded-xl bg-[#fafbf9] p-4 text-sm"><h3 className="mb-2 flex items-center gap-2 font-semibold">{mode==="phone"?<Video size={18}/>:<CalendarDays size={18}/>} {bn?"পরামর্শের সময়সূচি":"Consultation schedule"}</h3><p className="whitespace-pre-line">{mode==="phone"?(contentText(d,"schedule",lang)||(bn?"সময়সূচি এখনো দেওয়া হয়নি":"Schedule not configured")):(contentText(d,"in_person_schedule",lang)||(bn?"সরাসরি দেখানোর সময়সূচি এখনো দেওয়া হয়নি":"In-person schedule not configured"))}</p></section>
 <section className="mt-3 grid grid-cols-2 gap-x-4 gap-y-5 rounded-xl bg-[#fafafa] p-4 text-sm">{[
 [bn?"কনসালটেশন ফি":"Consultation fee",price(selectedFee,selectedFree)],
 [bn?"ফলো-আপ ফি":"Follow-up fee",d.followup_fee==null?"—":price(d.followup_fee,d.followup_fee===0)],
 [bn?"রোগী দেখেছেন":"Patients seen",d.patients_seen==null?"—":new Intl.NumberFormat(bn?"bn-BD":"en-US").format(d.patients_seen)],
 [bn?"ইকোরিতে যোগদান":"Joined Ecory",d.joined_on?bookingDate(d.joined_on,bn):"—"],
 [bn?"Doctor কোড":"Doctor code",d.doctor_code||"—"],
 [bn?"পরামর্শের গড় সময়":"Average consultation time",d.consultation_minutes==null?"—":`${new Intl.NumberFormat(bn?"bn-BD":"en-US").format(d.consultation_minutes)} ${bn?"মিনিট":"minutes"}`],
 ].map(([label,value],i)=><div key={label}><p className="text-xs">{label}</p><p className="mt-1 font-semibold">{value}</p>{i===1&&d.followup_days!=null&&<p className="mt-1 text-xs">({new Intl.NumberFormat(bn?"bn-BD":"en-US").format(d.followup_days)} {bn?"দিনের মধ্যে":"days"})</p>}</div>)}</section>
 <div id="doctor-booking-form">{configured&&<DoctorBooking key={`${d.id}-${mode}`} doctor={d} bn={bn} mode={mode} openRequest={openRequest} hideTrigger/>}</div>
 {mode==="phone"&&d.phone&&(phoneFree||paid?<a href={`tel:${d.phone}`} className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-primary bg-white p-3 text-sm font-semibold"><Phone size={17}/>{bn?"Doctor-কে কল করুন":"Call doctor"}</a>:<p className="mt-3 text-sm">{bn?"বুকিংয়ের ফি যাচাই হওয়ার পরে কল করতে পারবেন।":"Calling is available after your booking payment is verified."}</p>)}
 </>}
 </>}
 {bookings.data&&<Link to="/doctor-bookings" className="mt-6 block rounded-xl border bg-white px-4 py-3 text-center text-sm font-semibold">{bn?"আমার বুকিং":"My bookings"}</Link>}
 </Shell>;
}
