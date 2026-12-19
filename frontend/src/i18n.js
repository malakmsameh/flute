import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ar from './locales/ar.json'
import studentAr from './student/ar.json'

export const localeStorageKey = 'watter.preferred-locale'
const legacyLocaleStorageKey = 'flute.preferred-locale'
export const supportedLocales = ['ar']

export function isLocale(value) {
  return supportedLocales.includes(value)
}

export function readLocale() {
  try {
    window.localStorage.removeItem(legacyLocaleStorageKey)
    window.localStorage.setItem(localeStorageKey, 'ar')
    return 'ar'
  } catch {
    return 'ar'
  }
}

export function saveLocale() {
  try {
    window.localStorage.setItem(localeStorageKey, 'ar')
  } catch {
    // Keep the active in-memory preference when browser storage is unavailable.
  }
}

void i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: { ...ar, student: studentAr } },
  },
  lng: 'ar',
  fallbackLng: 'ar',
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
})

export default i18n
