import { createContext, useContext, useState } from 'react';
import T from '../i18n/translations';

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, _setLang] = useState(localStorage.getItem('agri_lang') || 'en');

  const setLang = (code) => {
    _setLang(code);
    localStorage.setItem('agri_lang', code);
  };

  const t = T[lang] || T.en;

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export const useLang = () => useContext(LangContext);
