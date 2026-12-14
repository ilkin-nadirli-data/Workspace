import { useEffect, useState } from 'react'
import {
  Calendar,
  Code2,
  Trophy,
  HeartHandshake,
  Palette,
  Users,
  Mic,
  Award,
  Music,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
} from 'lucide-react'
import { getCategoryName } from '../data/mockData'

const eventIconMap = {
  hakatonlar: Code2,
  competitions: Trophy,
  volunteering: HeartHandshake,
  workshops: Palette,
  clubs: Users,
  conferences: Mic,
  sports: Award,
  culture: Music,
}

const initialRegistrationForm = {
  fullName: '',
  email: '',
  phone: '',
  university: 'Qarabağ Universiteti',
  facultyMajor: '',
  note: '',
}

function isValidQuEmail(value) {
  return /^[^\s@]+@qu\.edu\.az$/i.test(value.trim())
}

function EventCard({ event, layout = 'vertical', ...rest }) {
  const item = event || rest
  const categoryName = item.category || getCategoryName(item.categoryId)
  const CategoryIcon = eventIconMap[item.categoryId] || Calendar
  const skillsList = Array.isArray(item.requiredSkills) ? item.requiredSkills : []

  const [activeModal, setActiveModal] = useState(null) // 'register' | 'details' | 'duplicate' | null
  const [formData, setFormData] = useState(initialRegistrationForm)
  const [errors, setErrors] = useState({})
  const [registered, setRegistered] = useState(false)
  const [justCompleted, setJustCompleted] = useState(false)

  useEffect(() => {
    if (!activeModal) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveModal(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeModal])

  const handleParticipateClick = () => {
    if (registered) {
      setActiveModal('duplicate')
      return
    }
    setErrors({})
    setJustCompleted(false)
    setActiveModal('register')
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const nextErrors = {}

    if (!formData.fullName.trim()) {
      nextErrors.fullName = 'Ad və soyad daxil edilməlidir.'
    }
    if (!formData.email.trim()) {
      nextErrors.email = 'E-poçt ünvanı daxil edilməlidir.'
    } else if (!isValidQuEmail(formData.email)) {
      nextErrors.email =
        'Zəhmət olmasa etibarlı e-poçt ünvanı daxil edin (məsələn: numune@qu.edu.az).'
    }
    if (!formData.phone.trim()) {
      nextErrors.phone = 'Telefon nömrəsi daxil edilməlidir.'
    }
    if (!formData.university.trim()) {
      nextErrors.university = 'Universitet daxil edilməlidir.'
    }
    if (!formData.facultyMajor.trim()) {
      nextErrors.facultyMajor = 'Fakültə və ixtisas daxil edilməlidir.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setRegistered(true)
    setJustCompleted(true)
  }

  const inputClass = (hasError) =>
    `mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-dark placeholder:text-dark/40 focus:ring-2 focus:outline-none ${
      hasError
        ? 'border-red-500 focus:ring-red-200'
        : 'border-primary/30 focus:border-primary focus:ring-primary/25'
    }`

  return (
    <>
      {layout === 'horizontal' ? (
        /* Horizontal Tile Card matching Figma "Tədbirlər" wireframe (86:10) */
        <article className="group flex h-full flex-col justify-between rounded-2xl border border-primary/25 bg-white p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-md">
          <div>
            <div className="flex items-start gap-4">
              {/* Square Left Icon Tile matching Figma Rectangle 8 (100x100) */}
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-dark to-primary text-light shadow-2xs transition-transform duration-300 group-hover:scale-105">
                <CategoryIcon className="h-8 w-8" aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                {categoryName && (
                  <span className="inline-flex items-center rounded-lg border border-primary/30 bg-light/60 px-2.5 py-0.5 text-xs font-semibold text-dark">
                    {categoryName}
                  </span>
                )}
                <h3 className="mt-2 line-clamp-2 font-heading text-base leading-snug font-semibold text-dark sm:text-lg">
                  {item.title}
                </h3>
                {(item.date || item.location || item.format) && (
                  <p className="mt-1 text-xs font-medium text-primary">
                    {[item.date, item.time, item.location, item.format]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>

            <p className="mt-3.5 line-clamp-3 text-sm leading-relaxed text-dark/75">
              {item.description}
            </p>

            {skillsList.length > 0 && (
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {skillsList.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded-md bg-surface px-2.5 py-1 text-xs font-medium text-primary ring-1 ring-primary/20"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center gap-2.5 border-t border-primary/10 pt-4">
            <button
              type="button"
              onClick={handleParticipateClick}
              className={`flex-1 cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                registered
                  ? 'border border-primary/35 bg-light text-dark hover:bg-light/80'
                  : 'bg-primary text-white hover:bg-dark'
              }`}
            >
              {registered ? 'Qeydiyyatınız tamamlandı' : 'İştirak et'}
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('details')}
              className="cursor-pointer rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-xs font-semibold text-dark transition-colors hover:bg-surface sm:text-sm"
            >
              Ətraflı bax
            </button>
          </div>
        </article>
      ) : (
        /* Vertical Banner Card matching Figma "Ana səhifə" wireframe (56:19) */
        <article className="group flex h-full flex-col rounded-2xl border border-primary/25 bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-md">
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

          <div className="flex flex-1 flex-col pt-4">
            {categoryName && (
              <div>
                <span className="inline-flex items-center rounded-lg border border-primary/35 bg-light/55 px-3 py-1 text-xs font-semibold text-dark">
                  {categoryName}
                </span>
              </div>
            )}

            <h3 className="mt-2.5 line-clamp-2 font-heading text-lg leading-snug font-semibold text-dark">
              {item.title}
            </h3>

            {(item.date || item.location) && (
              <p className="mt-1 text-xs font-medium text-primary">
                {[item.date, item.time, item.location].filter(Boolean).join(' · ')}
              </p>
            )}

            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-dark/75">
              {item.description}
            </p>

            {skillsList.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {skillsList.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded-md bg-surface px-2.5 py-1 text-xs font-medium text-primary ring-1 ring-primary/20"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-auto flex items-center gap-2.5 pt-5">
              <button
                type="button"
                onClick={handleParticipateClick}
                className={`flex-1 cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                  registered
                    ? 'border border-primary/35 bg-light text-dark hover:bg-light/80'
                    : 'bg-primary text-white hover:bg-dark'
                }`}
              >
                {registered ? 'Qeydiyyatınız tamamlandı' : 'İştirak et'}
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
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-primary/25 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-primary/15 bg-surface px-6 py-4">
              <div>
                {categoryName && (
                  <span className="inline-block rounded-lg border border-primary/30 bg-light/65 px-3 py-0.5 text-xs font-semibold text-dark">
                    {categoryName}
                  </span>
                )}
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

              {skillsList.length > 0 && (
                <div>
                  <p className="text-xs font-semibold tracking-wide text-dark/70 uppercase">
                    Tələb olunan bacarıqlar
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {skillsList.map((tag) => (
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
                  onClick={handleParticipateClick}
                  className="cursor-pointer rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
                >
                  İştirak et
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate Registration Notice Modal (PDF Section 4, Page 7) */}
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
                  Artıq qeydiyyatdan keçmisiniz
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-dark/75">
                  Bu tədbir üçün qeydiyyatınız sistemdə mövcuddur. Yenidən müraciət etməyə ehtiyac yoxdur.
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

      {/* Event Registration Form Modal (PDF Section 4, Pages 5-7) */}
      {activeModal === 'register' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`event-reg-title-${item.id}`}
        >
          <div
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-primary/25 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-primary/15 bg-surface px-6 py-4">
              <div>
                <h3
                  id={`event-reg-title-${item.id}`}
                  className="font-heading text-lg font-bold text-dark sm:text-xl"
                >
                  Tədbirdə iştirak üçün qeydiyyat
                </h3>
                <p className="mt-1 text-xs text-dark/75">
                  Tədbirdə iştirakınızı təsdiqləmək üçün aşağıdakı məlumatları daxil edin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Ləğv et"
                className="cursor-pointer rounded-lg p-1.5 text-dark/65 transition-colors hover:bg-white hover:text-dark"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              {justCompleted ? (
                <div className="space-y-5">
                  <div
                    role="status"
                    className="flex items-start gap-3.5 rounded-xl border border-primary/35 bg-light/45 p-4 text-dark"
                  >
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <div className="text-sm">
                      <p className="font-semibold text-dark">Qeydiyyatınız tamamlandı</p>
                      <p className="mt-1 text-dark/80">
                        Tədbirdə iştirak üçün qeydiyyatınız qəbul edildi. Təfərrüatlar e-poçt ünvanınıza göndərildi.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="w-full cursor-pointer rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
                  >
                    Bağla
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <p className="text-xs text-dark/70">
                    Ulduz (*) ilə işarələnmiş xanaların doldurulması məcburidir.
                  </p>

                  {Object.keys(errors).length > 0 && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <div>
                        <p className="font-semibold">Məcburi xanalar doldurulmayıb</p>
                        <p className="mt-0.5">
                          Davam etmək üçün qırmızı ilə işarələnmiş bütün tələb olunan sahələri doldurun.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Form sahəsi 1: Ad və soyad */}
                  <div>
                    <label className="block text-sm font-medium text-dark">
                      Ad və soyad *
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Məsələn: Fatimə Məmmədova"
                      className={inputClass(Boolean(errors.fullName))}
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.fullName}</p>
                    )}
                  </div>

                  {/* Form sahəsi 2 & 3: E-poçt ünvanı + Telefon nömrəsi */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-dark">
                        E-poçt ünvanı *
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="numune@qu.edu.az"
                        className={inputClass(Boolean(errors.email))}
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-dark">
                        Telefon nömrəsi *
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="+994 XX XXX XX XX"
                        className={inputClass(Boolean(errors.phone))}
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs font-medium text-red-600">{errors.phone}</p>
                      )}
                    </div>
                  </div>

                  {/* Form sahəsi 4: Universitet */}
                  <div>
                    <label className="block text-sm font-medium text-dark">
                      Universitet *
                    </label>
                    <input
                      type="text"
                      name="university"
                      value={formData.university}
                      onChange={handleChange}
                      placeholder="Universitetinizi seçin və ya daxil edin"
                      className={inputClass(Boolean(errors.university))}
                    />
                    {errors.university && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.university}</p>
                    )}
                  </div>

                  {/* Form sahəsi 5: Fakültə və ixtisas */}
                  <div>
                    <label className="block text-sm font-medium text-dark">
                      Fakültə və ixtisas *
                    </label>
                    <input
                      type="text"
                      name="facultyMajor"
                      value={formData.facultyMajor}
                      onChange={handleChange}
                      placeholder="Məsələn: İnformasiya texnologiyaları fakültəsi, Kompüter elmləri"
                      className={inputClass(Boolean(errors.facultyMajor))}
                    />
                    {errors.facultyMajor && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.facultyMajor}
                      </p>
                    )}
                  </div>

                  {/* Form sahəsi 6: Əlavə qeyd */}
                  <div>
                    <label className="block text-sm font-medium text-dark">
                      Əlavə qeyd (istəyə bağlı)
                    </label>
                    <textarea
                      rows={3}
                      name="note"
                      value={formData.note}
                      onChange={handleChange}
                      placeholder="Təcrübəniz, bacarıqlarınız və ya təşkilatçılara çatdırmaq istədiyiniz qeydləri yazın..."
                      className={inputClass(false)}
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className="cursor-pointer rounded-xl border border-primary/25 px-4 py-2.5 text-sm font-semibold text-dark transition-colors hover:bg-surface"
                    >
                      Ləğv et
                    </button>
                    <button
                      type="submit"
                      className="cursor-pointer rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
                    >
                      Qeydiyyatı təsdiqlə
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default EventCard
