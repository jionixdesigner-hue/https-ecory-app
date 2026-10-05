import { createFileRoute, Link } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
import { MyDoctorBookings } from "@/components/DoctorBooking";
import { useSession } from "@/lib/auth";
import { useStore } from "@/lib/store";
export const Route=createFileRoute("/doctor-bookings")({component:Bookings});
function Bookings(){const {lang}=useStore();const {user,ready}=useSession();const bn=lang==="bn";return <Shell title={bn?"আমার বুকিং":"My bookings"}>{!ready?<p>{bn?"লোড হচ্ছে…":"Loading…"}</p>:user?<MyDoctorBookings bn={bn}/>:<Link to="/profile" className="underline">{bn?"বুকিং দেখতে Login করুন":"Sign in to view your bookings"}</Link>}</Shell>;}
