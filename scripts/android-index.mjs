import { copyFileSync, cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";

copyFileSync("dist-android/mobile/index.html", "dist-android/index.html");

// Android-only offline catalog: bundled product photos and descriptions that open
// when the phone has no internet. Prices, stock and ordering still need a connection.
if (existsSync("android-offline/index.html")) {
  cpSync("android-offline", "dist-android/offline", {
    recursive: true,
    filter: (src) => !src.endsWith("redirect-snippet.html"),
  });
  const snippet = readFileSync("android-offline/redirect-snippet.html", "utf8");
  const index = readFileSync("dist-android/index.html", "utf8");
  if (!index.includes('const catalog = "/offline/index.html"')) {
    writeFileSync("dist-android/index.html", index.replace(/<head>/i, `<head>\n${snippet}`));
  }
}
