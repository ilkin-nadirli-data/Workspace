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
  const raw = localStorage.getItem(TOKEN_STORAGE_KEY)
  if (!raw) return null
  const cleaned = raw.trim().replace(/^Bearer\s+/i, '').trim()
  return cleaned || null
}

export function setStoredAuth(token, user) {
  if (token && typeof token === 'string') {
    const cleaned = token.trim().replace(/^Bearer\s+/i, '').trim()
    if (cleaned) {
      localStorage.setItem(TOKEN_STORAGE_KEY, cleaned)
    }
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

export function getMySkills() {
  return apiRequest('/skills/me', {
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

export function toggleOwnSkillStatus(skillId, status) {
  return apiRequest(`/skills/${skillId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(status ? { status } : {}),
  })
}

export function deleteSkill(skillId) {
  return apiRequest(`/skills/${skillId}`, {
    method: 'DELETE',
  })
}

// --- Skill Applications Endpoints ---

export function applyToSkill(skillId, message = '') {
  return apiRequest(`/skills/${skillId}/apply`, {
    method: 'POST',
    body: JSON.stringify({ message: message ? message.trim() : null }),
  })
}

export function getMyApplications() {
  return apiRequest('/applications/me', {
    method: 'GET',
  })
}

export function getIncomingApplications() {
  return apiRequest('/applications/incoming', {
    method: 'GET',
  })
}

export function updateApplicationStatus(appId, status) {
  return apiRequest(`/applications/${appId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

// --- Notifications Endpoints ---

export function getNotifications(limit = 30) {
  return apiRequest(`/notifications?limit=${encodeURIComponent(limit)}`, {
    method: 'GET',
  })
}

export function markNotificationRead(notifId) {
  return apiRequest(`/notifications/${notifId}/read`, {
    method: 'PATCH',
  })
}

export function markAllNotificationsRead() {
  return apiRequest('/notifications/read-all', {
    method: 'PATCH',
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

export function getMyRegisteredEvents() {
  return apiRequest('/events/me', {
    method: 'GET',
  })
}

export function cancelEventRegistration(eventId) {
  return apiRequest(`/events/${eventId}/register`, {
    method: 'DELETE',
  })
}

// --- Admin Dashboard Endpoints ---

export function getAdminStats(days = 14) {
  return apiRequest(`/admin/stats?days=${encodeURIComponent(days)}`, {
    method: 'GET',
  })
}

export function getAdminAnalytics(days = 14) {
  return apiRequest(`/admin/analytics?days=${encodeURIComponent(days)}`, {
    method: 'GET',
  })
}

export function getAdminSkills(search = '', status = 'all') {
  const params = new URLSearchParams()
  if (search && search.trim()) params.set('search', search.trim())
  if (status) params.set('status', status)
  const qs = params.toString()
  return apiRequest(`/admin/skills${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  })
}

export function adminUpdateSkill(skillId, payload) {
  return apiRequest(`/admin/skills/${skillId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function adminToggleSkillStatus(skillId, status) {
  return apiRequest(`/admin/skills/${skillId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(status ? { status } : {}),
  })
}

export function adminDeleteSkill(skillId) {
  return apiRequest(`/admin/skills/${skillId}`, {
    method: 'DELETE',
  })
}

export function getAdminEvents(search = '', status = 'all') {
  const params = new URLSearchParams()
  if (search && search.trim()) params.set('search', search.trim())
  if (status) params.set('status', status)
  const qs = params.toString()
  return apiRequest(`/admin/events${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  })
}

export function adminCreateEvent(payload) {
  return apiRequest('/admin/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function adminUpdateEvent(eventId, payload) {
  return apiRequest(`/admin/events/${eventId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function adminToggleEventStatus(eventId, status) {
  return apiRequest(`/admin/events/${eventId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(status ? { status } : {}),
  })
}

export function adminDeleteEvent(eventId) {
  return apiRequest(`/admin/events/${eventId}`, {
    method: 'DELETE',
  })
}

export function getAdminUsers(search = '', status = 'all') {
  const params = new URLSearchParams()
  if (search && search.trim()) params.set('search', search.trim())
  if (status) params.set('status', status)
  const qs = params.toString()
  return apiRequest(`/admin/users${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  })
}

export function adminToggleUserBlock(userId) {
  return apiRequest(`/admin/users/${userId}/block`, {
    method: 'PATCH',
  })
}

export function adminDeleteUser(userId) {
  return apiRequest(`/admin/users/${userId}`, {
    method: 'DELETE',
  })
}

export function getSuperAdminAdmins() {
  return apiRequest('/admin/admins', {
    method: 'GET',
  })
}

export function superAdminToggleAdminStatus(adminId) {
  return apiRequest(`/admin/admins/${adminId}/status`, {
    method: 'PATCH',
  })
}

export function getAdminAuditLogs({
  action = '',
  adminUsername = '',
  search = '',
  limit = 150,
} = {}) {
  const params = new URLSearchParams()
  if (action && action !== 'all') params.set('action', action)
  if (adminUsername && adminUsername !== 'all') {
    params.set('admin_username', adminUsername)
  }
  if (search && search.trim()) params.set('search', search.trim())
  if (limit) params.set('limit', String(limit))
  const qs = params.toString()
  return apiRequest(`/admin/audit-logs${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  })
}

export function adminCleanDemoData() {
  return apiRequest('/admin/clean-demo', {
    method: 'POST',
  })
}
