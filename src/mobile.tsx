import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { initializeNotificationLinks } from "./lib/notification-links";
import { getRouter } from "./router";
import "./styles.css";
// The native WebView already owns its document shell. Do not render a
// second html/body tree inside #root when route metadata changes.
import { Route as RootRoute } from "./routes/__root";
Object.assign(RootRoute.options, {
  shellComponent: ({ children }: { children: ReactNode }) => <>{children}</>,
});
const router = getRouter();
void initializeNotificationLinks(path => { void router.navigate({ to: path }).catch(error => console.error("Notification navigation failed", error)); });
if (Capacitor.isNativePlatform()) {
  void App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack) router.history.back();
    else void App.exitApp();
  });
}
createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
