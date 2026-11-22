export function safeDoctorPaymentLink(value: unknown) {
  if (typeof value !== "string") return "";
  const link = value.trim();
  if (!/^https:\/\//i.test(link) || !URL.canParse(link)) return "";
  const url = new URL(link);
  return url.protocol === "https:" && !url.username && !url.password
    ? url.href
    : "";
}

export function doctorPaymentLink(settings: unknown) {
  if (
    !settings ||
    typeof settings !== "object" ||
    !("doctor_bkash_payment_link" in settings)
  )
    return "";
  return safeDoctorPaymentLink(settings.doctor_bkash_payment_link);
}

export function doctorPaymentMode(settings: unknown) {
  if (
    settings &&
    typeof settings === "object" &&
    "doctor_payment_mode" in settings
  )
    return settings.doctor_payment_mode === "link" ? "link" : "gateway";
  return doctorPaymentLink(settings) ? "link" : "gateway";
}
