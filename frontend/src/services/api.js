import { uiMessages } from '../data/mockData'

function resolveApiBaseUrl() {
  const rawEnvUrl = (
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    ''
  ).trim()

  if (rawEnvUrl) {
    const cleaned = rawEnvUrl.replace(/\/+$/, '')
    return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`
  }

  return import.meta.env.PROD
    ? 'https://fifsspace-api.onrender.com/api'
    : 'http://127.0.0.1:8000/api'
}

export const API_BASE_URL = resolveApiBaseUrl()

export const TOKEN_STORAGE_KEY = 'unigroup_access_token'
export const USER_STORAGE_KEY = 'unigroup_user'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setStoredAuth(token, user) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  }
  if (user) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
  }
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(USER_STORAGE_KEY)
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function extractErrorMessage(data, status) {
  if (data) {
    if (typeof data.detail === 'string') return data.detail
    if (Array.isArray(data.detail) && data.detail.length > 0) {
      const first = data.detail[0]
      if (typeof first?.msg === 'string') return first.msg
    }
    if (typeof data.message === 'string') return data.message
  }
  if (status >= 500) {
    return uiMessages.error.server.message
  }
  return uiMessages.error.submission.message
}

async function apiRequest(endpoint, options = {}) {
  const token = getStoredToken()
  const headers = {
    Accept: 'application/json',
    ...options.headers,
  }

  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    })
  } catch {
    const networkError = new Error(uiMessages.error.network.message)
    networkError.title = uiMessages.error.network.title
    networkError.status = 0
    throw networkError
  }

  let data = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      data = await response.json()
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    const err = new Error(extractErrorMessage(data, response.status))
    err.status = response.status
    err.data = data
    throw err
  }

  return data
}

// --- Auth Endpoints ---

export function registerUser(payload) {
  return apiRequest('/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function loginUser(payload) {
  return apiRequest('/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getCurrentUser() {
  return apiRequest('/me', {
    method: 'GET',
  })
}

// --- Skills Endpoints ---

export function getSkills(search = '', category = '', workFormat = '') {
  const params = new URLSearchParams()
  if (search && search.trim()) {
    params.set('search', search.trim())
  }
  if (
    category &&
    category.trim() &&
    !['all', 'hamısı', 'bütün kateqoriyalar'].includes(
      category.trim().toLowerCase()
    )
  ) {
    params.set('category', category.trim())
  }
  if (
    workFormat &&
    workFormat.trim() &&
    !['all', 'hamısı'].includes(workFormat.trim().toLowerCase())
  ) {
    params.set('work_format', workFormat.trim())
  }
  const queryString = params.toString()
  return apiRequest(`/skills${queryString ? `?${queryString}` : ''}`, {
    method: 'GET',
  })
}

export function getSkillById(skillId) {
  return apiRequest(`/skills/${skillId}`, {
    method: 'GET',
  })
}

export function createSkill(payload) {
  return apiRequest('/skills', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateSkill(skillId, payload) {
  return apiRequest(`/skills/${skillId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteSkill(skillId) {
  return apiRequest(`/skills/${skillId}`, {
    method: 'DELETE',
  })
}

// --- Events Endpoints ---

export function getEvents(search = '', category = '', format = '') {
  const params = new URLSearchParams()
  if (search && search.trim()) {
    params.set('search', search.trim())
  }
  if (
    category &&
    category.trim() &&
    !['all', 'hamısı', 'bütün kateqoriyalar'].includes(
      category.trim().toLowerCase()
    )
  ) {
    params.set('category', category.trim())
  }
  if (
    format &&
    format.trim() &&
    !['all', 'hamısı'].includes(format.trim().toLowerCase())
  ) {
    params.set('format', format.trim())
  }
  const queryString = params.toString()
  return apiRequest(`/events${queryString ? `?${queryString}` : ''}`, {
    method: 'GET',
  })
}

export function getEventById(eventId) {
  return apiRequest(`/events/${eventId}`, {
    method: 'GET',
  })
}

export function registerForEvent(eventId) {
  return apiRequest(`/events/${eventId}/register`, {
    method: 'POST',
  })
}
