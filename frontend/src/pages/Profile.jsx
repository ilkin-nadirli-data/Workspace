import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Inbox,
  Layers,
  MapPin,
  Pencil,
  PlusCircle,
  Send,
  ToggleLeft,
  ToggleRight,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { allSkillFilterCategories } from '../data/mockData'
import { useAuth } from '../context/useAuth'
import {
  cancelEventRegistration,
  deleteSkill,
  getIncomingApplications,
  getMyApplications,
  getMyEventProposals,
  getMyRegisteredEvents,
  getMySkills,
  toggleOwnSkillStatus,
  updateApplicationStatus,
  updateSkill,
} from '../services/api'

const VALID_TABS = ['skills', 'events', 'outgoing', 'incoming']
const WORK_FORMATS = ['Əyani', 'Onlayn', 'Hibrid']

const APPLICATION_STATUS_META = {
  pending: {
    label: 'Gözləmədə',
    className: 'border border-amber-300 bg-amber-50 text-amber-900',
  },
  accepted: {
    label: 'Qəbul edildi',
    className: 'border border-primary/35 bg-light/75 text-dark',
  },
  rejected: {
    label: 'Rədd edildi',
    className: 'border border-red-200 bg-red-50 text-red-700',
  },
}

const PROPOSAL_STATUS_META = {
  pending: {
    label: 'Gözləmədə',
    className: 'border border-amber-300 bg-amber-50 text-amber-900',
  },
  approved: {
    label: 'Təsdiqləndi',
    className: 'border border-primary/35 bg-light/75 text-dark',
  },
  active: {
    label: 'Təsdiqləndi',
    className: 'border border-primary/35 bg-light/75 text-dark',
  },
  upcoming: {
    label: 'Təsdiqləndi',
    className: 'border border-primary/35 bg-light/75 text-dark',
  },
  rejected: {
    label: 'Rədd edildi',
    className: 'border border-red-200 bg-red-50 text-red-700',
  },
  closed: {
    label: 'Bağlı',
    className: 'border border-gray-200 bg-gray-100 text-gray-600',
  },
}

