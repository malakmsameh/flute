import axios from 'axios'
import i18n from '../i18n'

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
  config.headers.set('X-Locale', i18n.resolvedLanguage || 'ar')
  return config
})

apiClient.interceptors.response.use(undefined, (requestError) => {
  const payload = requestError.response?.data || {}
  const validationMessage = payload.errors
    ? Object.values(payload.errors).flat().join(' ')
    : ''
  const message =
    validationMessage ||
    payload.message ||
    (requestError.response
      ? 'The request could not be completed.'
      : 'Unable to reach the server. Check your connection and try again.')

  const error = new Error(message)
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
    const error = new Error(payload.message || 'The request could not be completed.')
    error.status = response.status
    error.errors = payload.errors || {}
    throw error
  }

  return payload
}

export const apiData = (payload) => payload.data
