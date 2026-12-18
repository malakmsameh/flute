import axios from 'axios'
import { readLocale } from '../i18n'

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
  const validationMessage = payload.errors
    ? Object.values(payload.errors).flat().join(' ')
    : ''
  const message =
    validationMessage ||
    payload.message ||
    requestError.message ||
    'The request could not be completed.'

  const error = new Error(message)
  error.status = requestError.response?.status
  error.errors = payload.errors || {}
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
    throw new Error(payload.message || 'The request could not be completed.')
  }

  return payload
}

export const apiData = (payload) => payload.data