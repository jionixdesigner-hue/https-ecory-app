import { createContext, useContext } from "react";

export type AdminLanguage = "bn" | "en";
export const AdminLanguageContext = createContext<AdminLanguage>("bn");

export function useAdminText() {
  const language = useContext(AdminLanguageContext);
  return (bn: string, en: string) => language === "en" ? en : bn;
}
