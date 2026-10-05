import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
export default defineConfig({
  plugins: [tanstackRouter({target:"react",autoCodeSplitting:true}), react(), tailwindcss(), tsconfigPaths()],
  build: { outDir: "dist-android", rollupOptions: { input: "mobile/index.html" } },
});
