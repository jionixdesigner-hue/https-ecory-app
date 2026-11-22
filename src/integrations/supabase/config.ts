export const ECORY_SUPABASE_URL = "https://zscgpczuneuqltbrgnck.supabase.co";

export function getSupabasePublicConfig() {
  const url = import.meta.env["VITE_SUPABASE_URL"]?.replace(/\/$/, "");
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (url !== ECORY_SUPABASE_URL || !key || key.startsWith("sb_secret_")) {
    throw new Error("Ecory Supabase configuration is missing or points to the wrong project. Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then rebuild.");
  }
  return { url, key };
}
