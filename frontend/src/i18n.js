import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ar from './locales/ar.json'
import en from './locales/en.json'
import studentAr from './student/ar.json'
import studentEn from './student/en.json'

export const supportedLocales = ['ar', 'en']

export function isLocale(value) {
  return supportedLocales.includes(value)
}

void i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: { ...ar, student: studentAr } },
    en: { translation: { ...en, student: studentEn } },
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
