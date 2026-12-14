import { useEffect, useState } from 'react'
import {
  Code2,
  Rocket,
  FlaskConical,
  Trophy,
  HeartHandshake,
  Briefcase,
  Cpu,
  BookOpen,
  Palette,
  Users,
  Mic,
  GraduationCap,
  Shield,
  Award,
  Music,
  Sparkles,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { getCategoryName } from '../data/mockData'

const categoryIconMap = {
  hakatonlar: Code2,
  startup: Rocket,
  research: FlaskConical,
  competitions: Trophy,
  volunteering: HeartHandshake,
  internships: Briefcase,
  engineering: Cpu,
  education: BookOpen,
  workshops: Palette,
  clubs: Users,
  conferences: Mic,
  scholarships: GraduationCap,
  international: Shield,
  sports: Award,
  culture: Music,
}

const initialApplyForm = {
  fullName: '',
  email: '',
  facultyMajor: '',
  note: '',
}

function isValidQuEmail(value) {
  return /^[^\s@]+@qu\.edu\.az$/i.test(value.trim())
}

function SkillCard({ skill, ...rest }) {
  const item = skill || rest
  const categoryName = item.category || getCategoryName(item.categoryId)
  const CategoryIcon = categoryIconMap[item.categoryId] || Sparkles
  const skillsList = Array.isArray(item.requiredSkills) ? item.requiredSkills : []
  const actionLabel = item.buttonText || 'Müraciət et'

  const [activeModal, setActiveModal] = useState(null) // 'details' | 'apply' | null
  const [applyForm, setApplyForm] = useState(initialApplyForm)
  const [errors, setErrors] = useState({})
  const [applied, setApplied] = useState(false)

  useEffect(() => {
    if (!activeModal) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveModal(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeModal])

  const handleApplyChange = (e) => {
    const { name, value } = e.target
    setApplyForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleApplySubmit = (e) => {
    e.preventDefault()
    const nextErrors = {}

    if (!applyForm.fullName.trim()) {
      nextErrors.fullName = 'Ad və soyad daxil edilməlidir.'
    }
    if (!applyForm.email.trim()) {
      nextErrors.email = 'E-poçt ünvanı daxil edilməlidir.'
    } else if (!isValidQuEmail(applyForm.email)) {
      nextErrors.email =
        'Zəhmət olmasa etibarlı universitet e-poçt ünvanı daxil edin (məsələn: numune@qu.edu.az).'
    }
    if (!applyForm.facultyMajor.trim()) {
      nextErrors.facultyMajor = 'Fakültə və ixtisas daxil edilməlidir.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setApplied(true)
  }

  const openApplyModal = () => {
    setErrors({})
    setActiveModal('apply')
  }

  return (
    <>
      <article className="group flex h-full flex-col rounded-2xl border border-primary/25 bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-md">
        {/* Inset Gradient Banner matching Figma Wireframe */}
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

        {/* Card Content matching Figma vertical order: Başlıq -> Qısa təsvir -> Kateqoriya + Teqlər -> Düymələr */}
        <div className="flex flex-1 flex-col pt-4">
          <h3 className="line-clamp-2 font-heading text-lg leading-snug font-semibold text-dark">
            {item.title}
          </h3>

          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-dark/75">
            {item.description}
          </p>

          {/* Category Badge matching Figma boxed pill */}
          {categoryName && (
            <div className="mt-3.5">
              <span className="inline-flex items-center rounded-lg border border-primary/35 bg-light/55 px-3 py-1 text-xs font-semibold text-dark">
                {categoryName}
              </span>
            </div>
          )}

          {/* Required Skills Tags from mockData */}
          {skillsList.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {skillsList.map((skillTag) => (
                <span
                  key={skillTag}
                  className="inline-flex items-center rounded-md bg-surface px-2.5 py-1 text-xs font-medium text-primary ring-1 ring-primary/20"
                >
                  {skillTag}
                </span>
              ))}
            </div>
          )}

          {/* Card Footer Actions */}
          <div className="mt-auto flex items-center gap-2.5 pt-5">
            <button
              type="button"
              onClick={openApplyModal}
              className={`flex-1 cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                applied
                  ? 'border border-primary/35 bg-light text-dark hover:bg-light/80'
                  : 'bg-primary text-white hover:bg-dark'
              }`}
            >
              {applied ? 'Müraciətiniz göndərildi' : actionLabel}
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

      {/* Details Modal ("Ətraflı bax") */}
      {activeModal === 'details' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`skill-detail-title-${item.id}`}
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
                  id={`skill-detail-title-${item.id}`}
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
                    {skillsList.map((skillTag) => (
                      <span
                        key={skillTag}
                        className="rounded-lg bg-surface px-3 py-1 text-xs font-semibold text-primary ring-1 ring-primary/25"
                      >
                        {skillTag}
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
                  onClick={openApplyModal}
                  className="cursor-pointer rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
                >
                  {actionLabel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Application Modal ("Layihəyə qoşul" / "Komandaya qoşul" / "Müraciət et") */}
      {activeModal === 'apply' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`skill-apply-title-${item.id}`}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-primary/25 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-primary/15 bg-surface px-6 py-4">
              <div>
                <h3
                  id={`skill-apply-title-${item.id}`}
                  className="font-heading text-lg font-bold text-dark sm:text-xl"
                >
                  {actionLabel}
                </h3>
                <p className="mt-0.5 text-xs text-dark/70">{item.title}</p>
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
              {applied ? (
                <div className="space-y-5">
                  <div
                    role="status"
                    className="flex items-start gap-3.5 rounded-xl border border-primary/30 bg-light/45 p-4 text-dark"
                  >
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <div className="text-sm">
                      <p className="font-semibold text-dark">Müraciətiniz göndərildi</p>
                      <p className="mt-1 text-dark/80">
                        Sorğunuz elan müəllifinə çatdırıldı. Cavab verildikdə bildiriş alacaqsınız.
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
                <form onSubmit={handleApplySubmit} noValidate className="space-y-4">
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

                  <div>
                    <label className="block text-sm font-medium text-dark">
                      Ad və soyad *
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      value={applyForm.fullName}
                      onChange={handleApplyChange}
                      placeholder="Məsələn: Fatimə Məmmədova"
                      className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-dark placeholder:text-dark/40 focus:ring-2 focus:outline-none ${
                        errors.fullName
                          ? 'border-red-500 focus:ring-red-200'
                          : 'border-primary/30 focus:border-primary focus:ring-primary/25'
                      }`}
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-dark">
                      E-poçt ünvanı *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={applyForm.email}
                      onChange={handleApplyChange}
                      placeholder="numune@qu.edu.az"
                      className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-dark placeholder:text-dark/40 focus:ring-2 focus:outline-none ${
                        errors.email
                          ? 'border-red-500 focus:ring-red-200'
                          : 'border-primary/30 focus:border-primary focus:ring-primary/25'
                      }`}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-dark">
                      Fakültə və ixtisas *
                    </label>
                    <input
                      type="text"
                      name="facultyMajor"
                      value={applyForm.facultyMajor}
                      onChange={handleApplyChange}
                      placeholder="Məsələn: İnformasiya texnologiyaları fakültəsi, Kompüter elmləri"
                      className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-dark placeholder:text-dark/40 focus:ring-2 focus:outline-none ${
                        errors.facultyMajor
                          ? 'border-red-500 focus:ring-red-200'
                          : 'border-primary/30 focus:border-primary focus:ring-primary/25'
                      }`}
                    />
                    {errors.facultyMajor && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.facultyMajor}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-dark">
                      Əlavə qeyd (istəyə bağlı)
                    </label>
                    <textarea
                      rows={3}
                      name="note"
                      value={applyForm.note}
                      onChange={handleApplyChange}
                      placeholder="Təcrübəniz, bacarıqlarınız və ya təşkilatçılara çatdırmaq istədiyiniz qeydləri yazın..."
                      className="mt-1.5 block w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark placeholder:text-dark/40 focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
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
                      Təsdiqlə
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

export default SkillCard
