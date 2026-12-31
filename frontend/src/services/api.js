import { uiMessages } from '../data/mockData'

const PRODUCTION_FALLBACK_API = 'https://fifsspace-api.onrender.com/api'
const DEV_FALLBACK_API = 'http://127.0.0.1:8000/api'

function resolveApiBaseUrl() {
  const rawEnvUrl = (
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    ''
  )
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim()

  if (rawEnvUrl) {
    const isLocalUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(
      rawEnvUrl
    )
    // Guard production builds from accidental local .env localhost URLs
    if (import.meta.env.PROD && isLocalUrl) {
      return PRODUCTION_FALLBACK_API
    }
    const cleaned = rawEnvUrl.replace(/\/+$/, '')
    return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`
  }

  return import.meta.env.PROD ? PRODUCTION_FALLBACK_API : DEV_FALLBACK_API
}

export const API_BASE_URL = resolveApiBaseUrl()

export const TOKEN_STORAGE_KEY = 'unigroup_access_token'
export const USER_STORAGE_KEY = 'unigroup_user'

// --- Lightweight In-Memory Client GET Cache (TTL ~60s) + Request Deduplication ---
const DEFAULT_GET_CACHE_TTL_MS = 60_000
const getCacheStore = new Map()
const inFlightGetRequests = new Map()

export function invalidateApiCache(prefix = '') {
  if (!prefix) {
    getCacheStore.clear()
    inFlightGetRequests.clear()
    return
  }
  for (const key of getCacheStore.keys()) {
    if (key.includes(prefix)) {
      getCacheStore.delete(key)
    }
  }
}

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
  invalidateApiCache()
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(USER_STORAGE_KEY)
  invalidateApiCache()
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
  const {
    skipCache = false,
    cacheTtlMs = DEFAULT_GET_CACHE_TTL_MS,
    ...fetchOptions
  } = options

  const method = (fetchOptions.method || 'GET').toUpperCase()
  const token = getStoredToken()
  const authScope = token ? token.slice(-16) : 'anon'
  const cacheKey = `${authScope}::${endpoint}`

  if (method === 'GET' && !skipCache && cacheTtlMs > 0) {
    const cached = getCacheStore.get(cacheKey)
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data
    }
    const existingFlight = inFlightGetRequests.get(cacheKey)
    if (existingFlight) {
      return existingFlight
    }
  }

  const headers = {
    Accept: 'application/json',
    ...fetchOptions.headers,
  }

  if (
    fetchOptions.body !== undefined &&
    !(fetchOptions.body instanceof FormData)
  ) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const executeFetch = async () => {
    let response
    try {
      response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...fetchOptions,
        method,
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

    if (method === 'GET' && cacheTtlMs > 0) {
      getCacheStore.set(cacheKey, {
        data,
        expiresAt: Date.now() + cacheTtlMs,
      })
    } else if (method !== 'GET') {
      // Automatically invalidate cached GET queries after any mutation
      invalidateApiCache()
    }

    return data
  }

  if (method === 'GET' && !skipCache) {
    const promise = executeFetch().finally(() => {
      inFlightGetRequests.delete(cacheKey)
    })
    inFlightGetRequests.set(cacheKey, promise)
    return promise
  }

  return executeFetch()
}

export function normalizePaginatedResponse(data, fallbackPage = 1, fallbackSize = 12) {
  if (Array.isArray(data)) {
    return {
      items: data,
      total: data.length,
      page: fallbackPage,
      page_size: fallbackSize,
      total_pages: Math.max(1, Math.ceil(data.length / fallbackSize)),
    }
  }
  const items = Array.isArray(data?.items) ? data.items : []
  const total = typeof data?.total === 'number' ? data.total : items.length
  const page = typeof data?.page === 'number' ? data.page : fallbackPage
  const pageSize =
    typeof data?.page_size === 'number' ? data.page_size : fallbackSize
  const totalPages =
    typeof data?.total_pages === 'number'
      ? Math.max(1, data.total_pages)
      : Math.max(1, Math.ceil(total / Math.max(pageSize, 1)))
  return {
    items,
    total,
    page,
    page_size: pageSize,
    total_pages: totalPages,
  }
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
    cacheTtlMs: 30_000,
  })
}

// --- Skills Endpoints ---

export async function getSkills(
  search = '',
  category = '',
  workFormat = '',
  page = 1,
  pageSize = 12,
  options = {}
) {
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
  params.set('page', String(page))
  params.set('page_size', String(pageSize))

  const queryString = params.toString()
  const raw = await apiRequest(`/skills${queryString ? `?${queryString}` : ''}`, {
    method: 'GET',
    skipCache: Boolean(options.skipCache),
  })
  return normalizePaginatedResponse(raw, page, pageSize)
}

export function getSkillById(skillId) {
  return apiRequest(`/skills/${skillId}`, {
    method: 'GET',
  })
}

export function getMySkills(options = {}) {
  return apiRequest('/skills/me', {
    method: 'GET',
    skipCache: Boolean(options.skipCache),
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

export function getMyApplications(options = {}) {
  return apiRequest('/applications/me', {
    method: 'GET',
    skipCache: Boolean(options.skipCache),
  })
}

export function getIncomingApplications(options = {}) {
  return apiRequest('/applications/incoming', {
    method: 'GET',
    skipCache: Boolean(options.skipCache),
  })
}

export function updateApplicationStatus(appId, status) {
  return apiRequest(`/applications/${appId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

// --- Notifications Endpoints ---

export function getNotifications(limit = 30, options = {}) {
  return apiRequest(`/notifications?limit=${encodeURIComponent(limit)}`, {
    method: 'GET',
    cacheTtlMs: 15_000,
    skipCache: Boolean(options.skipCache),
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

export async function getEvents(
  search = '',
  category = '',
  format = '',
  page = 1,
  pageSize = 12,
  options = {}
) {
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
  if (options.dateWindow && options.dateWindow !== 'all') {
    params.set('date_window', options.dateWindow)
  }
  if (options.sort) {
    params.set('sort', options.sort)
  }
  params.set('page', String(page))
  params.set('page_size', String(pageSize))

  const queryString = params.toString()
  const raw = await apiRequest(`/events${queryString ? `?${queryString}` : ''}`, {
    method: 'GET',
    skipCache: Boolean(options.skipCache),
  })
  return normalizePaginatedResponse(raw, page, pageSize)
}

export function getEventById(eventId) {
  return apiRequest(`/events/${eventId}`, {
    method: 'GET',
  })
}

export function createEventProposal(payload) {
  return apiRequest('/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getMyEventProposals(options = {}) {
  return apiRequest('/events/proposals/me', {
    method: 'GET',
    skipCache: Boolean(options.skipCache),
  })
}

export function registerForEvent(eventId) {
  return apiRequest(`/events/${eventId}/register`, {
    method: 'POST',
  })
}

export function getMyRegisteredEvents(options = {}) {
  return apiRequest('/events/me', {
    method: 'GET',
    skipCache: Boolean(options.skipCache),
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
    cacheTtlMs: 20_000,
  })
}

export function getAdminAnalytics(days = 14, options = {}) {
  return apiRequest(`/admin/analytics?days=${encodeURIComponent(days)}`, {
    method: 'GET',
    cacheTtlMs: 20_000,
    skipCache: Boolean(options.skipCache),
  })
}

export function getAdminSkills(search = '', status = 'all', options = {}) {
  const params = new URLSearchParams()
  if (search && search.trim()) params.set('search', search.trim())
  if (status) params.set('status', status)
  const qs = params.toString()
  return apiRequest(`/admin/skills${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    cacheTtlMs: 15_000,
    skipCache: Boolean(options.skipCache),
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

export function getAdminEvents(search = '', status = 'all', options = {}) {
  const params = new URLSearchParams()
  if (search && search.trim()) params.set('search', search.trim())
  if (status) params.set('status', status)
  const qs = params.toString()
  return apiRequest(`/admin/events${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    cacheTtlMs: 15_000,
    skipCache: Boolean(options.skipCache),
  })
}

export function getPendingAdminEvents(options = {}) {
  return apiRequest('/admin/events/pending', {
    method: 'GET',
    cacheTtlMs: 10_000,
    skipCache: Boolean(options.skipCache),
  })
}

export function adminReviewEventProposal(eventId, action) {
  return apiRequest(`/admin/events/${eventId}/review`, {
    method: 'PATCH',
    body: JSON.stringify({ action }),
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

export function getAdminUsers(search = '', status = 'all', options = {}) {
  const params = new URLSearchParams()
  if (search && search.trim()) params.set('search', search.trim())
  if (status) params.set('status', status)
  const qs = params.toString()
  return apiRequest(`/admin/users${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    cacheTtlMs: 15_000,
    skipCache: Boolean(options.skipCache),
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

export function getSuperAdminAdmins(options = {}) {
  return apiRequest('/admin/admins', {
    method: 'GET',
    cacheTtlMs: 15_000,
    skipCache: Boolean(options.skipCache),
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
  skipCache = false,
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
    cacheTtlMs: 15_000,
    skipCache,
  })
}

export function adminCleanDemoData() {
  return apiRequest('/admin/clean-demo', {
    method: 'POST',
  })
}
