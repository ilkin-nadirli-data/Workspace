import { memo, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Calendar,
  Code2,
  Trophy,
  Palette,
  Users,
  Mic,
  BookOpen,
  GraduationCap,
  Briefcase,
  MapPin,
  Clock,
  Building2,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  LogIn,
} from 'lucide-react'
import { getCategoryName, uiMessages } from '../data/mockData'
import { useAuth } from '../context/useAuth'
import { registerForEvent } from '../services/api'

const eventIconMap = {
  Hakaton: Code2,
  Seminar: BookOpen,
  Vörkşop: Palette,
  Təlim: GraduationCap,
  Müsabiqə: Trophy,
  Konfrans: Mic,
  'Şəbəkələşmə (Networking)': Users,
  'Karyera günü': Briefcase,
}

function EventCard({ event, layout = 'vertical', ...rest }) {
  const item = event || rest
  const categoryName = item.category || getCategoryName(item.categoryId)
  const CategoryIcon = eventIconMap[categoryName] || Calendar

  const requiredSkills = Array.isArray(item.required_skills)
    ? item.required_skills
    : Array.isArray(item.requiredSkills)
      ? item.requiredSkills
      : []
  const startTime = item.start_time || item.startTime || ''
  const endTime = item.end_time || item.endTime || ''
  const timeRange =
    startTime && endTime ? `${startTime} – ${endTime}` : startTime || ''
  const eventFormat = item.format || ''
  const deadline = item.registration_deadline || item.registrationDeadline || ''
  const buttonLabel = item.button_text || item.buttonText || 'İştirak et'
  const isClosed = item.status === 'closed'

  const { isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [activeModal, setActiveModal] = useState(null) // 'details' | 'authPrompt' | 'success' | 'duplicate' | 'closed' | 'error' | null
  const [registered, setRegistered] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [addedRegistrations, setAddedRegistrations] = useState(0)
  const registrationsCount =
    (typeof item.registrations_count === 'number' ? item.registrations_count : 0) +
    addedRegistrations

  useEffect(() => {
    if (!activeModal) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveModal(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeModal])

  const handleParticipateClick = async () => {
    if (isClosed) {
      setFeedbackMessage(uiMessages.warning.registration_closed.message)
      setActiveModal('closed')
      return
    }

    if (!isAuthenticated) {
      setActiveModal('authPrompt')
      return
    }

    if (registered) {
      setFeedbackMessage(uiMessages.warning.duplicate_registration.message)
      setActiveModal('duplicate')
      return
    }

    setSubmitting(true)
    try {
      const res = await registerForEvent(item.id)
      setRegistered(true)
      setAddedRegistrations((prev) => prev + 1)
      setFeedbackMessage(
        res?.message || uiMessages.success.registration.message
      )
      setActiveModal('success')
    } catch (err) {
      if (err?.status === 401) {
        logout()
        setActiveModal('authPrompt')
      } else if (err?.status === 409 || err?.status === 400) {
        const msg = err.message || ''
        if (msg.toLowerCase().includes('dayandırılıb')) {
          setFeedbackMessage(msg)
          setActiveModal('closed')
        } else {
          setRegistered(true)
          setFeedbackMessage(
            msg || uiMessages.warning.duplicate_registration.message
          )
          setActiveModal('duplicate')
        }
      } else {
        setFeedbackMessage(
          err.message || uiMessages.error.submission.message
        )
        setActiveModal('error')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      {layout === 'horizontal' ? (
        /* Horizontal Tile Card matching Figma "Tədbirlər" layout */
        <article className="group flex h-full flex-col justify-between rounded-2xl border border-primary/25 bg-white p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-md">
          <div>
            <div className="flex items-start gap-4">
              {/* Square Left Icon or Lazy Image Tile */}
              {item.image_url ? (
                <img
                  src={item.image_url}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-2xs"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-dark to-primary text-light shadow-2xs transition-transform duration-300 group-hover:scale-105">
                  <CategoryIcon className="h-8 w-8" aria-hidden="true" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {categoryName && (
                    <span className="inline-flex items-center rounded-lg border border-primary/30 bg-light/60 px-2.5 py-0.5 text-xs font-semibold text-dark">
                      {categoryName}
                    </span>
                  )}
                  {eventFormat && (
                    <span className="inline-flex items-center rounded-md bg-surface px-2 py-0.5 text-xs font-medium text-primary ring-1 ring-primary/20">
                      {eventFormat}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 line-clamp-2 font-heading text-base leading-snug font-semibold text-dark sm:text-lg">
                  {item.title}
                </h3>
              </div>
            </div>

            {/* Metadata: Date, Time, Location, Deadline */}
            <div className="mt-3.5 space-y-1 text-xs text-dark/75">
              {item.date && (
                <div className="flex items-center gap-1.5 font-medium text-primary">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {item.date}
                    {timeRange ? ` · ${timeRange}` : ''}
                  </span>
                </div>
              )}
              {item.location && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="truncate">{item.location}</span>
                </div>
              )}
              {deadline && (
                <div className="flex items-center gap-1.5 text-dark/65">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>Son qeydiyyat: {deadline}</span>
                </div>
              )}
            </div>

            <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-dark/75">
              {item.description}
            </p>

            {/* Required Skills Tags */}
            {requiredSkills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {requiredSkills.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded-md bg-surface px-2 py-0.5 text-[11px] font-medium text-dark/80 ring-1 ring-primary/15"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-primary/10 pt-4">
            <div className="mb-2.5 flex items-center justify-between text-xs text-dark/65">
              <span>İştirakçı sayı: {registrationsCount}</span>
              {item.max_participants && (
                <span>Limit: {item.max_participants}</span>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleParticipateClick}
                className={`flex-1 cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-60 sm:text-sm ${
                  isClosed
                    ? 'border border-dark/20 bg-surface text-dark/60'
                    : registered
                      ? 'border border-primary/35 bg-light text-dark hover:bg-light/80'
                      : 'bg-primary text-white hover:bg-dark'
                }`}
              >
                {submitting
                  ? 'Göndərilir...'
                  : isClosed
                    ? uiMessages.warning.registration_closed.title
                    : registered
                      ? uiMessages.success.registration.title
                      : buttonLabel}
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('details')}
                className="cursor-pointer rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-xs font-semibold text-dark transition-colors hover:bg-surface sm:text-sm"
              >
                Ətraflı bax
              </button>
            </div>
          </div>
        </article>
      ) : (
        /* Vertical Banner Card matching Figma "Ana səhifə" layout */
        <article className="group flex h-full flex-col rounded-2xl border border-primary/25 bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-md">
          {item.image_url ? (
            <div className="relative h-32 w-full overflow-hidden rounded-xl bg-surface">
              <img
                src={item.image_url}
                alt={item.title}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
          ) : (
            <div className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-dark via-primary to-primary-80">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-light/15"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -left-8 h-24 w-24 rounded-full bg-white/10"
              />
              <div className="flex h-13 w-13 items-center justify-center rounded-2xl border border-white/20 bg-white/12 text-light shadow-2xs transition-transform duration-300 group-hover:scale-105">
                <CategoryIcon className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>
          )}

          <div className="flex flex-1 flex-col pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {categoryName && (
                  <span className="inline-flex items-center rounded-lg border border-primary/35 bg-light/55 px-3 py-1 text-xs font-semibold text-dark">
                    {categoryName}
                  </span>
                )}
                {eventFormat && (
                  <span className="inline-flex items-center rounded-md bg-surface px-2.5 py-1 text-xs font-medium text-primary ring-1 ring-primary/20">
                    {eventFormat}
                  </span>
                )}
              </div>
              <span className="text-xs font-medium text-dark/60">
                {registrationsCount} iştirakçı
              </span>
            </div>

            <h3 className="mt-2.5 line-clamp-2 font-heading text-lg leading-snug font-semibold text-dark">
              {item.title}
            </h3>

            {(item.date || item.location) && (
              <p className="mt-1.5 text-xs font-medium text-primary">
                {[item.date, timeRange, item.location].filter(Boolean).join(' · ')}
              </p>
            )}

            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-dark/75">
              {item.description}
            </p>

            {requiredSkills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {requiredSkills.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded-md bg-surface px-2 py-0.5 text-[11px] font-medium text-dark/80 ring-1 ring-primary/15"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-auto flex items-center gap-2.5 pt-5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleParticipateClick}
                className={`flex-1 cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-60 sm:text-sm ${
                  isClosed
                    ? 'border border-dark/20 bg-surface text-dark/60'
                    : registered
                      ? 'border border-primary/35 bg-light text-dark hover:bg-light/80'
                      : 'bg-primary text-white hover:bg-dark'
                }`}
              >
                {submitting
                  ? 'Göndərilir...'
                  : isClosed
                    ? uiMessages.warning.registration_closed.title
                    : registered
                      ? uiMessages.success.registration.title
                      : buttonLabel}
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('details')}
                className="cursor-pointer rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-xs font-semibold text-dark transition-colors hover:bg-surface sm:text-sm"
              >
                Ətraflı bax
              </button>
            </div>
          </div>
        </article>
      )}

      {/* Event Details Modal ("Ətraflı bax") */}
      {activeModal === 'details' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`event-detail-title-${item.id}`}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-primary/25 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-primary/15 bg-surface px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {categoryName && (
                    <span className="inline-block rounded-lg border border-primary/30 bg-light/65 px-3 py-0.5 text-xs font-semibold text-dark">
                      {categoryName}
                    </span>
                  )}
                  {eventFormat && (
                    <span className="inline-block rounded-md bg-white px-2.5 py-0.5 text-xs font-semibold text-primary ring-1 ring-primary/25">
                      {eventFormat}
                    </span>
                  )}
                </div>
                <h3
                  id={`event-detail-title-${item.id}`}
                  className="mt-2 font-heading text-xl font-bold text-dark"
                >
                  {item.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Bağla"
                className="cursor-pointer rounded-lg p-1.5 text-dark/65 transition-colors hover:bg-white hover:text-dark"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <p className="text-sm leading-relaxed text-dark/85">{item.description}</p>

              {requiredSkills.length > 0 && (
                <div>
                  <p className="text-xs font-semibold tracking-wide text-dark/70 uppercase">
                    Əlaqəli bacarıqlar
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {requiredSkills.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-lg bg-surface px-3 py-1 text-xs font-semibold text-primary ring-1 ring-primary/25"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2 rounded-xl border border-primary/15 bg-surface p-4 text-xs text-dark/80">
                {item.date && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    <span>
                      <strong className="text-dark">Tarix və saat:</strong> {item.date}
                      {timeRange ? ` (${timeRange})` : ''}
                    </span>
                  </div>
                )}
                {item.location && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>
                      <strong className="text-dark">Məkan:</strong> {item.location}
                    </span>
                  </div>
                )}
                {deadline && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    <span>
                      <strong className="text-dark">Son qeydiyyat tarixi:</strong> {deadline}
                    </span>
                  </div>
                )}
                {item.organizer && (
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary" />
                    <span>
                      <strong className="text-dark">Təşkilatçı:</strong> {item.organizer}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  <span>
                    <strong className="text-dark">Qeydiyyatdan keçənlər:</strong>{' '}
                    {registrationsCount}
                    {item.max_participants ? ` / ${item.max_participants} nəfər` : ' nəfər'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-primary/10 pt-4">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="cursor-pointer rounded-xl border border-primary/25 px-4 py-2.5 text-sm font-semibold text-dark transition-colors hover:bg-surface"
                >
                  Bağla
                </button>
                <button
                  type="button"
                  disabled={submitting || isClosed}
                  onClick={handleParticipateClick}
                  className="cursor-pointer rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark disabled:opacity-60"
                >
                  {submitting ? 'Göndərilir...' : buttonLabel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auth Prompt Modal */}
      {activeModal === 'authPrompt' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-primary/25 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <LogIn className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
              <div>
                <h3 className="font-heading text-lg font-bold text-dark">
                  Hesaba daxil olun
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-dark/75">
                  Tədbirdə iştirak üçün qeydiyyatdan keçmək məqsədilə FİFSSPACE hesabınıza daxil olmalısınız.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="cursor-pointer rounded-xl border border-primary/25 px-4 py-2.5 text-sm font-semibold text-dark transition-colors hover:bg-surface"
              >
                Ləğv et
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate('/login', { state: { from: location.pathname } })
                }
                className="cursor-pointer rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
              >
                Daxil ol
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Registration Modal (uiMessages.success.registration) */}
      {activeModal === 'success' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-primary/25 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
              <div>
                <h3 className="font-heading text-lg font-bold text-dark">
                  {uiMessages.success.registration.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-dark/75">
                  {feedbackMessage}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="mt-5 w-full cursor-pointer rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
            >
              Bağla
            </button>
          </div>
        </div>
      )}

      {/* Duplicate Registration Modal (uiMessages.warning.duplicate_registration) */}
      {activeModal === 'duplicate' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-primary/25 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <Info className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
              <div>
                <h3 className="font-heading text-lg font-bold text-dark">
                  {uiMessages.warning.duplicate_registration.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-dark/75">
                  {feedbackMessage}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="mt-5 w-full cursor-pointer rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
            >
              Bağla
            </button>
          </div>
        </div>
      )}

      {/* Registration Closed Modal (uiMessages.warning.registration_closed) */}
      {activeModal === 'closed' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-primary/25 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <Info className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
              <div>
                <h3 className="font-heading text-lg font-bold text-dark">
                  {uiMessages.warning.registration_closed.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-dark/75">
                  {feedbackMessage}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="mt-5 w-full cursor-pointer rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
            >
              Bağla
            </button>
          </div>
        </div>
      )}

      {/* Error Registration Modal (uiMessages.error.submission) */}
      {activeModal === 'error' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
              <div>
                <h3 className="font-heading text-lg font-bold text-dark">
                  {uiMessages.error.submission.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-dark/75">
                  {feedbackMessage}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="mt-5 w-full cursor-pointer rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
            >
              Bağla
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export default memo(EventCard)
