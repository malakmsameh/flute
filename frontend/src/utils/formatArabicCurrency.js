const currencyNames = {
  JOD: 'دينار أردني',
  USD: 'دولار أمريكي',
  EUR: 'يورو',
}

export function getArabicCurrencyName(currency) {
  return currencyNames[currency] || currency
}

export function formatArabicCurrency(amount, currency = 'JOD') {
  const number = new Intl.NumberFormat('ar-JO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0)

  return `${number} ${currencyNames[currency] || currency}`
}
