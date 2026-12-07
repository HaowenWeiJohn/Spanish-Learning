import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { Lang } from '../content/schema';
import en from './en.json';
import zh from './zh.json';

export const i18n = i18next.createInstance();

const HTML_LANG: Record<Lang, string> = { en: 'en', zh: 'zh-Hans' };

function applyDocumentLang(lang: Lang): void {
  if (typeof document !== 'undefined') document.documentElement.lang = HTML_LANG[lang];
}

export function initI18n(lang: Lang): void {
  if (!i18n.isInitialized) {
    i18n.use(initReactI18next).init({
      resources: { en: { translation: en }, zh: { translation: zh } },
      lng: lang,
      fallbackLng: 'en',
      initAsync: false,
      interpolation: { escapeValue: false },
    });
  } else {
    void i18n.changeLanguage(lang);
  }
  applyDocumentLang(lang);
}

export function setLang(lang: Lang): void {
  void i18n.changeLanguage(lang);
  applyDocumentLang(lang);
}
