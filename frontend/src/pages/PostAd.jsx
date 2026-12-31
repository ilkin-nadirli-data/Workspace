import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertCircle, Calendar, CheckCircle2, Layers, LogIn } from 'lucide-react'
import {
  eventCategories,
  projectCategories,
  skillCategories,
  uiMessages,
} from '../data/mockData'
import { useAuth } from '../context/useAuth'
import { createEventProposal, createSkill } from '../services/api'

const workFormats = ['Hibrid', 'Əyani', 'Onlayn']
const buttonTextByType = {
  Bacarıq: 'Müraciət et',
  Komanda: 'Komandaya qoşul',
  Layihə: 'Layihəyə qoşul',
}
const listingTypes = ['Bacarıq', 'Komanda', 'Layihə']

function PostAd() {
  const { user, isAuthenticated, loadingAuth, logout } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const initialMode =
    searchParams.get('type') === 'event' ? 'event' : 'skill'
  const [postMode, setPostMode] = useState(initialMode) // 'skill' | 'event'

  // Skill form state
  const [formData, setFormData] = useState(() => ({
    title: '',
    listingType: listingTypes[0],
    category: skillCategories[0]?.name || 'Dizayn',
    description: '',
    required_skills: '',
    work_format: workFormats[0],
    location: 'Qarabağ Universiteti, Xankəndi',
    commitment: '',
    price: 'Razılaşma yolu ilə',
    contact_info: user?.email || '',
  }))
  const [contactTouched, setContactTouched] = useState(false)

  // Event proposal form state
  const [eventData, setEventData] = useState(() => ({
    title: '',
    category: eventCategories[0]?.name || 'Hakaton',
    description: '',
    date: '',
    start_time: '10:00',
    end_time: '16:00',
    format: 'Əyani',
    location: 'Qarabağ Universiteti, Xankəndi',
    organizer: user?.full_name || '',
    image_url: '',
  }))
  const [organizerTouched, setOrganizerTouched] = useState(false)

  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [createdListing, setCreatedListing] = useState(null)
  const [createdEventProposal, setCreatedEventProposal] = useState(null)

  const effectiveContactInfo =
    contactTouched || formData.contact_info
      ? formData.contact_info
      : user?.email || ''

  const effectiveOrganizer =
    organizerTouched || eventData.organizer
      ? eventData.organizer
      : user?.full_name || ''

  const switchMode = (mode) => {
    setPostMode(mode)
    setErrors({})
    setServerError('')
    setCreatedListing(null)
    setCreatedEventProposal(null)
    if (mode === 'event') {
      setSearchParams({ type: 'event' }, { replace: true })
    } else {
      searchParams.delete('type')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const validateSkill = (values) => {
    const nextErrors = {}
    if (!values.title.trim() || values.title.trim().length < 3) {
      nextErrors.title = 'Elanın adı ən azı 3 simvoldan ibarət olmalıdır.'
    }
    if (!values.category) {
      nextErrors.category = 'Kateqoriya seçilməlidir.'
    }
    if (!values.description.trim() || values.description.trim().length < 5) {
      nextErrors.description = 'Təsvir ən azı 5 simvoldan ibarət olmalıdır.'
    }
    if (!values.required_skills.trim()) {
      nextErrors.required_skills =
        'Ən azı bir tələb olunan bacarıq qeyd edilməlidir.'
    }
    if (!values.contact_info.trim() || values.contact_info.trim().length < 3) {
      nextErrors.contact_info = 'Əlaqə məlumatı daxil edilməlidir.'
    }
    return nextErrors
  }

  const validateEvent = (values) => {
    const nextErrors = {}
    if (!values.title.trim() || values.title.trim().length < 3) {
      nextErrors.title = 'Tədbirin adı ən azı 3 simvoldan ibarət olmalıdır.'
    }
    if (!values.category) {
      nextErrors.category = 'Kateqoriya seçilməlidir.'
    }
    if (!values.description.trim() || values.description.trim().length < 5) {
      nextErrors.description = 'Təsvir ən azı 5 simvoldan ibarət olmalıdır.'
    }
    if (!values.date.trim()) {
      nextErrors.date = 'Tədbirin tarixi seçilməlidir.'
    }
    if (!values.location.trim() || values.location.trim().length < 2) {
      nextErrors.location = 'Məkan qeyd edilməlidir.'
    }
    if (!values.organizer.trim() || values.organizer.trim().length < 2) {
      nextErrors.organizer = 'Təşkilatçı qeyd edilməlidir.'
    }
    return nextErrors
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    if (name === 'contact_info') setContactTouched(true)
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
    if (serverError) setServerError('')
  }

  const handleEventChange = (e) => {
    const { name, value } = e.target
    if (name === 'organizer') setOrganizerTouched(true)
    setEventData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
    if (serverError) setServerError('')
  }

  const handleReset = () => {
    setFormData({
      title: '',
      listingType: listingTypes[0],
      category: skillCategories[0]?.name || 'Dizayn',
      description: '',
      required_skills: '',
      work_format: workFormats[0],
      location: 'Qarabağ Universiteti, Xankəndi',
      commitment: '',
      price: 'Razılaşma yolu ilə',
      contact_info: user?.email || '',
    })
    setEventData({
      title: '',
      category: eventCategories[0]?.name || 'Hakaton',
      description: '',
      date: '',
      start_time: '10:00',
      end_time: '16:00',
      format: 'Əyani',
      location: 'Qarabağ Universiteti, Xankəndi',
      organizer: user?.full_name || '',
      image_url: '',
    })
    setContactTouched(false)
    setOrganizerTouched(false)
    setErrors({})
    setServerError('')
    setCreatedListing(null)
    setCreatedEventProposal(null)
  }

  const handleSubmitSkill = async (e) => {
    e.preventDefault()
    setServerError('')
    const submissionValues = {
      ...formData,
      contact_info: effectiveContactInfo,
    }
    const validationErrors = validateSkill(submissionValues)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    const parsedSkills = submissionValues.required_skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    setErrors({})
    setSubmitting(true)
    try {
      const created = await createSkill({
        title: submissionValues.title.trim(),
        description: submissionValues.description.trim(),
        category: submissionValues.category,
        required_skills: parsedSkills,
        work_format: submissionValues.work_format,
        location: submissionValues.location.trim() || null,
        commitment: submissionValues.commitment.trim() || null,
        button_text:
          buttonTextByType[submissionValues.listingType] || 'Müraciət et',
        price: submissionValues.price.trim() || 'Razılaşma yolu ilə',
        contact_info: submissionValues.contact_info.trim(),
      })
      setCreatedListing(created)
    } catch (err) {
      if (err?.status === 401) {
        logout()
      } else {
        setServerError(err.message || uiMessages.error.submission.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmitEventProposal = async (e) => {
    e.preventDefault()
    setServerError('')
    const submissionValues = {
      ...eventData,
      organizer: effectiveOrganizer,
    }
    const validationErrors = validateEvent(submissionValues)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setErrors({})
    setSubmitting(true)
    try {
      const created = await createEventProposal({
        title: submissionValues.title.trim(),
        description: submissionValues.description.trim(),
        category: submissionValues.category,
        date: submissionValues.date.trim(),
        start_time: submissionValues.start_time.trim() || null,
        end_time: submissionValues.end_time.trim() || null,
        format: submissionValues.format || 'Əyani',
        location: submissionValues.location.trim(),
        organizer: submissionValues.organizer.trim(),
        image_url: submissionValues.image_url.trim() || null,
      })
      setCreatedEventProposal(created)
    } catch (err) {
      if (err?.status === 401) {
        logout()
      } else {
        setServerError(err.message || uiMessages.error.submission.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = (hasError) =>
    `mt-2 block w-full rounded-xl border bg-white px-4 py-3 text-sm text-dark placeholder:text-dark/40 transition focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
        : 'border-primary/35 focus:border-primary focus:ring-primary/25'
    }`

  if (loadingAuth) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-dark/70">
        Məlumatlar yoxlanılır...
      </section>
    )
  }

  if (!isAuthenticated) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[540px] rounded-2xl border border-primary/25 bg-white p-8 text-center shadow-2xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-light/70 text-primary">
            <LogIn className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-heading text-2xl font-bold text-dark">
            Hesaba daxil olun
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-dark/75">
            FİFSSPACE platformasında elan yerləşdirmək və ya tədbir təklif etmək üçün əvvəlcə universitet hesabınızla sistemə daxil olmalısınız.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/login"
              state={{ from: '/post' }}
              className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-dark"
            >
              Daxil ol
            </Link>
            <Link
              to="/register"
              className="rounded-xl border border-primary/30 bg-white px-6 py-3 text-sm font-semibold text-dark transition-colors hover:bg-surface"
            >
              Qeydiyyatdan keç
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const hasValidationErrors = Object.values(errors).some(Boolean)

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-[640px]">
        <h1 className="font-heading text-3xl font-bold text-dark sm:text-4xl">
          {postMode === 'event' ? 'Tədbir təklif et' : 'Yeni elan yarat'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-dark/75 sm:text-base">
          {postMode === 'event'
            ? 'Universitet tədbiri təklifinizi göndərin — admin təsdiqindən sonra Tədbirlər bölməsində yayımlanacaq.'
            : 'Elanın növünü seçin, tələb olunan bacarıqları qeyd edin və tələbələrin sizə müraciət etməsinə şərait yaradın.'}
        </p>

        {/* Mode Switcher */}
        <div className="mt-5 inline-flex rounded-xl border border-primary/25 bg-surface p-1">
          <button
            type="button"
            onClick={() => switchMode('skill')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              postMode === 'skill'
                ? 'bg-primary text-white shadow-2xs'
                : 'text-dark hover:bg-white'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Bacarıq / Layihə elanı</span>
          </button>
          <button
            type="button"
            onClick={() => switchMode('event')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              postMode === 'event'
                ? 'bg-primary text-white shadow-2xs'
                : 'text-dark hover:bg-white'
            }`}
          >
            <Calendar className="h-4 w-4" />
            <span>Tədbir təklif et</span>
          </button>
        </div>
      </div>

      <div className="mx-auto mt-6 w-full max-w-[640px] rounded-2xl border border-primary/20 bg-white p-6 shadow-2xs sm:p-10">
        {postMode === 'skill' ? (
          createdListing ? (
            <div
              role="status"
              className="rounded-2xl border border-primary/35 bg-light/45 p-6 text-dark"
            >
              <div className="flex items-start gap-3.5">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
                <div className="flex-1">
                  <h2 className="font-heading text-xl font-bold text-dark">
                    {uiMessages.success.listing_created.title}
                  </h2>
                  <p className="mt-1 text-sm text-dark/80">
                    {uiMessages.success.listing_created.message}
                  </p>

                  <div className="mt-4 rounded-xl border border-primary/15 bg-white p-4 text-sm">
                    <p className="font-semibold text-dark">{createdListing.title}</p>
                    <p className="mt-1 text-xs text-primary">
                      {createdListing.category}
                      {createdListing.work_format ? ` · ${createdListing.work_format}` : ''}
                      {createdListing.location ? ` · ${createdListing.location}` : ''}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      to="/skills"
                      className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
                    >
                      Elanlara bax
                    </Link>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="cursor-pointer rounded-xl border border-primary/30 bg-white px-5 py-2.5 text-sm font-semibold text-dark transition-colors hover:bg-surface"
                    >
                      Yeni elan yarat
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitSkill} noValidate className="space-y-5">
              <p className="text-xs text-dark/70">
                Ulduz (*) ilə işarələnmiş xanaların doldurulması məcburidir.
              </p>

              {serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <div className="text-sm">
                    <p className="font-semibold">{uiMessages.error.submission.title}</p>
                    <p className="mt-0.5 text-xs text-red-800">{serverError}</p>
                  </div>
                </div>
              )}

              {hasValidationErrors && !serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <div className="text-sm">
                    <p className="font-semibold">
                      {uiMessages.error.required_fields.title}
                    </p>
                    <p className="mt-0.5 text-xs text-red-800">
                      {uiMessages.error.required_fields.message}
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="adTitle" className="block text-sm font-medium text-dark">
                  Elanın adı *
                </label>
                <input
                  id="adTitle"
                  name="title"
                  type="text"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Məsələn: Tələbə layihəsi üçün UI/UX dizayner axtarılır"
                  className={inputClass(Boolean(errors.title))}
                />
                {errors.title && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{errors.title}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="adType" className="block text-sm font-medium text-dark">
                    Elan növü *
                  </label>
                  <select
                    id="adType"
                    name="listingType"
                    value={formData.listingType}
                    onChange={handleChange}
                    className={inputClass(false)}
                  >
                    {listingTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="adCategory" className="block text-sm font-medium text-dark">
                    Kateqoriya *
                  </label>
                  <select
                    id="adCategory"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className={inputClass(Boolean(errors.category))}
                  >
                    <optgroup label="Bacarıq kateqoriyaları">
                      {skillCategories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Layihə və komanda istiqamətləri">
                      {projectCategories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  {errors.category && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">{errors.category}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="adDescription" className="block text-sm font-medium text-dark">
                  Təsvir *
                </label>
                <textarea
                  id="adDescription"
                  name="description"
                  rows={4}
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Layihənin məqsədini, gözləntiləri və əməkdaşlıq detallarını qısa izah edin..."
                  className={inputClass(Boolean(errors.description))}
                />
                {errors.description && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{errors.description}</p>
                )}
              </div>

              <div>
                <label htmlFor="adReqSkills" className="block text-sm font-medium text-dark">
                  Tələb olunan bacarıqlar * <span className="font-normal text-dark/55">(vergüllə ayırın)</span>
                </label>
                <input
                  id="adReqSkills"
                  name="required_skills"
                  type="text"
                  value={formData.required_skills}
                  onChange={handleChange}
                  placeholder="Məsələn: Figma, UI/UX dizayn, Wireframing, Komanda işi"
                  className={inputClass(Boolean(errors.required_skills))}
                />
                {errors.required_skills && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {errors.required_skills}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="adWorkFormat" className="block text-sm font-medium text-dark">
                    İş formatı
                  </label>
                  <select
                    id="adWorkFormat"
                    name="work_format"
                    value={formData.work_format}
                    onChange={handleChange}
                    className={inputClass(false)}
                  >
                    {workFormats.map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {fmt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="adLocation" className="block text-sm font-medium text-dark">
                    Məkan
                  </label>
                  <input
                    id="adLocation"
                    name="location"
                    type="text"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="Qarabağ Universiteti, Xankəndi"
                    className={inputClass(false)}
                  />
                </div>

                <div>
                  <label htmlFor="adCommitment" className="block text-sm font-medium text-dark">
                    Vaxt bölgüsü
                  </label>
                  <input
                    id="adCommitment"
                    name="commitment"
                    type="text"
                    value={formData.commitment}
                    onChange={handleChange}
                    placeholder="Həftədə 4-6 saat"
                    className={inputClass(false)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="adPrice" className="block text-sm font-medium text-dark">
                    Ödəniş / Əməkdaşlıq şərti
                  </label>
                  <input
                    id="adPrice"
                    name="price"
                    type="text"
                    value={formData.price}
                    onChange={handleChange}
                    placeholder="Razılaşma yolu ilə / Ödənişsiz"
                    className={inputClass(false)}
                  />
                </div>

                <div>
                  <label htmlFor="adContact" className="block text-sm font-medium text-dark">
                    Əlaqə məlumatı *
                  </label>
                  <input
                    id="adContact"
                    name="contact_info"
                    type="text"
                    value={effectiveContactInfo}
                    onChange={handleChange}
                    placeholder="numune@qu.edu.az və ya Telegram"
                    className={inputClass(Boolean(errors.contact_info))}
                  />
                  {errors.contact_info && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">
                      {errors.contact_info}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-w-[200px] cursor-pointer items-center justify-center rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-dark focus:ring-2 focus:ring-primary/40 focus:outline-none disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {submitting ? 'Dərc olunur...' : 'Elan yerləşdir'}
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="cursor-pointer rounded-xl border border-primary/30 bg-white px-5 py-3.5 text-sm font-semibold text-dark transition-colors hover:bg-surface"
                >
                  Təmizlə
                </button>
              </div>
            </form>
          )
        ) : createdEventProposal ? (
          <div
            role="status"
            className="rounded-2xl border border-primary/35 bg-light/45 p-6 text-dark"
          >
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
              <div className="flex-1">
                <h2 className="font-heading text-xl font-bold text-dark">
                  {createdEventProposal.status === 'approved'
                    ? 'Tədbir dərc olundu'
                    : 'Tədbir təklifiniz göndərildi'}
                </h2>
                <p className="mt-1 text-sm text-dark/80">
                  {createdEventProposal.status === 'approved'
                    ? 'Tədbir birbaşa Tədbirlər bölməsində yayımlandı.'
                    : 'Tədbir təklifiniz adminlərə göndərildi. Təsdiqləndikdən sonra siyahıda görünəcək.'}
                </p>

                <div className="mt-4 rounded-xl border border-primary/15 bg-white p-4 text-sm">
                  <p className="font-semibold text-dark">
                    {createdEventProposal.title}
                  </p>
                  <p className="mt-1 text-xs text-primary">
                    {createdEventProposal.category} · {createdEventProposal.date} ·{' '}
                    {createdEventProposal.location}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    to="/profile?tab=events"
                    className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
                  >
                    Profilimdə izlə
                  </Link>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="cursor-pointer rounded-xl border border-primary/30 bg-white px-5 py-2.5 text-sm font-semibold text-dark transition-colors hover:bg-surface"
                  >
                    Yeni tədbir təklif et
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmitEventProposal}
            noValidate
            className="space-y-5"
          >
            <p className="text-xs text-dark/70">
              Ulduz (*) ilə işarələnmiş xanaların doldurulması məcburidir.
            </p>

            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div className="text-sm">
                  <p className="font-semibold">{uiMessages.error.submission.title}</p>
                  <p className="mt-0.5 text-xs text-red-800">{serverError}</p>
                </div>
              </div>
            )}

            {hasValidationErrors && !serverError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div className="text-sm">
                  <p className="font-semibold">
                    {uiMessages.error.required_fields.title}
                  </p>
                  <p className="mt-0.5 text-xs text-red-800">
                    {uiMessages.error.required_fields.message}
                  </p>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="evTitle" className="block text-sm font-medium text-dark">
                Tədbirin adı *
              </label>
              <input
                id="evTitle"
                name="title"
                type="text"
                value={eventData.title}
                onChange={handleEventChange}
                placeholder="Məsələn: Qarabağ Universiteti Tələbə Hakatonu"
                className={inputClass(Boolean(errors.title))}
              />
              {errors.title && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.title}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="evCategory" className="block text-sm font-medium text-dark">
                  Kateqoriya *
                </label>
                <select
                  id="evCategory"
                  name="category"
                  value={eventData.category}
                  onChange={handleEventChange}
                  className={inputClass(Boolean(errors.category))}
                >
                  {eventCategories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="evFormat" className="block text-sm font-medium text-dark">
                  Keçirilmə formatı
                </label>
                <select
                  id="evFormat"
                  name="format"
                  value={eventData.format}
                  onChange={handleEventChange}
                  className={inputClass(false)}
                >
                  <option value="Əyani">Əyani</option>
                  <option value="Onlayn">Onlayn</option>
                  <option value="Hibrid">Hibrid</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="evDesc" className="block text-sm font-medium text-dark">
                Təsvir *
              </label>
              <textarea
                id="evDesc"
                name="description"
                rows={4}
                value={eventData.description}
                onChange={handleEventChange}
                placeholder="Tədbirin mövzusu, gündəliyi və iştirak şərtlərini qeyd edin..."
                className={inputClass(Boolean(errors.description))}
              />
              {errors.description && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="evDate" className="block text-sm font-medium text-dark">
                  Tarix *
                </label>
                <input
                  id="evDate"
                  name="date"
                  type="date"
                  value={eventData.date}
                  onChange={handleEventChange}
                  className={inputClass(Boolean(errors.date))}
                />
                {errors.date && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{errors.date}</p>
                )}
              </div>

              <div>
                <label htmlFor="evStart" className="block text-sm font-medium text-dark">
                  Başlama saatı
                </label>
                <input
                  id="evStart"
                  name="start_time"
                  type="text"
                  value={eventData.start_time}
                  onChange={handleEventChange}
                  placeholder="10:00"
                  className={inputClass(false)}
                />
              </div>

              <div>
                <label htmlFor="evEnd" className="block text-sm font-medium text-dark">
                  Bitmə saatı
                </label>
                <input
                  id="evEnd"
                  name="end_time"
                  type="text"
                  value={eventData.end_time}
                  onChange={handleEventChange}
                  placeholder="16:00"
                  className={inputClass(false)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="evLoc" className="block text-sm font-medium text-dark">
                  Məkan *
                </label>
                <input
                  id="evLoc"
                  name="location"
                  type="text"
                  value={eventData.location}
                  onChange={handleEventChange}
                  placeholder="Qarabağ Universiteti, Xankəndi"
                  className={inputClass(Boolean(errors.location))}
                />
                {errors.location && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {errors.location}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="evOrg" className="block text-sm font-medium text-dark">
                  Təşkilatçı *
                </label>
                <input
                  id="evOrg"
                  name="organizer"
                  type="text"
                  value={effectiveOrganizer}
                  onChange={handleEventChange}
                  placeholder="Klub və ya təşəbbüs qrupu"
                  className={inputClass(Boolean(errors.organizer))}
                />
                {errors.organizer && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {errors.organizer}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="evImg" className="block text-sm font-medium text-dark">
                Şəkil URL (istəyə bağlı)
              </label>
              <input
                id="evImg"
                name="image_url"
                type="url"
                value={eventData.image_url}
                onChange={handleEventChange}
                placeholder="https://..."
                className={inputClass(false)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-3">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-w-[200px] cursor-pointer items-center justify-center rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-dark focus:ring-2 focus:ring-primary/40 focus:outline-none disabled:cursor-not-allowed disabled:opacity-65"
              >
                {submitting ? 'Göndərilir...' : 'Tədbir təklif et'}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="cursor-pointer rounded-xl border border-primary/30 bg-white px-5 py-3.5 text-sm font-semibold text-dark transition-colors hover:bg-surface"
              >
                Təmizlə
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}

export default PostAd
