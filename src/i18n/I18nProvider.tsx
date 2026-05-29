import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { dict, type Lang } from "./translations";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string };
const I18nCtx = createContext<Ctx | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window === "undefined") return "sq";
    return (localStorage.getItem("upio_lang") as Lang) || "sq";
  });

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("language").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data?.language && ["sq", "en", "mk"].includes(data.language)) {
        setLangState(data.language as Lang);
        localStorage.setItem("upio_lang", data.language);
      }
    });
  }, [user]);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("upio_lang", l);
    if (user) supabase.from("profiles").update({ language: l }).eq("id", user.id).then(() => {});
  };

  const t = (k: string) => dict[lang]?.[k] ?? dict.sq[k] ?? k;

  return <I18nCtx.Provider value={{ lang, setLang, t }}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => {
  const context = useContext(I18nCtx);
  if (!context) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return context;
};