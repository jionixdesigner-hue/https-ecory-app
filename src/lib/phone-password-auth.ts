import { getSupabasePublicConfig } from "@/integrations/supabase/config";
import { fetchWithTimeout } from "./request-timeout";

/** Fail before a signup can send SMS when the hosted auth config is still in OTP mode. */
export async function requirePhonePasswordSetup() {
  const { url, key } = getSupabasePublicConfig();
  const response = await fetchWithTimeout(`${url}/auth/v1/settings`, { headers: { apikey: key } });
  if (!response.ok) throw new Error("Account service পাওয়া যায়নি। আবার চেষ্টা করুন।");
  const settings = await response.json() as { external?: { phone?: boolean }; phone_autoconfirm?: boolean };
  if (!settings.external?.phone || settings.phone_autoconfirm !== true)
    throw new Error("OTP ছাড়া নম্বর দিয়ে account খুলতে Supabase → Authentication → Providers → Phone-এ Auto-confirm SMS চালু করতে হবে। এখনই SMS পাঠানো হয়নি।");
}
