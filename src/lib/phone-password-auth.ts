import { getSupabasePublicConfig } from "@/integrations/supabase/config";
import { fetchWithTimeout } from "./request-timeout";

/** Fail before a signup can send SMS when the hosted auth config is still in OTP mode. */
export async function requirePhonePasswordSetup(allowOtp = false) {
  const { url, key } = getSupabasePublicConfig();
  const response = await fetchWithTimeout(`${url}/auth/v1/settings`, { headers: { apikey: key } });
  if (!response.ok) throw new Error("Account service পাওয়া যায়নি। আবার চেষ্টা করুন।");
  const settings = await response.json() as { external?: { phone?: boolean }; phone_autoconfirm?: boolean };
  if (!settings.external?.phone)
    throw new Error("ফোন নম্বর দিয়ে অ্যাকাউন্ট সেবা এখনো চালু হয়নি। আপাতত ইমেইল ব্যবহার করুন।");
  if (!allowOtp && settings.phone_autoconfirm !== true)
    throw new Error("নম্বর যাচাইয়ের সেবা এখনো প্রস্তুত নয়। আপাতত ইমেইল দিয়ে অ্যাকাউন্ট খুলুন।");
}
