import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Inbox,
  Layers,
  Lock,
  MapPin,
  Pencil,
  PlusCircle,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Unlock,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'
import {
  allSkillFilterCategories,
  eventCategories,
} from '../data/mockData'
import {
  adminCleanDemoData,
  adminCreateEvent,
  adminDeleteEvent,
  adminDeleteSkill,
  adminDeleteUser,
  adminReviewEventProposal,
  adminToggleEventStatus,
  adminToggleSkillStatus,
  adminToggleUserBlock,
  adminUpdateEvent,
  adminUpdateSkill,
  getAdminAnalytics,
  getAdminAuditLogs,
  getAdminEvents,
  getAdminSkills,
  getAdminUsers,
  getPendingAdminEvents,
  getSuperAdminAdmins,
  superAdminToggleAdminStatus,
} from '../services/api'

const SERIES_CONFIG = [
  { key: 'users', label: 'İstifadəçilər', color: '#16423C' },
  { key: 'skills', label: 'Bacarıq elanları', color: '#44766C' },
  { key: 'events', label: 'Tədbirlər', color: '#2563EB' },
  { key: 'registrations', label: 'Qeydiyyatlar', color: '#D97706' },
]

const ACTION_LABELS = {
  ADMIN_LOGIN: 'Admin girişi',
  SKILL_UPDATE: 'Elan redaktəsi',
  SKILL_STATUS_TOGGLE: 'Elan statusu',
  SKILL_DELETE: 'Elan silindi',
  EVENT_CREATE: 'Yeni tədbir',
  EVENT_APPROVE: 'Tədbir təsdiqləndi',
  EVENT_REJECT: 'Tədbir rədd edildi',
  EVENT_UPDATE: 'Tədbir redaktəsi',
  EVENT_STATUS_TOGGLE: 'Tədbir statusu',
  EVENT_DELETE: 'Tədbir silindi',
  USER_BLOCK: 'İstifadəçi bloklandı',
  USER_UNBLOCK: 'Blokdan çıxarıldı',
  USER_DELETE: 'İstifadəçi silindi',
  ADMIN_SUSPEND: 'Admin dayandırıldı',
  ADMIN_ACTIVATE: 'Admin aktivləşdirildi',
  CLEAN_DEMO_DATA: 'Demo təmizləmə',
}

function formatDateTime(value) {
  if (!value) return '—'
  const dt = new Date(value)
  if (Number.isNaN(dt.getTime())) return String(value)
  return dt.toLocaleString('az-AZ', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const InteractiveTimeSeriesChart = memo(function InteractiveTimeSeriesChart({
  data,
  enabledSeries,
}) {
  const [hoverIdx, setHoverIdx] = useState(null)

  const activeSeries = SERIES_CONFIG.filter((s) => enabledSeries[s.key])
  const width = 760
  const height = 250
  const padLeft = 38
  const padRight = 18
  const padTop = 20
  const padBottom = 36
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const maxVal = useMemo(() => {
    let m = 0
    for (const pt of data) {
      for (const s of activeSeries) {
        const v = Number(pt[s.key] || 0)
        if (v > m) m = v
      }
    }
    return Math.max(m, 4)
  }, [data, activeSeries])

  if (!data || data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-primary/25 bg-surface text-sm text-dark/65">
        Seçilmiş dövr üzrə məlumat yoxdur.
      </div>
    )
  }

  const getX = (index) => {
    if (data.length <= 1) return padLeft + plotW / 2
    return padLeft + (index / (data.length - 1)) * plotW
  }

  const getY = (val) => {
    const ratio = Math.min(Math.max(val / maxVal, 0), 1)
    return padTop + plotH - ratio * plotH
  }

  const yTicks = [0, Math.round(maxVal / 2), maxVal]
  const labelStep = Math.max(1, Math.ceil(data.length / 8))
  const inspectedIndex = hoverIdx !== null ? hoverIdx : data.length - 1
  const inspectedPoint = data[inspectedIndex]

  return (
    <div className="space-y-3">
      {/* Inspected Day Summary Pill */}
      {inspectedPoint && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/15 bg-surface px-4 py-2.5 text-xs">
          <span className="font-semibold text-dark">
            Tarix: {inspectedPoint.label} ({inspectedPoint.date})
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {activeSeries.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1.5 font-medium text-dark/85">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span>
                  {s.label}: <strong>{inspectedPoint[s.key] || 0}</strong>
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-64 w-full min-w-[540px] select-none"
          role="img"
          aria-label="Zaman seriyası analitika qrafiki"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal grid lines */}
          {yTicks.map((tick, idx) => {
            const y = getY(tick)
            return (
              <g key={`tick-${idx}-${tick}`}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#44766C"
                  strokeOpacity="0.16"
                  strokeDasharray="4 4"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#16423C"
                  opacity="0.7"
                >
                  {tick}
                </text>
              </g>
            )
          })}

          {/* Hovered vertical guide */}
          {hoverIdx !== null && data[hoverIdx] && (
            <line
              x1={getX(hoverIdx)}
              y1={padTop}
              x2={getX(hoverIdx)}
              y2={padTop + plotH}
              stroke="#16423C"
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
          )}

          {/* Lines & Dots per active series */}
          {activeSeries.map((s) => {
            const pointsStr = data
              .map((pt, idx) => `${getX(idx)},${getY(Number(pt[s.key] || 0))}`)
              .join(' ')

            return (
              <g key={s.key}>
                <polyline
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={pointsStr}
                />
                {data.map((pt, idx) => {
                  const cx = getX(idx)
                  const cy = getY(Number(pt[s.key] || 0))
                  const isHovered = hoverIdx === idx
                  return (
                    <circle
                      key={`${s.key}-${pt.date}`}
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 5 : 3}
                      fill="#FFFFFF"
                      stroke={s.color}
                      strokeWidth={isHovered ? 2.5 : 2}
                    />
                  )
                })}
              </g>
            )
          })}

          {/* X-axis labels */}
          {data.map((pt, idx) => {
            if (idx % labelStep !== 0 && idx !== data.length - 1) return null
            return (
              <text
                key={`lbl-${pt.date}`}
                x={getX(idx)}
                y={height - 10}
                textAnchor="middle"
                fontSize="10.5"
                fill="#16423C"
                opacity="0.75"
              >
                {pt.label}
              </text>
            )
          })}

          {/* Invisible hover columns for smooth point inspection */}
          {data.map((pt, idx) => {
            const colWidth = plotW / Math.max(data.length, 1)
            const xStart = Math.max(padLeft, getX(idx) - colWidth / 2)
            return (
              <rect
                key={`hit-${pt.date}`}
                x={xStart}
                y={padTop}
                width={colWidth}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(idx)}
              />
            )
          })}
        </svg>
      </div>
    </div>
  )
})

const emptyEventForm = {
  title: '',
  category: eventCategories[0]?.name || 'Hakaton',
  description: '',
  required_skills: '',
  date: '',
  start_time: '10:00',
  end_time: '16:00',
  format: 'Əyani',
  location: 'Qarabağ Universiteti, Xankəndi',
  registration_deadline: '',
  organizer: 'Qarabağ Universiteti',
  max_participants: '',
  status: 'approved',
}

