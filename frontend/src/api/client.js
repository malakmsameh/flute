import axios from 'axios'
import { readLocale } from '../i18n'

function arabicRequestError(requestError) {
  const status = requestError.response?.status
  const payload = requestError.response?.data || {}
  const arabicText = /[\u0600-\u06FF]/
  const validation = payload.errors ? Object.values(payload.errors).flat().find((message) => arabicText.test(message)) : null
  if (validation) return validation
  if (payload.message && arabicText.test(payload.message)) return payload.message
  if (!requestError.response) return 'تعذّر الاتصال بالخادم. تحقّق من اتصال الإنترنت وحاول مرة أخرى.'
  if (status === 401) return 'انتهت جلستك أو يلزم تسجيل الدخول للمتابعة.'
  if (status === 403) return 'ليست لديك صلاحية لتنفيذ هذا الإجراء.'
  if (status === 404) return 'العنصر المطلوب غير موجود أو لم يعد متاحًا.'
  if (status === 409) return 'يتعارض هذا الإجراء مع حالة البيانات الحالية.'
  if (status === 422) return 'تحقّق من البيانات المدخلة ثم حاول مرة أخرى.'
  if (status === 429) return 'أرسلت طلبات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.'
  if (status >= 500) return 'حدث خطأ في الخادم. حاول مرة أخرى بعد قليل.'
  return 'تعذّر إكمال الطلب. تحقّق من البيانات وحاول مرة أخرى.'
}

export const apiClient = axios.create({
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    Accept: 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  config.headers.set('X-Locale', readLocale())
  return config
})

apiClient.interceptors.response.use(undefined, (requestError) => {
  const payload = requestError.response?.data || {}
  const error = new Error(arabicRequestError(requestError))
  error.status = requestError.response?.status
  error.errors = payload.errors || {}
  error.code = requestError.code
  return Promise.reject(error)
})

export async function apiRequest(
  path,
  { method = 'GET', body, signal, token } = {},
) {
  const response = await apiClient.request({
    url: path,
    method: method.toUpperCase(),
    data: body,
    signal,
    ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
  })

  const payload = response.data

  if (payload?.success === false) {
    const error = new Error(arabicRequestError({ response: { status: response.status, data: payload } }))
    error.status = response.status
    error.errors = payload.errors || {}
    throw error
  }

  return payload
}

export const apiData = (payload) => payload.data
