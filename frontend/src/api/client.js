


import { readLocale } from '../i18n'

function csrfToken() {
  const value = document.cookie.split('; ').find((cookie) => cookie.startsWith('XSRF-TOKEN='))?.slice('XSRF-TOKEN='.length)
  return value ? decodeURIComponent(value) : ''
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const requestMethod = method.toUpperCase()
  const isMultipart = body instanceof FormData
  const response = await fetch(path, {
    method: requestMethod,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'X-Locale': readLocale(),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(requestMethod === 'GET' ? {} : { 'X-XSRF-TOKEN': csrfToken() }),
      ...(body && !isMultipart ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: isMultipart ? body : JSON.stringify(body) } : {}),
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok || payload.success === false) {
    const validationMessage = payload.errors
      ? Object.values(payload.errors).flat().join(' ')
      : ''
    throw new Error(validationMessage || payload.message || `Request failed (${response.status})`)
  }

  return payload
}

export const apiData = (payload) => payload.data

