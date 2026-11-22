import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const url = env["VITE_SUPABASE_URL"]?.replace(/\/$/, "");
  const key = env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (url !== "https://zscgpczuneuqltbrgnck.supabase.co") {
    throw new Error("Set VITE_SUPABASE_URL to the Ecory-owned Supabase project in Vercel Environment Variables.");
  }
  if (!key || key.startsWith("sb_secret_")) {
    throw new Error("Set VITE_SUPABASE_PUBLISHABLE_KEY to the new project's public key; never use a secret key.");
  }
  return {
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) }, dedupe: ["react", "react-dom", "@tanstack/react-router"] },
    plugins: [
      tailwindcss(), tsconfigPaths(),
      tanstackStart({ server: { entry: "server" } }),
      nitro({ preset: "vercel" }),
      react(),
    ],
  };
});