function AdminDashboard() {
  const { user, token, isAuthenticated, loadingAuth } = useAuth()
  const isSuperAdmin = Boolean(user?.is_admin && user?.role === 'superadmin')

  const [activeTab, setActiveTab] = useState('analytics') // 'analytics' | 'proposals' | 'content' | 'users' | 'audit'
  const [contentType, setContentType] = useState('skills') // 'skills' | 'events'

  const [banner, setBanner] = useState(null) // { type: 'success' | 'error', text: string }
  const [busyActionId, setBusyActionId] = useState(null)

  // Pending event proposals state
  const [pendingEvents, setPendingEvents] = useState([])
  const [loadingProposals, setLoadingProposals] = useState(false)

  // Analytics state
  const [daysRange, setDaysRange] = useState(14)
  const [analytics, setAnalytics] = useState(null)
  const [loadingAnalytics, setLoadingAnalytics] = useState(false)
  const [enabledSeries, setEnabledSeries] = useState({
    users: true,
    skills: true,
    events: true,
    registrations: true,
  })

  // Content state
  const [contentSearch, setContentSearch] = useState('')
  const [contentStatus, setContentStatus] = useState('all')
  const [skills, setSkills] = useState([])
  const [events, setEvents] = useState([])
  const [loadingContent, setLoadingContent] = useState(false)

  // Users & Admins state
  const [userSearch, setUserSearch] = useState('')
  const [userStatus, setUserStatus] = useState('all')
  const [usersList, setUsersList] = useState([])
  const [adminsList, setAdminsList] = useState([])
  const [loadingUsers, setLoadingUsers] = useState(false)

  // Audit logs state
  const [auditSearch, setAuditSearch] = useState('')
  const [auditAction, setAuditAction] = useState('all')
  const [auditAdminFilter, setAuditAdminFilter] = useState('all')
  const [auditLogs, setAuditLogs] = useState([])
  const [loadingAudit, setLoadingAudit] = useState(false)

  // Modals state
  const [editingSkill, setEditingSkill] = useState(null)
  const [editingEvent, setEditingEvent] = useState(null) // object or 'new'
  const [eventForm, setEventForm] = useState(emptyEventForm)
  const [skillForm, setSkillForm] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState(null)

  const showNotice = useCallback((type, text) => {
    setBanner({ type, text })
  }, [])

  const loadAnalytics = useCallback(async (days = daysRange) => {
    setLoadingAnalytics(true)
    try {
      const res = await getAdminAnalytics(days)
      setAnalytics(res)
    } catch (err) {
      showNotice('error', err.message || 'Analitika məlumatlarını yükləmək mümkün olmadı.')
    } finally {
      setLoadingAnalytics(false)
    }
  }, [daysRange, showNotice])

  const loadPendingProposals = useCallback(async () => {
    setLoadingProposals(true)
    try {
      const list = await getPendingAdminEvents()
      setPendingEvents(Array.isArray(list) ? list : [])
    } catch (err) {
      showNotice('error', err.message || 'Tədbir təkliflərini yükləmək mümkün olmadı.')
    } finally {
      setLoadingProposals(false)
    }
  }, [showNotice])

  const loadContent = useCallback(async () => {
    setLoadingContent(true)
    try {
      const [skillsData, eventsData] = await Promise.all([
        getAdminSkills(contentSearch, contentStatus),
        getAdminEvents(contentSearch, contentStatus),
      ])
      setSkills(Array.isArray(skillsData) ? skillsData : [])
      setEvents(Array.isArray(eventsData) ? eventsData : [])
    } catch (err) {
      showNotice('error', err.message || 'Kontent siyahısını yükləmək mümkün olmadı.')
    } finally {
      setLoadingContent(false)
    }
  }, [contentSearch, contentStatus, showNotice])

  const loadUsersAndAdmins = useCallback(async () => {
    setLoadingUsers(true)
    try {
      const promises = [getAdminUsers(userSearch, userStatus)]
      if (isSuperAdmin) {
        promises.push(getSuperAdminAdmins())
      }
      const [uData, aData] = await Promise.all(promises)
      setUsersList(Array.isArray(uData) ? uData : [])
      if (isSuperAdmin && Array.isArray(aData)) {
        setAdminsList(aData)
      }
    } catch (err) {
      showNotice('error', err.message || 'İstifadəçi siyahısını yükləmək mümkün olmadı.')
    } finally {
      setLoadingUsers(false)
    }
  }, [userSearch, userStatus, isSuperAdmin, showNotice])

  const loadAuditLogs = useCallback(async () => {
    setLoadingAudit(true)
    try {
      const logs = await getAdminAuditLogs({
        action: auditAction,
        adminUsername: isSuperAdmin ? auditAdminFilter : '',
        search: auditSearch,
      })
      setAuditLogs(Array.isArray(logs) ? logs : [])
    } catch (err) {
      showNotice('error', err.message || 'Audit jurnalını yükləmək mümkün olmadı.')
    } finally {
      setLoadingAudit(false)
    }
  }, [auditAction, auditAdminFilter, auditSearch, isSuperAdmin, showNotice])

  useEffect(() => {
    if (loadingAuth || !isAuthenticated || !token || !user?.is_admin) return
    let active = true
    Promise.all([getAdminAnalytics(daysRange), getPendingAdminEvents()])
      .then(([res, pendingRes]) => {
        if (!active) return
        setAnalytics(res)
        setPendingEvents(Array.isArray(pendingRes) ? pendingRes : [])
      })
      .catch((err) => {
        if (active) {
          showNotice(
            'error',
            err.message || 'Analitika məlumatlarını yükləmək mümkün olmadı.'
          )
        }
      })
    return () => {
      active = false
    }
  }, [loadingAuth, isAuthenticated, token, user?.is_admin, daysRange, showNotice])

  useEffect(() => {
    if (loadingAuth || !isAuthenticated || !token || !user?.is_admin) return
    let active = true

    if (activeTab === 'proposals') {
      getPendingAdminEvents()
        .then((list) => {
          if (active) setPendingEvents(Array.isArray(list) ? list : [])
        })
        .catch((err) => {
          if (active) {
            showNotice(
              'error',
              err.message || 'Tədbir təkliflərini yükləmək mümkün olmadı.'
            )
          }
        })
    } else if (activeTab === 'content') {
      Promise.all([
        getAdminSkills(contentSearch, contentStatus),
        getAdminEvents(contentSearch, contentStatus),
      ])
        .then(([skillsData, eventsData]) => {
          if (!active) return
          setSkills(Array.isArray(skillsData) ? skillsData : [])
          setEvents(Array.isArray(eventsData) ? eventsData : [])
        })
        .catch((err) => {
          if (active) {
            showNotice(
              'error',
              err.message || 'Kontent siyahısını yükləmək mümkün olmadı.'
            )
          }
        })
    } else if (activeTab === 'users') {
      const promises = [getAdminUsers(userSearch, userStatus)]
      if (isSuperAdmin) promises.push(getSuperAdminAdmins())
      Promise.all(promises)
        .then(([uData, aData]) => {
          if (!active) return
          setUsersList(Array.isArray(uData) ? uData : [])
          if (isSuperAdmin && Array.isArray(aData)) setAdminsList(aData)
        })
        .catch((err) => {
          if (active) {
            showNotice(
              'error',
              err.message || 'İstifadəçi siyahısını yükləmək mümkün olmadı.'
            )
          }
        })
    } else if (activeTab === 'audit') {
      getAdminAuditLogs({
        action: auditAction,
        adminUsername: isSuperAdmin ? auditAdminFilter : '',
        search: auditSearch,
      })
        .then((logs) => {
          if (active) setAuditLogs(Array.isArray(logs) ? logs : [])
        })
        .catch((err) => {
          if (active) {
            showNotice(
              'error',
              err.message || 'Audit jurnalını yükləmək mümkün olmadı.'
            )
          }
        })
      if (isSuperAdmin && adminsList.length === 0) {
        getSuperAdminAdmins()
          .then((list) => {
            if (active && Array.isArray(list)) setAdminsList(list)
          })
          .catch(() => {})
      }
    }

    return () => {
      active = false
    }
  }, [
    loadingAuth,
    isAuthenticated,
    token,
    user?.is_admin,
    activeTab,
    isSuperAdmin,
    adminsList.length,
    contentSearch,
    contentStatus,
    userSearch,
    userStatus,
    auditAction,
    auditAdminFilter,
    auditSearch,
    showNotice,
  ])

  const handleRefreshCurrent = () => {
    setBanner(null)
    loadAnalytics(daysRange)
    loadPendingProposals()
    if (activeTab === 'content') loadContent()
    if (activeTab === 'users') loadUsersAndAdmins()
    if (activeTab === 'audit') loadAuditLogs()
  }

  // --- Event Proposal Review Handler ---

  const handleReviewProposal = async (proposal, action) => {
    setBusyActionId(`proposal-${proposal.id}-${action}`)
    try {
      const updated = await adminReviewEventProposal(proposal.id, action)
      setPendingEvents((prev) => prev.filter((item) => item.id !== proposal.id))
      setEvents((prev) =>
        prev.some((item) => item.id === updated.id)
          ? prev.map((item) => (item.id === updated.id ? updated : item))
          : prev
      )
      showNotice(
        'success',
        action === 'approve'
          ? `"${proposal.title}" təklifi təsdiqləndi və Tədbirlər bölməsində yayımlandı.`
          : `"${proposal.title}" təklifi rədd edildi və tələbəyə bildiriş göndərildi.`
      )
      loadAnalytics(daysRange)
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyActionId(null)
    }
  }

  // --- Content Handlers ---

  const handleToggleSkill = async (skill) => {
    setBusyActionId(`skill-toggle-${skill.id}`)
    try {
      const updated = await adminToggleSkillStatus(skill.id)
      setSkills((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
      showNotice(
        'success',
        `Elan statusu yeniləndi: "${updated.title}" (${updated.status === 'active' ? 'Aktiv' : 'Bağlı'})`
      )
      loadAnalytics(daysRange)
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyActionId(null)
    }
  }

  const openSkillEdit = (skill) => {
    setEditingSkill(skill)
    setSkillForm({
      title: skill.title || '',
      category: skill.category || allSkillFilterCategories[0]?.name || 'Dizayn',
      description: skill.description || '',
      required_skills: Array.isArray(skill.required_skills)
        ? skill.required_skills.join(', ')
        : '',
      work_format: skill.work_format || 'Hibrid',
      location: skill.location || '',
      commitment: skill.commitment || '',
      price: skill.price || 'Razılaşma yolu ilə',
      contact_info: skill.contact_info || '',
      status: skill.status === 'closed' ? 'closed' : 'active',
    })
  }

  const handleSkillEditSubmit = async (e) => {
    e.preventDefault()
    if (!editingSkill || !skillForm) return
    setBusyActionId(`skill-save-${editingSkill.id}`)
    try {
      const updated = await adminUpdateSkill(editingSkill.id, {
        ...skillForm,
        required_skills: skillForm.required_skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      })
      setSkills((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
      setEditingSkill(null)
      setSkillForm(null)
      showNotice('success', `"${updated.title}" elanı uğurla yeniləndi.`)
      loadAnalytics(daysRange)
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyActionId(null)
    }
  }

  const handleToggleEvent = async (ev) => {
    setBusyActionId(`event-toggle-${ev.id}`)
    try {
      const updated = await adminToggleEventStatus(ev.id)
      setEvents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      showNotice(
        'success',
        `Tədbir statusu yeniləndi: "${updated.title}" (${updated.status === 'closed' ? 'Bağlı' : 'Aktiv'})`
      )
      loadAnalytics(daysRange)
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyActionId(null)
    }
  }

  const openNewEventModal = () => {
    setEditingEvent('new')
    setEventForm(emptyEventForm)
  }

  const openEventEdit = (ev) => {
    setEditingEvent(ev)
    const normalizedStatus =
      ev.status === 'active' || ev.status === 'upcoming'
        ? 'approved'
        : ev.status || 'approved'
    setEventForm({
      title: ev.title || '',
      category: ev.category || eventCategories[0]?.name || 'Hakaton',
      description: ev.description || '',
      required_skills: Array.isArray(ev.required_skills)
        ? ev.required_skills.join(', ')
        : '',
      date: ev.date || '',
      start_time: ev.start_time || '',
      end_time: ev.end_time || '',
      format: ev.format || 'Əyani',
      location: ev.location || '',
      registration_deadline: ev.registration_deadline || '',
      organizer: ev.organizer || '',
      max_participants: ev.max_participants ? String(ev.max_participants) : '',
      status: normalizedStatus,
    })
  }

  const handleEventSubmit = async (e) => {
    e.preventDefault()
    if (!editingEvent) return
    const isNew = editingEvent === 'new'
    setBusyActionId(isNew ? 'event-create' : `event-save-${editingEvent.id}`)
    try {
      const payload = {
        title: eventForm.title.trim(),
        category: eventForm.category,
        description: eventForm.description.trim(),
        required_skills: eventForm.required_skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        date: eventForm.date.trim(),
        start_time: eventForm.start_time.trim() || null,
        end_time: eventForm.end_time.trim() || null,
        format: eventForm.format || 'Əyani',
        location: eventForm.location.trim(),
        registration_deadline: eventForm.registration_deadline.trim() || null,
        organizer: eventForm.organizer.trim(),
        max_participants: eventForm.max_participants
          ? Number(eventForm.max_participants)
          : null,
        status: eventForm.status,
      }

      if (isNew) {
        const created = await adminCreateEvent(payload)
        setEvents((prev) => [created, ...prev])
        showNotice('success', `"${created.title}" tədbiri yaradıldı.`)
      } else {
        const updated = await adminUpdateEvent(editingEvent.id, payload)
        setEvents((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        )
        showNotice('success', `"${updated.title}" tədbiri yeniləndi.`)
      }
      setEditingEvent(null)
      loadAnalytics(daysRange)
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyActionId(null)
    }
  }

  // --- User & Admin Handlers ---

  const handleToggleUserBlock = async (targetUser) => {
    setBusyActionId(`user-block-${targetUser.id}`)
    try {
      const updated = await adminToggleUserBlock(targetUser.id)
      setUsersList((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      )
      showNotice(
        'success',
        `${updated.full_name} hesabı ${updated.is_blocked ? 'bloklandı' : 'blokdan çıxarıldı'}.`
      )
      loadAnalytics(daysRange)
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyActionId(null)
    }
  }

  const handleToggleAdminStatus = async (targetAdmin) => {
    setBusyActionId(`admin-toggle-${targetAdmin.id}`)
    try {
      const updated = await superAdminToggleAdminStatus(targetAdmin.id)
      setAdminsList((prev) =>
        prev.map((a) => (a.id === updated.id ? updated : a))
      )
      showNotice(
        'success',
        `Admin "${updated.username}" ${updated.is_blocked ? 'dayandırıldı' : 'aktivləşdirildi'}.`
      )
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyActionId(null)
    }
  }

  const executeConfirmedAction = async () => {
    if (!confirmDialog) return
    setBusyActionId('confirm-modal')
    try {
      if (confirmDialog.type === 'delete-skill') {
        await adminDeleteSkill(confirmDialog.id)
        setSkills((prev) => prev.filter((s) => s.id !== confirmDialog.id))
        showNotice('success', `"${confirmDialog.label}" elanı silindi.`)
      } else if (confirmDialog.type === 'delete-event') {
        await adminDeleteEvent(confirmDialog.id)
        setEvents((prev) => prev.filter((ev) => ev.id !== confirmDialog.id))
        showNotice('success', `"${confirmDialog.label}" tədbiri silindi.`)
      } else if (confirmDialog.type === 'delete-user') {
        await adminDeleteUser(confirmDialog.id)
        setUsersList((prev) => prev.filter((u) => u.id !== confirmDialog.id))
        showNotice('success', `"${confirmDialog.label}" istifadəçisi silindi.`)
      } else if (confirmDialog.type === 'clean-demo') {
        const res = await adminCleanDemoData()
        const d = res?.deleted || {}
        showNotice(
          'success',
          `Demo qeydlər təmizləndi: ${d.users || 0} istifadəçi, ${d.skills || 0} elan, ${d.events || 0} tədbir, ${d.event_registrations || 0} qeydiyyat silindi.`
        )
        if (activeTab === 'content') loadContent()
        if (activeTab === 'users') loadUsersAndAdmins()
        if (activeTab === 'audit') loadAuditLogs()
      }
      setConfirmDialog(null)
      loadAnalytics(daysRange)
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyActionId(null)
    }
  }

  // --- Guard Unauthorized Visitors ---
  if (loadingAuth) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-dark/70">
        İcazələr yoxlanılır...
      </section>
    )
  }

  if (!isAuthenticated || !user?.is_admin) {
    return <Navigate to="/" replace />
  }

  const kpis = analytics?.kpis || {
    total_users: 0,
    active_users: 0,
    blocked_users: 0,
    active_skills: 0,
    closed_skills: 0,
    total_skills: 0,
    active_events: 0,
    closed_events: 0,
    total_events: 0,
    total_registrations: 0,
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Admin Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-primary/25 bg-dark p-6 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-light px-3 py-1 text-xs font-bold text-dark">
              <Shield className="h-3.5 w-3.5" />
              <span>{isSuperAdmin ? 'Super Admin' : 'Admin'}</span>
            </span>
            <span className="text-xs text-white/75">
              Hesab: <strong className="text-white">{user.username || user.full_name}</strong>
            </span>
          </div>
          <h1 className="mt-2 font-heading text-2xl font-bold text-white sm:text-3xl">
            FİFSSPACE İdarəetmə Paneli
          </h1>
          <p className="mt-1 text-xs text-white/75 sm:text-sm">
            Canlı verilənlər bazası üzərindən analitika, kontent, istifadəçi və audit idarəetməsi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefreshCurrent}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Yenilə</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setConfirmDialog({
                type: 'clean-demo',
                title: 'Demo (seed) məlumatları təmizlənsin?',
                description:
                  'Bu əməliyyat yalnız seed.py faylına aid olan köhnə nümunə istifadəçiləri, elanları və tədbirləri silir. Real istifadəçi və elanlara toxunulmur.',
              })
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-light px-4 py-2.5 text-xs font-semibold text-dark transition-colors hover:bg-white"
          >
            <Trash2 className="h-4 w-4" />
            <span>Demo məlumatları təmizlə</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          role="status"
          className={`mt-5 flex items-center justify-between gap-3 rounded-xl border p-4 text-sm ${
            banner.type === 'error'
              ? 'border-red-300 bg-red-50 text-red-900'
              : 'border-primary/35 bg-light/45 text-dark'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {banner.type === 'error' ? (
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="cursor-pointer rounded-lg p-1 opacity-70 hover:opacity-100"
            aria-label="Bağla"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-primary/15 pb-3">
        {[
          { id: 'analytics', label: 'Analitika və Qrafiklər', icon: BarChart3 },
          {
            id: 'proposals',
            label: 'Tədbir Təklifləri',
            icon: Inbox,
            badgeCount: pendingEvents.length,
          },
          { id: 'content', label: 'Kontent İdarəetməsi', icon: Layers },
          { id: 'users', label: 'İstifadəçi İdarəetməsi', icon: Users },
          { id: 'audit', label: 'Audit Jurnalı', icon: ClipboardList },
        ].map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          const hasBadge = typeof tab.badgeCount === 'number'
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                active
                  ? 'bg-primary text-white shadow-2xs'
                  : 'border border-primary/20 bg-surface text-dark hover:bg-light/50'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {hasBadge && (
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                    active
                      ? 'bg-white/20 text-white'
                      : tab.badgeCount > 0
                        ? 'bg-amber-500 text-white'
                        : 'bg-white text-dark/70'
                  }`}
                >
                  {tab.badgeCount}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* ====================================================================
          MODULE A: ANALYTICS & CHARTS
         ==================================================================== */}
      {activeTab === 'analytics' && (
        <div className="mt-6 space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-dark/70">Qeydiyyatlı tələbələr</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light/70 text-dark">
                  <Users className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-heading text-3xl font-bold text-dark">
                {loadingAnalytics && !analytics ? '...' : kpis.total_users}
              </p>
              <p className="mt-1 text-xs text-dark/65">
                {kpis.active_users} aktiv · {kpis.blocked_users} bloklanmış
              </p>
            </div>

            <div className="rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-dark/70">Aktiv bacarıq elanları</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light/70 text-primary">
                  <Layers className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-heading text-3xl font-bold text-dark">
                {loadingAnalytics && !analytics ? '...' : kpis.active_skills}
              </p>
              <p className="mt-1 text-xs text-dark/65">
                Cəmi {kpis.total_skills} elan ({kpis.closed_skills} bağlı)
              </p>
            </div>

            <div className="rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-dark/70">Aktiv tədbirlər</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light/70 text-primary">
                  <Calendar className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-heading text-3xl font-bold text-dark">
                {loadingAnalytics && !analytics ? '...' : kpis.active_events}
              </p>
              <p className="mt-1 text-xs text-dark/65">
                Cəmi {kpis.total_events} tədbir ({kpis.closed_events} bağlı)
              </p>
            </div>

            <div className="rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-dark/70">Tədbir qeydiyyatları</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light/70 text-primary">
                  <Activity className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-heading text-3xl font-bold text-dark">
                {loadingAnalytics && !analytics ? '...' : kpis.total_registrations}
              </p>
              <p className="mt-1 text-xs text-dark/65">Canlı tədbir müraciətləri</p>
            </div>
          </div>

          {/* Interactive Time-Series Chart Card */}
          <div className="rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-heading text-lg font-bold text-dark">
                  Platforma Aktivliyi (Zaman Seriyası)
                </h2>
                <p className="text-xs text-dark/65">
                  Canlı verilənlər bazası qeydlərinin günlər üzrə dinamikası (nöqtələrin üzərinə gələrək detallara baxın).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[7, 14, 30, 90].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDaysRange(d)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      daysRange === d
                        ? 'bg-dark text-light'
                        : 'border border-primary/20 bg-surface text-dark hover:bg-light/50'
                    }`}
                  >
                    Son {d} gün
                  </button>
                ))}
              </div>
            </div>

            {/* Series Toggles */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {SERIES_CONFIG.map((s) => {
                const active = enabledSeries[s.key]
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() =>
                      setEnabledSeries((prev) => {
                        const next = { ...prev, [s.key]: !prev[s.key] }
                        if (!Object.values(next).some(Boolean)) return prev
                        return next
                      })
                    }
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'border-primary/40 bg-white text-dark shadow-2xs'
                        : 'border-dark/15 bg-surface text-dark/45'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: active ? s.color : '#9CA3AF' }}
                    />
                    <span>{s.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-5">
              <InteractiveTimeSeriesChart
                data={analytics?.timeseries || []}
                enabledSeries={enabledSeries}
              />
            </div>
          </div>

          {/* Category Breakdown Cards */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs">
              <h3 className="font-heading text-base font-bold text-dark">
                Bacarıq elanları kateqoriyalar üzrə
              </h3>
              {analytics?.skill_categories?.length ? (
                <div className="mt-4 space-y-3">
                  {analytics.skill_categories.map((item) => {
                    const pct = Math.round(
                      (item.count / Math.max(kpis.total_skills, 1)) * 100
                    )
                    return (
                      <div key={item.category}>
                        <div className="flex justify-between text-xs font-medium text-dark">
                          <span>{item.category}</span>
                          <span>
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${Math.max(pct, 4)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-4 text-xs text-dark/60">Hələ bacarıq elanı yoxdur.</p>
              )}
            </div>

            <div className="rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs">
              <h3 className="font-heading text-base font-bold text-dark">
                Tədbirlər kateqoriyalar üzrə
              </h3>
              {analytics?.event_categories?.length ? (
                <div className="mt-4 space-y-3">
                  {analytics.event_categories.map((item) => {
                    const pct = Math.round(
                      (item.count / Math.max(kpis.total_events, 1)) * 100
                    )
                    return (
                      <div key={item.category}>
                        <div className="flex justify-between text-xs font-medium text-dark">
                          <span>{item.category}</span>
                          <span>
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface">
                          <div
                            className="h-full rounded-full bg-dark"
                            style={{ width: `${Math.max(pct, 4)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-4 text-xs text-dark/60">Hələ tədbir əlavə edilməyib.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODULE P: EVENT PROPOSALS (ADMIN APPROVAL WORKFLOW)
         ==================================================================== */}
      {activeTab === 'proposals' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-primary/20 bg-surface p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-heading text-lg font-bold text-dark">
                Gözləyən Tədbir Təklifləri ({pendingEvents.length})
              </h2>
              <p className="text-xs text-dark/70">
                Tələbələr tərəfindən göndərilən tədbir müraciətləri yalnız təsdiqləndikdən sonra ictimai Tədbirlər bölməsində yayımlanır.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewEventModal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-dark sm:text-sm"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Birbaşa yeni tədbir yayımla</span>
            </button>
          </div>

          {loadingProposals ? (
            <div className="rounded-2xl border border-primary/15 bg-white p-10 text-center text-sm text-dark/65">
              Tədbir təklifləri yüklənir...
            </div>
          ) : pendingEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/25 bg-surface px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light/70 text-primary">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-heading text-lg font-bold text-dark">
                Gözləmədə olan tədbir təklifi yoxdur
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-dark/70">
                Tələbələr yeni tədbir təklifi göndərdikdə burada görünəcək və təsdiqləyə və ya rədd edə biləcəksiniz.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {pendingEvents.map((ev) => {
                const timeRange =
                  ev.start_time && ev.end_time
                    ? `${ev.start_time} – ${ev.end_time}`
                    : ev.start_time || ''
                return (
                  <article
                    key={ev.id}
                    className="flex flex-col justify-between rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg border border-primary/30 bg-light/55 px-2.5 py-0.5 text-xs font-semibold text-dark">
                            {ev.category}
                          </span>
                          {ev.format && (
                            <span className="rounded-md bg-surface px-2.5 py-0.5 text-xs font-medium text-primary ring-1 ring-primary/20">
                              {ev.format}
                            </span>
                          )}
                        </div>
                        <span className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                          Gözləmədə (#{ev.id})
                        </span>
                      </div>

                      {ev.image_url && (
                        <div className="mt-3 overflow-hidden rounded-xl border border-primary/15 bg-surface">
                          <img
                            src={ev.image_url}
                            alt={ev.title}
                            loading="lazy"
                            decoding="async"
                            className="h-40 w-full object-cover"
                          />
                        </div>
                      )}

                      <h3 className="mt-3 font-heading text-lg font-bold text-dark">
                        {ev.title}
                      </h3>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-dark/80">
                        {ev.description}
                      </p>

                      <div className="mt-3.5 space-y-1.5 rounded-xl bg-surface p-3.5 text-xs text-dark/80">
                        <p className="flex items-center gap-1.5 font-semibold text-primary">
                          <Calendar className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            Tarix: {ev.date}
                            {timeRange ? ` · ${timeRange}` : ''}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span>Məkan: {ev.location}</span>
                        </p>
                        <p>
                          <strong>Təşkilatçı:</strong> {ev.organizer}
                        </p>
                        {ev.submitter && (
                          <p className="border-t border-primary/10 pt-1.5 text-dark/75">
                            <strong>Təklif edən tələbə:</strong>{' '}
                            {ev.submitter.full_name} ({ev.submitter.email})
                            {ev.submitter.faculty ? ` · ${ev.submitter.faculty}` : ''}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 pt-4">
                      <span className="text-xs text-dark/55">
                        Göndərilib: {formatDateTime(ev.created_at)}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={
                            busyActionId === `proposal-${ev.id}-approve` ||
                            busyActionId === `proposal-${ev.id}-reject`
                          }
                          onClick={() => handleReviewProposal(ev, 'approve')}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-dark disabled:opacity-50"
                        >
                          <Check className="h-4 w-4" />
                          <span>Təsdiqlə</span>
                        </button>
                        <button
                          type="button"
                          disabled={
                            busyActionId === `proposal-${ev.id}-approve` ||
                            busyActionId === `proposal-${ev.id}-reject`
                          }
                          onClick={() => handleReviewProposal(ev, 'reject')}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                        >
                          <X className="h-4 w-4" />
                          <span>Rədd et</span>
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          MODULE B: CONTENT MANAGEMENT (SKILLS & EVENTS)
         ==================================================================== */}
      {activeTab === 'content' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-primary/20 bg-surface p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setContentType('skills')}
                className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm ${
                  contentType === 'skills'
                    ? 'bg-dark text-light'
                    : 'bg-white text-dark ring-1 ring-primary/20 hover:bg-light/40'
                }`}
              >
                Bacarıq Elanları ({skills.length})
              </button>
              <button
                type="button"
                onClick={() => setContentType('events')}
                className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm ${
                  contentType === 'events'
                    ? 'bg-dark text-light'
                    : 'bg-white text-dark ring-1 ring-primary/20 hover:bg-light/40'
                }`}
              >
                Tədbirlər ({events.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-primary" />
                <input
                  type="text"
                  value={contentSearch}
                  onChange={(e) => setContentSearch(e.target.value)}
                  placeholder="Başlıq və ya kateqoriya axtar..."
                  className="w-full rounded-xl border border-primary/30 bg-white py-2 pr-3 pl-9 text-xs text-dark focus:border-primary focus:outline-none sm:text-sm"
                />
              </div>

              <select
                value={contentStatus}
                onChange={(e) => setContentStatus(e.target.value)}
                className="rounded-xl border border-primary/30 bg-white px-3 py-2 text-xs font-medium text-dark focus:border-primary focus:outline-none sm:text-sm"
              >
                <option value="all">Bütün statuslar</option>
                <option value="active">Yalnız aktiv / təsdiqlənmiş</option>
                {contentType === 'events' && (
                  <>
                    <option value="pending">Yalnız gözləmədə</option>
                    <option value="rejected">Yalnız rədd edilmiş</option>
                  </>
                )}
                <option value="closed">Yalnız bağlı</option>
              </select>

              {contentType === 'events' && (
                <button
                  type="button"
                  onClick={openNewEventModal}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-dark sm:text-sm"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Yeni tədbir</span>
                </button>
              )}
            </div>
          </div>

          {loadingContent ? (
            <div className="rounded-2xl border border-primary/15 bg-white p-10 text-center text-sm text-dark/65">
              Məlumatlar yüklənir...
            </div>
          ) : contentType === 'skills' ? (
            skills.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-primary/25 bg-surface p-10 text-center text-sm text-dark/70">
                Uyğun bacarıq elanı tapılmadı.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-primary/20 bg-white shadow-2xs">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-primary/15 bg-surface text-xs font-semibold text-dark/75 uppercase">
                    <tr>
                      <th className="px-4 py-3">ID / Başlıq</th>
                      <th className="px-4 py-3">Kateqoriya</th>
                      <th className="px-4 py-3">Müəllif</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Tarix</th>
                      <th className="px-4 py-3 text-right">Əməliyyatlar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary/10">
                    {skills.map((skill) => {
                      const isActive = skill.status === 'active'
                      return (
                        <tr key={skill.id} className="hover:bg-surface/60">
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-dark">
                              <span className="mr-1.5 text-xs text-dark/45">#{skill.id}</span>
                              {skill.title}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-xs text-dark/60">
                              {skill.contact_info}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-medium text-dark">
                            {skill.category}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-dark/80">
                            <p className="font-semibold text-dark">
                              {skill.author?.full_name || '—'}
                            </p>
                            <p className="text-dark/60">{skill.author?.email}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${
                                isActive
                                  ? 'bg-light/70 text-dark'
                                  : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {isActive ? 'active' : 'closed'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-dark/65">
                            {formatDateTime(skill.created_at)}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={busyActionId === `skill-toggle-${skill.id}`}
                                onClick={() => handleToggleSkill(skill)}
                                title="Statusu dəyiş (active ↔ closed)"
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-primary/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-dark hover:bg-surface disabled:opacity-50"
                              >
                                {isActive ? (
                                  <ToggleRight className="h-4 w-4 text-primary" />
                                ) : (
                                  <ToggleLeft className="h-4 w-4 text-dark/50" />
                                )}
                                <span>{isActive ? 'Bağla' : 'Aktiv et'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openSkillEdit(skill)}
                                title="Redaktə et"
                                className="cursor-pointer rounded-lg border border-primary/25 bg-white p-1.5 text-primary hover:bg-surface"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDialog({
                                    type: 'delete-skill',
                                    id: skill.id,
                                    label: skill.title,
                                    title: 'Elan silinsin?',
                                    description: `"${skill.title}" elanı verilənlər bazasından həmişəlik silinəcək.`,
                                  })
                                }
                                title="Sil"
                                className="cursor-pointer rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : events.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-primary/25 bg-surface p-10 text-center text-sm text-dark/70">
              Uyğun tədbir tapılmadı.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-primary/20 bg-white shadow-2xs">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-primary/15 bg-surface text-xs font-semibold text-dark/75 uppercase">
                  <tr>
                    <th className="px-4 py-3">ID / Tədbir adı</th>
                    <th className="px-4 py-3">Kateqoriya</th>
                    <th className="px-4 py-3">Tarix / Məkan</th>
                    <th className="px-4 py-3">İştirakçılar</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Əməliyyatlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary/10">
                  {events.map((ev) => {
                    const isClosed = ev.status === 'closed'
                    return (
                      <tr key={ev.id} className="hover:bg-surface/60">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-dark">
                            <span className="mr-1.5 text-xs text-dark/45">#{ev.id}</span>
                            {ev.title}
                          </p>
                          <p className="mt-0.5 text-xs text-dark/60">{ev.organizer}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-medium text-dark">
                          {ev.category}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-dark/80">
                          <p className="font-semibold text-primary">{ev.date}</p>
                          <p className="line-clamp-1 text-dark/60">{ev.location}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold text-dark">
                          {ev.registrations_count}
                          {ev.max_participants ? ` / ${ev.max_participants}` : ''}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              ev.status === 'pending'
                                ? 'border border-amber-300 bg-amber-50 text-amber-900'
                                : ev.status === 'rejected'
                                  ? 'border border-red-200 bg-red-50 text-red-700'
                                  : !isClosed
                                    ? 'bg-light/70 text-dark'
                                    : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {ev.status === 'pending'
                              ? 'pending'
                              : ev.status === 'rejected'
                                ? 'rejected'
                                : isClosed
                                  ? 'closed'
                                  : 'approved'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={busyActionId === `event-toggle-${ev.id}`}
                              onClick={() => handleToggleEvent(ev)}
                              title="Statusu dəyiş (active ↔ closed)"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-primary/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-dark hover:bg-surface disabled:opacity-50"
                            >
                              {!isClosed ? (
                                <ToggleRight className="h-4 w-4 text-primary" />
                              ) : (
                                <ToggleLeft className="h-4 w-4 text-dark/50" />
                              )}
                              <span>{!isClosed ? 'Bağla' : 'Aktiv et'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEventEdit(ev)}
                              title="Redaktə et"
                              className="cursor-pointer rounded-lg border border-primary/25 bg-white p-1.5 text-primary hover:bg-surface"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDialog({
                                  type: 'delete-event',
                                  id: ev.id,
                                  label: ev.title,
                                  title: 'Tədbir silinsin?',
                                  description: `"${ev.title}" tədbiri və ona aid qeydiyyatlar bazadan silinəcək.`,
                                })
                              }
                              title="Sil"
                              className="cursor-pointer rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          MODULE C: USER MANAGEMENT (+ SUPER ADMIN EXCLUSIVE ADMIN PANEL)
         ==================================================================== */}
      {activeTab === 'users' && (
        <div className="mt-6 space-y-8">
          {/* Super Admin Exclusive 4-Admin Status & Management */}
          {isSuperAdmin && (
            <div className="rounded-2xl border border-primary/30 bg-surface p-5 shadow-2xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-dark px-2.5 py-1 text-[11px] font-semibold text-light">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>Yalnız Super Admin ({user.username || 'İlkin'})</span>
                  </span>
                  <h2 className="mt-2 font-heading text-lg font-bold text-dark">
                    Admin Hesablarının Statusu və Fəaliyyəti
                  </h2>
                  <p className="text-xs text-dark/70">
                    Digər 3 adminin giriş vəziyyətinə, əməliyyat sayına nəzarət edin və lazım olduqda səlahiyyətlərini dayandırın.
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {adminsList.map((adm) => {
                  const isSelfSuper = adm.role === 'superadmin'
                  return (
                    <div
                      key={adm.id}
                      className="flex flex-col justify-between rounded-xl border border-primary/20 bg-white p-4 shadow-2xs"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-heading text-base font-bold text-dark">
                              {adm.username}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  isSelfSuper
                                    ? 'bg-dark text-light'
                                    : 'bg-surface text-primary ring-1 ring-primary/25'
                                }`}
                              >
                                {isSelfSuper ? 'Super Admin' : 'Admin'}
                              </span>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  adm.is_blocked
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-light/75 text-dark'
                                }`}
                              >
                                {adm.is_blocked ? 'Dayandırılıb' : 'Aktiv'}
                              </span>
                              {!adm.is_configured && (
                                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                  ENV-dən silinib
                                </span>
                              )}
                            </div>
                          </div>

                          {!isSelfSuper && (
                            <button
                              type="button"
                              disabled={busyActionId === `admin-toggle-${adm.id}`}
                              onClick={() => handleToggleAdminStatus(adm)}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                                adm.is_blocked
                                  ? 'bg-primary text-white hover:bg-dark'
                                  : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                              }`}
                            >
                              {adm.is_blocked ? (
                                <>
                                  <Unlock className="h-3.5 w-3.5" />
                                  <span>Aktivləşdir</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="h-3.5 w-3.5" />
                                  <span>Dayandır</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        <div className="mt-3 space-y-1 border-t border-primary/10 pt-2.5 text-xs text-dark/70">
                          <p>
                            <strong>Son giriş:</strong> {formatDateTime(adm.last_login_at)}
                          </p>
                          <p>
                            <strong>Ümumi əməliyyat sayı:</strong> {adm.actions_count}
                          </p>
                          {adm.last_action && (
                            <p className="line-clamp-1">
                              <strong>Son hərəkət:</strong> {adm.last_action}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Regular Registered Users Table */}
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-heading text-lg font-bold text-dark">
                  Qeydiyyatlı Tələbə İstifadəçilər ({usersList.length})
                </h2>
                <p className="text-xs text-dark/65">
                  @qu.edu.az e-poçtu ilə qeydiyyatdan keçmiş istifadəçilərin siyahısı.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[230px]">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-primary" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Ad, e-poçt və ya fakültə..."
                    className="w-full rounded-xl border border-primary/30 bg-white py-2 pr-3 pl-9 text-xs text-dark focus:border-primary focus:outline-none sm:text-sm"
                  />
                </div>
                <select
                  value={userStatus}
                  onChange={(e) => setUserStatus(e.target.value)}
                  className="rounded-xl border border-primary/30 bg-white px-3 py-2 text-xs font-medium text-dark focus:border-primary focus:outline-none sm:text-sm"
                >
                  <option value="all">Hamısı</option>
                  <option value="active">Aktiv</option>
                  <option value="blocked">Bloklanmış</option>
                </select>
              </div>
            </div>

            {loadingUsers ? (
              <div className="rounded-2xl border border-primary/15 bg-white p-10 text-center text-sm text-dark/65">
                İstifadəçilər yüklənir...
              </div>
            ) : usersList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-primary/25 bg-surface p-10 text-center text-sm text-dark/70">
                Qeydiyyatlı istifadəçi tapılmadı.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-primary/20 bg-white shadow-2xs">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead className="border-b border-primary/15 bg-surface text-xs font-semibold text-dark/75 uppercase">
                    <tr>
                      <th className="px-4 py-3">İstifadəçi</th>
                      <th className="px-4 py-3">Fakültə</th>
                      <th className="px-4 py-3">Aktivlik</th>
                      <th className="px-4 py-3">Qeydiyyat tarixi</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Əməliyyatlar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary/10">
                    {usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-surface/60">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-dark">
                            <span className="mr-1.5 text-xs text-dark/45">#{u.id}</span>
                            {u.full_name}
                          </p>
                          <p className="text-xs text-primary">{u.email}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-dark/80">{u.faculty}</td>
                        <td className="px-4 py-3.5 text-xs text-dark/75">
                          {u.skills_count} elan · {u.registrations_count} tədbir
                        </td>
                        <td className="px-4 py-3.5 text-xs text-dark/65">
                          {formatDateTime(u.created_at)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              u.is_blocked
                                ? 'bg-red-100 text-red-700'
                                : 'bg-light/75 text-dark'
                            }`}
                          >
                            {u.is_blocked ? 'Bloklanıb' : 'Aktiv'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={busyActionId === `user-block-${u.id}`}
                              onClick={() => handleToggleUserBlock(u)}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                                u.is_blocked
                                  ? 'border-primary/30 bg-white text-primary hover:bg-surface'
                                  : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                              }`}
                            >
                              {u.is_blocked ? (
                                <>
                                  <Unlock className="h-3.5 w-3.5" />
                                  <span>Blokdan çıxar</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="h-3.5 w-3.5" />
                                  <span>Blokla</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDialog({
                                  type: 'delete-user',
                                  id: u.id,
                                  label: `${u.full_name} (${u.email})`,
                                  title: 'İstifadəçi silinsin?',
                                  description: `${u.full_name} (${u.email}) hesabı və yaratdığı bütün elanlar həmişəlik silinəcək.`,
                                })
                              }
                              title="İstifadəçini sil"
                              className="cursor-pointer rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODULE E: AUDIT LOG
         ==================================================================== */}
      {activeTab === 'audit' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-primary/20 bg-surface p-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-heading text-base font-bold text-dark sm:text-lg">
                {isSuperAdmin
                  ? 'Bütün Adminlərin Əməliyyat Tarixçəsi (Audit Log)'
                  : 'Əməliyyat Tarixçəniz (Audit Log)'}
              </h2>
              <p className="text-xs text-dark/65">
                Sistemdə icra edilən hər bir admin əməliyyatı avtomatik qeydə alınır.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[200px]">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-primary" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Detal və ya ID axtar..."
                  className="w-full rounded-xl border border-primary/30 bg-white py-2 pr-3 pl-9 text-xs text-dark focus:border-primary focus:outline-none sm:text-sm"
                />
              </div>

              {isSuperAdmin && (
                <select
                  value={auditAdminFilter}
                  onChange={(e) => setAuditAdminFilter(e.target.value)}
                  className="rounded-xl border border-primary/30 bg-white px-3 py-2 text-xs font-medium text-dark focus:border-primary focus:outline-none sm:text-sm"
                >
                  <option value="all">Bütün adminlər</option>
                  {adminsList.map((adm) => (
                    <option key={adm.id} value={adm.username}>
                      {adm.username}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={auditAction}
                onChange={(e) => setAuditAction(e.target.value)}
                className="rounded-xl border border-primary/30 bg-white px-3 py-2 text-xs font-medium text-dark focus:border-primary focus:outline-none sm:text-sm"
              >
                <option value="all">Bütün hərəkətlər</option>
                {Object.entries(ACTION_LABELS).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingAudit ? (
            <div className="rounded-2xl border border-primary/15 bg-white p-10 text-center text-sm text-dark/65">
              Audit qeydləri yüklənir...
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-primary/25 bg-surface p-10 text-center text-sm text-dark/70">
              Hələ audit qeydi tapılmadı.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-primary/20 bg-white shadow-2xs">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-primary/15 bg-surface text-xs font-semibold text-dark/75 uppercase">
                  <tr>
                    <th className="px-4 py-3">Tarix / Saat</th>
                    <th className="px-4 py-3">Admin</th>
                    <th className="px-4 py-3">Əməliyyat</th>
                    <th className="px-4 py-3">Hədəf</th>
                    <th className="px-4 py-3">Təfərrüat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary/10">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-surface/60">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-dark/70">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-dark">
                            {log.admin_username}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              log.admin_role === 'superadmin'
                                ? 'bg-dark text-light'
                                : 'bg-surface text-primary'
                            }`}
                          >
                            {log.admin_role}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block rounded-lg bg-light/65 px-2.5 py-0.5 text-xs font-semibold text-dark">
                          {ACTION_LABELS[log.action] || log.action}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-dark/75">
                        {log.target_type}
                        {log.target_id ? ` #${log.target_id}` : ''}
                      </td>
                      <td className="px-4 py-3 text-xs text-dark/85">
                        {log.details || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          EDIT SKILL MODAL
         ==================================================================== */}
      {editingSkill && skillForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setEditingSkill(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-primary/25 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-primary/15 bg-surface px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-dark">
                Bacarıq elanını redaktə et (#{editingSkill.id})
              </h3>
              <button
                type="button"
                onClick={() => setEditingSkill(null)}
                className="cursor-pointer rounded-lg p-1 text-dark/60 hover:text-dark"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSkillEditSubmit} className="space-y-4 p-6">
              <div>
                <label className="block text-xs font-semibold text-dark">Başlıq *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={skillForm.title}
                  onChange={(e) =>
                    setSkillForm((p) => ({ ...p, title: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-dark">Kateqoriya</label>
                  <select
                    value={skillForm.category}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, category: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                  >
                    {allSkillFilterCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-dark">Status</label>
                  <select
                    value={skillForm.status}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, status: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                  >
                    <option value="active">active (Aktiv)</option>
                    <option value="closed">closed (Bağlı)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-dark">Təsvir *</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={skillForm.description}
                  onChange={(e) =>
                    setSkillForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-dark">
                  Tələb olunan bacarıqlar (vergüllə)
                </label>
                <input
                  type="text"
                  value={skillForm.required_skills}
                  onChange={(e) =>
                    setSkillForm((p) => ({ ...p, required_skills: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-dark">İş formatı</label>
                  <select
                    value={skillForm.work_format}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, work_format: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                  >
                    <option value="Əyani">Əyani</option>
                    <option value="Onlayn">Onlayn</option>
                    <option value="Hibrid">Hibrid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-dark">Əlaqə məlumatı *</label>
                  <input
                    type="text"
                    required
                    value={skillForm.contact_info}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, contact_info: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSkill(null)}
                  className="cursor-pointer rounded-xl border border-primary/25 px-4 py-2 text-sm font-semibold text-dark hover:bg-surface"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  disabled={busyActionId === `skill-save-${editingSkill.id}`}
                  className="cursor-pointer rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-dark disabled:opacity-50"
                >
                  Yadda saxla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          CREATE / EDIT EVENT MODAL
         ==================================================================== */}
      {editingEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setEditingEvent(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-primary/25 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-primary/15 bg-surface px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-dark">
                {editingEvent === 'new'
                  ? 'Yeni tədbir əlavə et'
                  : `Tədbiri redaktə et (#${editingEvent.id})`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="cursor-pointer rounded-lg p-1 text-dark/60 hover:text-dark"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEventSubmit} className="space-y-4 p-6">
              <div>
                <label className="block text-xs font-semibold text-dark">Tədbir adı *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={eventForm.title}
                  onChange={(e) =>
                    setEventForm((p) => ({ ...p, title: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-dark">Kateqoriya</label>
                  <select
                    value={eventForm.category}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, category: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                  >
                    {eventCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-dark">Status</label>
                  <select
                    value={eventForm.status}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, status: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                  >
                    <option value="approved">approved (Təsdiqlənmiş / Aktiv)</option>
                    <option value="pending">pending (Gözləmədə)</option>
                    <option value="rejected">rejected (Rədd edilmiş)</option>
                    <option value="closed">closed (Bağlı)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-dark">Təsvir *</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={eventForm.description}
                  onChange={(e) =>
                    setEventForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-dark">Tarix (YYYY-MM-DD) *</label>
                  <input
                    type="date"
                    required
                    value={eventForm.date}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, date: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 px-3 py-2 text-sm text-dark focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-dark">Başlama saatı</label>
                  <input
                    type="text"
                    placeholder="10:00"
                    value={eventForm.start_time}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, start_time: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 px-3 py-2 text-sm text-dark focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-dark">Bitmə saatı</label>
                  <input
                    type="text"
                    placeholder="16:00"
                    value={eventForm.end_time}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, end_time: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 px-3 py-2 text-sm text-dark focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-dark">Məkan *</label>
                  <input
                    type="text"
                    required
                    value={eventForm.location}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, location: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2 text-sm text-dark focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-dark">Təşkilatçı *</label>
                  <input
                    type="text"
                    required
                    value={eventForm.organizer}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, organizer: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2 text-sm text-dark focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-dark">Format</label>
                  <select
                    value={eventForm.format}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, format: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 bg-white px-3 py-2 text-sm text-dark focus:border-primary focus:outline-none"
                  >
                    <option value="Əyani">Əyani</option>
                    <option value="Onlayn">Onlayn</option>
                    <option value="Hibrid">Hibrid</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-dark">Son qeydiyyat</label>
                  <input
                    type="date"
                    value={eventForm.registration_deadline}
                    onChange={(e) =>
                      setEventForm((p) => ({
                        ...p,
                        registration_deadline: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 px-3 py-2 text-sm text-dark focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-dark">İştirakçı limiti</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Limitsiz"
                    value={eventForm.max_participants}
                    onChange={(e) =>
                      setEventForm((p) => ({
                        ...p,
                        max_participants: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 px-3 py-2 text-sm text-dark focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-dark">
                  Əlaqəli bacarıqlar (vergüllə)
                </label>
                <input
                  type="text"
                  value={eventForm.required_skills}
                  onChange={(e) =>
                    setEventForm((p) => ({ ...p, required_skills: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2 text-sm text-dark focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="cursor-pointer rounded-xl border border-primary/25 px-4 py-2 text-sm font-semibold text-dark hover:bg-surface"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  disabled={Boolean(busyActionId)}
                  className="cursor-pointer rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-dark disabled:opacity-50"
                >
                  {editingEvent === 'new' ? 'Tədbiri yarat' : 'Yadda saxla'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          CONFIRMATION DIALOG MODAL
         ==================================================================== */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setConfirmDialog(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-primary/25 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-heading text-lg font-bold text-dark">
              {confirmDialog.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-dark/75">
              {confirmDialog.description}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="cursor-pointer rounded-xl border border-primary/25 px-4 py-2 text-sm font-semibold text-dark hover:bg-surface"
              >
                Ləğv et
              </button>
              <button
                type="button"
                disabled={busyActionId === 'confirm-modal'}
                onClick={executeConfirmedAction}
                className="cursor-pointer rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                Təsdiqlə
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default AdminDashboard
