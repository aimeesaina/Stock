import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { translations, type Lang } from "./translations";

type LanguageContextType = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
};

const STORAGE_KEY = "stockpro_language";

function getInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "fr" || saved === "rw") return saved;
  } catch {}
  return "en";
}

const defaultValue: LanguageContextType = {
  lang: "en",
  setLang: () => {},
  t: (key: string) => translations.en[key] || key,
};

// Use globalThis to keep the same context instance across HMR reloads
const globalKey = "__stockpro_language_context__";
const g = globalThis as any;
const LanguageContext: React.Context<LanguageContextType> =
  g[globalKey] ?? (g[globalKey] = createContext<LanguageContextType>(defaultValue));

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(getInitialLang);

  const setLang = useCallback((newLang: Lang) => {
    setLangState(newLang);
    try { localStorage.setItem(STORAGE_KEY, newLang); } catch {}
  }, []);

  const t = useCallback(
    (key: string) => translations[lang][key] || translations.en[key] || key,
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
