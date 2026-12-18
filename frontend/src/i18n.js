import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ar from './locales/ar.json'
import en from './locales/en.json'
import studentAr from './student/ar.json'
import studentEn from './student/en.json'

export const localeStorageKey = 'watter.preferred-locale'
const legacyLocaleStorageKey = 'flute.preferred-locale'
export const supportedLocales = ['ar', 'en']

export function isLocale(value) {
  return supportedLocales.includes(value)
}

export function readLocale() {
  try {
    const saved = window.localStorage.getItem(localeStorageKey) || window.localStorage.getItem(legacyLocaleStorageKey)
    return isLocale(saved) ? saved : 'ar'
  } catch {
    return 'ar'
  }
}

export function saveLocale(locale) {
  try {
    window.localStorage.setItem(localeStorageKey, locale)
  } catch {
    // Keep the active in-memory preference when browser storage is unavailable.
  }
}

void i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: { ...ar, student: studentAr } },
    en: { translation: { ...en, student: studentEn } },
  },
  lng: readLocale(),
  fallbackLng: 'ar',
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
})

export default i18n
