// Supabase Auth "Send SMS" hook → BulkSMSBD (bulksmsbd.net).
// Supabase generates the OTP and calls this function; we only deliver the text.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   SEND_SMS_HOOK_SECRET  the "v1,whsec_..." secret shown when the hook is created
//   BULKSMSBD_API_KEY     API key from the BulkSMSBD dashboard
//   BULKSMSBD_SENDER_ID   approved sender ID from the BulkSMSBD dashboard
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

const fail = (status: number, message: string) =>
  new Response(JSON.stringify({ error: { http_code: status, message } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const BULKSMSBD_ERRORS: Record<number, string> = {
  1001: "Invalid number",
  1002: "Sender ID not correct or disabled",
  1003: "Required fields missing",
  1005: "Provider internal error",
  1006: "Balance validity not available",
  1007: "Insufficient balance",
  1011: "User ID not found",
  1012: "Masking SMS must be sent in Bengali",
  1031: "Account not verified",
  1032: "IP not whitelisted — disable IP whitelisting in BulkSMSBD",
};

// Accepts +8801XXXXXXXXX, 8801XXXXXXXXX or 01XXXXXXXXX; returns 8801XXXXXXXXX.
function toBulkSmsBdNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("880") ? digits.slice(2) : digits;
  return /^01[3-9]\d{8}$/.test(local) ? `88${local}` : null;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return fail(405, "Method not allowed");

  const hookSecret = Deno.env.get("SEND_SMS_HOOK_SECRET");
  const apiKey = Deno.env.get("BULKSMSBD_API_KEY");
  const senderId = Deno.env.get("BULKSMSBD_SENDER_ID");
  if (!hookSecret || !apiKey || !senderId) return fail(500, "SMS hook is not configured");

  const payload = await req.text();
  let event: { user?: { phone?: string }; sms?: { otp?: string } };
  try {
    const wh = new Webhook(hookSecret.replace(/^v1,whsec_/, ""));
    event = wh.verify(payload, Object.fromEntries(req.headers)) as typeof event;
  } catch {
    return fail(401, "Invalid hook signature");
  }

  const number = toBulkSmsBdNumber(event.user?.phone ?? "");
  const otp = event.sms?.otp ?? "";
  if (!number) return fail(400, "Only Bangladeshi mobile numbers are supported");
  if (!/^\d{4,10}$/.test(otp)) return fail(400, "Missing OTP");

  // Fully Bengali text: BulkSMSBD requires Bengali for masking (brand-name) sender IDs.
  const message = `আপনার ইকোরি লগইন কোড: ${otp}। এই কোড কাউকে দেবেন না।`;

  try {
    const res = await fetch("https://bulksmsbd.net/api/smsapi", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        api_key: apiKey,
        type: "text",
        number,
        senderid: senderId,
        message,
      }),
      signal: AbortSignal.timeout(10000),
    });
    const text = await res.text();
    let code = NaN;
    try {
      code = Number(JSON.parse(text).response_code);
    } catch {
      /* non-JSON reply */
    }
    if (code === 202) return new Response("{}", { headers: { "Content-Type": "application/json" } });
    const reason = BULKSMSBD_ERRORS[code] ?? `Provider rejected the SMS (${code || res.status})`;
    console.error("BulkSMSBD rejected OTP SMS", { code, status: res.status, body: text.slice(0, 200) });
    return fail(502, reason);
  } catch (e) {
    console.error("BulkSMSBD request failed", String(e));
    return fail(502, "Could not reach the SMS provider");
  }
});