function formatDate(value) {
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

function StatusBadge({ status }) {
  const meta = APPLICATION_STATUS_META[status] || APPLICATION_STATUS_META.pending
  return (
    <span
      className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  )
}

function ProposalStatusBadge({ status }) {
  const meta = PROPOSAL_STATUS_META[status] || PROPOSAL_STATUS_META.pending
  return (
    <span
      className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  )
}

function Profile() {
  const { user, token, isAuthenticated, loadingAuth } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const initialTab = VALID_TABS.includes(searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'skills'
  const [activeTab, setActiveTab] = useState(initialTab)

  const [mySkills, setMySkills] = useState([])
  const [myEvents, setMyEvents] = useState([])
  const [myProposals, setMyProposals] = useState([])
  const [outgoingApps, setOutgoingApps] = useState([])
  const [incomingApps, setIncomingApps] = useState([])
  const [loadingData, setLoadingData] = useState(true)

  const [banner, setBanner] = useState(null) // { type: 'success' | 'error', text: string }
  const [busyId, setBusyId] = useState(null)

  const [editingSkill, setEditingSkill] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [confirmModal, setConfirmModal] = useState(null)

  const tabParam = searchParams.get('tab')
  const currentTab = VALID_TABS.includes(tabParam) ? tabParam : activeTab

  const selectTab = (tabId) => {
    setActiveTab(tabId)
    setSearchParams({ tab: tabId }, { replace: true })
  }

  const showNotice = useCallback((type, text) => {
    setBanner({ type, text })
  }, [])

  useEffect(() => {
    if (loadingAuth || !isAuthenticated || !token) return
    let active = true

    Promise.all([
      getMySkills(),
      getMyRegisteredEvents(),
      getMyEventProposals(),
      getMyApplications(),
      getIncomingApplications(),
    ])
      .then(([skillsRes, eventsRes, proposalsRes, outRes, inRes]) => {
        if (!active) return
        setMySkills(Array.isArray(skillsRes) ? skillsRes : [])
        setMyEvents(Array.isArray(eventsRes) ? eventsRes : [])
        setMyProposals(Array.isArray(proposalsRes) ? proposalsRes : [])
        setOutgoingApps(Array.isArray(outRes) ? outRes : [])
        setIncomingApps(Array.isArray(inRes) ? inRes : [])
      })
      .catch((err) => {
        if (active) {
          showNotice(
            'error',
            err.message || 'Profil məlumatlarını yükləmək mümkün olmadı.'
          )
        }
      })
      .finally(() => {
        if (active) setLoadingData(false)
      })

    return () => {
      active = false
    }
  }, [loadingAuth, isAuthenticated, token, showNotice])

  // --- Tab 1: Mənim elanlarım handlers ---

  const handleToggleSkillStatus = async (skill) => {
    setBusyId(`skill-toggle-${skill.id}`)
    try {
      const updated = await toggleOwnSkillStatus(skill.id)
      setMySkills((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s))
      )
      showNotice(
        'success',
        `"${updated.title}" elanı ${updated.status === 'active' ? 'yenidən aktivləşdirildi' : 'bağlandı'}.`
      )
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyId(null)
    }
  }

  const openSkillEdit = (skill) => {
    setEditingSkill(skill)
    setEditForm({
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

  const handleEditSkillSubmit = async (e) => {
    e.preventDefault()
    if (!editingSkill || !editForm) return
    setBusyId(`skill-edit-${editingSkill.id}`)
    try {
      const updated = await updateSkill(editingSkill.id, {
        title: editForm.title.trim(),
        category: editForm.category,
        description: editForm.description.trim(),
        required_skills: editForm.required_skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        work_format: editForm.work_format,
        location: editForm.location.trim() || null,
        commitment: editForm.commitment.trim() || null,
        price: editForm.price.trim() || 'Razılaşma yolu ilə',
        contact_info: editForm.contact_info.trim(),
        status: editForm.status,
      })
      setMySkills((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s))
      )
      setEditingSkill(null)
      setEditForm(null)
      showNotice('success', `"${updated.title}" elanı yeniləndi.`)
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyId(null)
    }
  }

  // --- Tab 4: Gələn müraciətlər handlers ---

  const handleIncomingDecision = async (appId, nextStatus) => {
    setBusyId(`app-${appId}-${nextStatus}`)
    try {
      const updated = await updateApplicationStatus(appId, nextStatus)
      setIncomingApps((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
      showNotice(
        'success',
        nextStatus === 'accepted'
          ? 'Müraciət qəbul edildi və qarşı tərəfə bildiriş göndərildi.'
          : 'Müraciət rədd edildi və qarşı tərəfə bildiriş göndərildi.'
      )
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyId(null)
    }
  }

  // --- Confirmation modal execution (delete own skill / cancel event registration) ---

  const handleConfirmAction = async () => {
    if (!confirmModal) return
    setBusyId('confirm-action')
    try {
      if (confirmModal.type === 'delete-skill') {
        await deleteSkill(confirmModal.id)
        setMySkills((prev) => prev.filter((s) => s.id !== confirmModal.id))
        showNotice('success', `"${confirmModal.label}" elanı silindi.`)
      } else if (confirmModal.type === 'cancel-event') {
        await cancelEventRegistration(confirmModal.id)
        setMyEvents((prev) =>
          prev.filter((item) => item.event?.id !== confirmModal.id)
        )
        showNotice('success', `"${confirmModal.label}" tədbir qeydiyyatınız ləğv edildi.`)
      }
      setConfirmModal(null)
    } catch (err) {
      showNotice('error', err.message)
    } finally {
      setBusyId(null)
    }
  }

  if (loadingAuth) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-dark/70">
        Hesab məlumatları yüklənir...
      </section>
    )
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: '/profile' }} replace />
  }

  const pendingIncomingCount = incomingApps.filter(
    (a) => a.status === 'pending'
  ).length

  const tabs = [
    {
      id: 'skills',
      label: 'Mənim elanlarım',
      count: mySkills.length,
      icon: Layers,
    },
    {
      id: 'events',
      label: 'Tədbirlərim',
      count: myEvents.length + myProposals.length,
      icon: Calendar,
    },
    {
      id: 'outgoing',
      label: 'Göndərdiyim müraciətlər',
      count: outgoingApps.length,
      icon: Send,
    },
    {
      id: 'incoming',
      label: 'Gələn müraciətlər',
      count: incomingApps.length,
      badgeHighlight: pendingIncomingCount > 0,
      icon: Inbox,
    },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Clean User Header (strictly no bio, faculty, skill tags, or admin hints) */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-primary/20 bg-surface p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-2xs">
            <User className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-heading text-2xl font-bold text-dark sm:text-3xl">
              {user.full_name}
            </h1>
            <p className="mt-0.5 truncate text-sm text-dark/70">{user.email}</p>
          </div>
        </div>

        <Link
          to="/post"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-dark"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Elan yarat</span>
        </Link>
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

      {/* 4 Profile Tabs */}
      <div
        className="mt-7 flex flex-wrap gap-2 border-b border-primary/15 pb-3"
        role="tablist"
        aria-label="Profil bölmələri"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = currentTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-primary text-white shadow-2xs'
                  : 'border border-primary/20 bg-surface text-dark hover:bg-light/50'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : tab.badgeHighlight
                      ? 'bg-primary text-white'
                      : 'bg-white text-dark/75'
                }`}
              >
                {loadingData ? '·' : tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {loadingData ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-40 animate-pulse rounded-2xl border border-primary/15 bg-surface"
              />
            ))}
          </div>
        ) : currentTab === 'skills' ? (
          /* 1. Mənim elanlarım */
          mySkills.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-surface px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light/70 text-primary">
                <Layers className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-heading text-lg font-bold text-dark">
                Hələ elan yerləşdirməmisiniz
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-dark/70">
                Layihə, komanda və ya bacarıq paylaşımı üçün yeni elan yarada bilərsiniz.
              </p>
              <Link
                to="/post"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Elan yarat</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {mySkills.map((skill) => {
                const isActive = skill.status === 'active'
                return (
                  <article
                    key={skill.id}
                    className="flex flex-col justify-between rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-lg border border-primary/30 bg-light/55 px-2.5 py-0.5 text-xs font-semibold text-dark">
                          {skill.category}
                        </span>
                        <span
                          className={`rounded-lg px-2.5 py-0.5 text-xs font-semibold ${
                            isActive
                              ? 'bg-light/80 text-dark'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {isActive ? 'Aktiv' : 'Bağlı'}
                        </span>
                      </div>

                      <h3 className="mt-3 font-heading text-lg font-bold text-dark">
                        {skill.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm text-dark/75">
                        {skill.description}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-dark/65">
                        {skill.work_format && <span>{skill.work_format}</span>}
                        {skill.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-primary" />
                            {skill.location}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-primary" />
                          {formatDate(skill.created_at)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-primary/10 pt-4">
                      <button
                        type="button"
                        disabled={busyId === `skill-toggle-${skill.id}`}
                        onClick={() => handleToggleSkillStatus(skill)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-primary/25 bg-white px-3.5 py-2 text-xs font-semibold text-dark transition-colors hover:bg-surface disabled:opacity-50"
                      >
                        {isActive ? (
                          <>
                            <ToggleRight className="h-4 w-4 text-primary" />
                            <span>Bağla</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="h-4 w-4 text-dark/55" />
                            <span>Yenidən aç</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openSkillEdit(skill)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-primary/25 bg-white px-3.5 py-2 text-xs font-semibold text-dark transition-colors hover:bg-surface"
                      >
                        <Pencil className="h-3.5 w-3.5 text-primary" />
                        <span>Redaktə et</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setConfirmModal({
                            type: 'delete-skill',
                            id: skill.id,
                            label: skill.title,
                            title: 'Elan silinsin?',
                            description: `"${skill.title}" elanı və ona aid müraciətlər həmişəlik silinəcək.`,
                          })
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Sil</span>
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )
        ) : currentTab === 'events' ? (
          /* 2. Tədbirlərim (Tədbir təkliflərim + Qeydiyyatdan keçdiyim tədbirlər) */
          <div className="space-y-8">
            {/* Subsection A: Student's own submitted event proposals */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg font-bold text-dark">
                    Təklif etdiyim tədbirlər ({myProposals.length})
                  </h2>
                  <p className="text-xs text-dark/65">
                    Admin təsdiqinə göndərdiyiniz tədbir təkliflərinin cari statusu.
                  </p>
                </div>
                <Link
                  to="/post?type=event"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-white px-4 py-2 text-xs font-semibold text-primary transition-colors hover:bg-surface"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Tədbir təklif et</span>
                </Link>
              </div>

              {myProposals.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-primary/25 bg-surface px-5 py-8 text-center">
                  <p className="text-sm font-medium text-dark/75">
                    Hələ heç bir tədbir təklifi göndərməmisiniz.
                  </p>
                  <p className="mt-1 text-xs text-dark/60">
                    Seminar, hakaton və ya klub görüşü təklif etdikdə statusu (Gözləmədə / Təsdiqləndi / Rədd edildi) burada görünəcək.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {myProposals.map((prop) => {
                    const timeRange =
                      prop.start_time && prop.end_time
                        ? `${prop.start_time} – ${prop.end_time}`
                        : prop.start_time || ''
                    return (
                      <article
                        key={prop.id}
                        className="flex flex-col justify-between rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="rounded-lg border border-primary/30 bg-light/55 px-2.5 py-0.5 text-xs font-semibold text-dark">
                              {prop.category}
                            </span>
                            <ProposalStatusBadge status={prop.status} />
                          </div>

                          <h3 className="mt-3 font-heading text-lg font-bold text-dark">
                            {prop.title}
                          </h3>
                          {prop.description && (
                            <p className="mt-1.5 line-clamp-2 text-sm text-dark/75">
                              {prop.description}
                            </p>
                          )}

                          <div className="mt-3 space-y-1 text-xs text-dark/75">
                            <p className="flex items-center gap-1.5 font-semibold text-primary">
                              <Calendar className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                {prop.date}
                                {timeRange ? ` · ${timeRange}` : ''}
                              </span>
                            </p>
                            {prop.location && (
                              <p className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                                <span>{prop.location}</span>
                              </p>
                            )}
                            {prop.organizer && (
                              <p className="text-dark/65">
                                Təşkilatçı: <strong className="text-dark">{prop.organizer}</strong>
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 border-t border-primary/10 pt-3 text-xs text-dark/60">
                          Göndərilib: {formatDate(prop.created_at)}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Subsection B: Registered events */}
            <div className="space-y-4 border-t border-primary/15 pt-6">
              <div>
                <h2 className="font-heading text-lg font-bold text-dark">
                  Qeydiyyatdan keçdiyim tədbirlər ({myEvents.length})
                </h2>
                <p className="text-xs text-dark/65">
                  İştirakçı kimi qeydiyyatdan keçdiyiniz təsdiqlənmiş tədbirlər.
                </p>
              </div>

              {myEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-surface px-6 py-12 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light/70 text-primary">
                    <Calendar className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-bold text-dark">
                    Qeydiyyatdan keçdiyiniz tədbir yoxdur
                  </h3>
                  <p className="mt-1.5 max-w-md text-sm text-dark/70">
                    Universitet daxilində keçirilən seminar, hakaton və təlimlərə qoşularaq burada izləyə bilərsiniz.
                  </p>
                  <Link
                    to="/events"
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
                  >
                    <span>Tədbirlərə bax</span>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {myEvents.map((item) => {
                    const ev = item.event
                    if (!ev) return null
                    const timeRange =
                      ev.start_time && ev.end_time
                        ? `${ev.start_time} – ${ev.end_time}`
                        : ev.start_time || ''
                    return (
                      <article
                        key={item.registration_id}
                        className="flex flex-col justify-between rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="rounded-lg border border-primary/30 bg-light/55 px-2.5 py-0.5 text-xs font-semibold text-dark">
                              {ev.category}
                            </span>
                            {ev.format && (
                              <span className="rounded-md bg-surface px-2.5 py-0.5 text-xs font-medium text-primary ring-1 ring-primary/20">
                                {ev.format}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-3 font-heading text-lg font-bold text-dark">
                            {ev.title}
                          </h3>

                          <div className="mt-2.5 space-y-1 text-xs text-dark/75">
                            <p className="flex items-center gap-1.5 font-semibold text-primary">
                              <Calendar className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                {ev.date}
                                {timeRange ? ` · ${timeRange}` : ''}
                              </span>
                            </p>
                            {ev.location && (
                              <p className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                                <span>{ev.location}</span>
                              </p>
                            )}
                            <p className="text-dark/60">
                              Qeydiyyat tarixi: {formatDate(item.registered_at)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-end border-t border-primary/10 pt-4">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmModal({
                                type: 'cancel-event',
                                id: ev.id,
                                label: ev.title,
                                title: 'Qeydiyyat ləğv edilsin?',
                                description: `"${ev.title}" tədbiri üzrə iştirak qeydiyyatınızı ləğv etmək istədiyinizə əminsiniz?`,
                              })
                            }
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Qeydiyyatı ləğv et</span>
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        ) : currentTab === 'outgoing' ? (
          /* 3. Göndərdiyim müraciətlər */
          outgoingApps.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-surface px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light/70 text-primary">
                <Send className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-heading text-lg font-bold text-dark">
                Göndərilmiş müraciətiniz yoxdur
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-dark/70">
                Bacarıq və layihə elanlarına göndərdiyiniz müraciətlərin statusunu buradan izləyə bilərsiniz.
              </p>
              <Link
                to="/skills"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
              >
                <span>Elanlara bax</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {outgoingApps.map((app) => (
                <article
                  key={app.id}
                  className="rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg border border-primary/30 bg-light/55 px-2.5 py-0.5 text-xs font-semibold text-dark">
                          {app.skill_category}
                        </span>
                        {app.skill_owner_name && (
                          <span className="text-xs text-dark/65">
                            Müəllif: <strong className="text-dark">{app.skill_owner_name}</strong>
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 font-heading text-base font-bold text-dark sm:text-lg">
                        {app.skill_title}
                      </h3>
                    </div>

                    <StatusBadge status={app.status} />
                  </div>

                  {app.message && (
                    <p className="mt-3 rounded-xl bg-surface p-3 text-xs leading-relaxed text-dark/80">
                      <strong className="text-dark">Mesajınız:</strong> {app.message}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 pt-3 text-xs text-dark/65">
                    <span>Göndərilib: {formatDate(app.created_at)}</span>
                    {app.status === 'accepted' && app.skill_contact_info && (
                      <span className="font-semibold text-primary">
                        Əlaqə: {app.skill_contact_info}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )
        ) : (
          /* 4. Gələn müraciətlər */
          incomingApps.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-surface px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light/70 text-primary">
                <Inbox className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-heading text-lg font-bold text-dark">
                Hələ gələn müraciət yoxdur
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-dark/70">
                Elanlarınıza digər tələbələr müraciət etdikdə burada görünəcək və qəbul və ya rədd edə biləcəksiniz.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {incomingApps.map((app) => (
                <article
                  key={app.id}
                  className="rounded-2xl border border-primary/20 bg-white p-5 shadow-2xs"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <span className="text-xs font-semibold text-primary">
                        Elan: {app.skill_title}
                      </span>
                      <h3 className="mt-1 font-heading text-base font-bold text-dark sm:text-lg">
                        {app.applicant?.full_name}
                      </h3>
                      <p className="text-xs text-dark/70">{app.applicant?.email}</p>
                    </div>

                    <StatusBadge status={app.status} />
                  </div>

                  {app.message ? (
                    <p className="mt-3 rounded-xl bg-surface p-3.5 text-sm leading-relaxed text-dark/85">
                      {app.message}
                    </p>
                  ) : (
                    <p className="mt-3 text-xs italic text-dark/55">
                      Əlavə müraciət qeydi yazılmayıb.
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 pt-3.5">
                    <span className="text-xs text-dark/60">
                      Tarix: {formatDate(app.created_at)}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={
                          app.status === 'accepted' ||
                          busyId === `app-${app.id}-accepted`
                        }
                        onClick={() => handleIncomingDecision(app.id, 'accepted')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-dark disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Qəbul et</span>
                      </button>

                      <button
                        type="button"
                        disabled={
                          app.status === 'rejected' ||
                          busyId === `app-${app.id}-rejected`
                        }
                        onClick={() => handleIncomingDecision(app.id, 'rejected')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Rədd et</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )
        )}
      </div>

      {/* Edit Own Skill Modal */}
      {editingSkill && editForm && (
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
                Elanı redaktə et
              </h3>
              <button
                type="button"
                onClick={() => setEditingSkill(null)}
                className="cursor-pointer rounded-lg p-1 text-dark/60 hover:text-dark"
                aria-label="Bağla"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditSkillSubmit} className="space-y-4 p-6">
              <div>
                <label className="block text-xs font-semibold text-dark">Elanın adı *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editForm.title}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, title: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-dark">Kateqoriya</label>
                  <select
                    value={editForm.category}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, category: e.target.value }))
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
                  <label className="block text-xs font-semibold text-dark">İş formatı</label>
                  <select
                    value={editForm.work_format}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, work_format: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                  >
                    {WORK_FORMATS.map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {fmt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-dark">Təsvir *</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, description: e.target.value }))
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
                  value={editForm.required_skills}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      required_skills: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-dark">Məkan</label>
                  <input
                    type="text"
                    value={editForm.location}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, location: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-dark">Əlaqə məlumatı *</label>
                  <input
                    type="text"
                    required
                    value={editForm.contact_info}
                    onChange={(e) =>
                      setEditForm((p) => ({
                        ...p,
                        contact_info: e.target.value,
                      }))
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
                  disabled={busyId === `skill-edit-${editingSkill.id}`}
                  className="cursor-pointer rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-dark disabled:opacity-50"
                >
                  Yadda saxla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setConfirmModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-primary/25 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-heading text-lg font-bold text-dark">
              {confirmModal.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-dark/75">
              {confirmModal.description}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="cursor-pointer rounded-xl border border-primary/25 px-4 py-2 text-sm font-semibold text-dark hover:bg-surface"
              >
                Geri
              </button>
              <button
                type="button"
                disabled={busyId === 'confirm-action'}
                onClick={handleConfirmAction}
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

export default Profile
