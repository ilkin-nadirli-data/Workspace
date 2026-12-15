import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, LogIn } from 'lucide-react'
import { categories } from '../data/mockData'
import { useAuth } from '../context/useAuth'
import { createSkill } from '../services/api'

const listingTypes = ['Layihə', 'Komanda', 'Bacarıq']

function PostAd() {
  const { user, isAuthenticated, loadingAuth, logout } = useAuth()
  const navigate = useNavigate()

  const [formData, setFormData] = useState(() => ({
    title: '',
    listingType: listingTypes[0],
    category: categories[1]?.name || 'Startap layihələri',
    description: '',
    price: 'Razılaşma yolu ilə',
    contact_info: user?.email || '',
  }))
  const [contactTouched, setContactTouched] = useState(false)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const effectiveContactInfo =
    contactTouched || formData.contact_info ? formData.contact_info : user?.email || ''

  const validate = (values) => {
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

    if (!values.contact_info.trim() || values.contact_info.trim().length < 3) {
      nextErrors.contact_info = 'Əlaqə məlumatı daxil edilməlidir.'
    }

    return nextErrors
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    if (name === 'contact_info') {
      setContactTouched(true)
    }
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (serverError) {
      setServerError('')
    }
  }

  const handleReset = () => {
    setFormData({
      title: '',
      listingType: listingTypes[0],
      category: categories[1]?.name || 'Startap layihələri',
      description: '',
      price: 'Razılaşma yolu ilə',
      contact_info: user?.email || '',
    })
    setContactTouched(false)
    setErrors({})
    setServerError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    const submissionValues = {
      ...formData,
      contact_info: effectiveContactInfo,
    }
    const validationErrors = validate(submissionValues)

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setErrors({})
    setSubmitting(true)
    try {
      await createSkill({
        title: submissionValues.title.trim(),
        description: submissionValues.description.trim(),
        category: submissionValues.category,
        price: submissionValues.price.trim() || 'Razılaşma yolu ilə',
        contact_info: submissionValues.contact_info.trim(),
      })
      navigate('/skills')
    } catch (err) {
      if (err?.status === 401) {
        logout()
      } else {
        setServerError(err.message || 'Elanı dərc etmək mümkün olmadı.')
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
            Yeni bacarıq, komanda və ya layihə elanı yerləşdirmək üçün əvvəlcə universitet hesabınızla sistemə daxil olmalısınız.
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
          Yeni elan yarat
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-dark/75 sm:text-base">
          Elanın növünü seçin, tələb olunan bacarıqları qeyd edin və tələbələrin sizə müraciət etməsinə şərait yaradın.
        </p>
      </div>

      <div className="mx-auto mt-7 w-full max-w-[640px] rounded-2xl border border-primary/20 bg-white p-6 shadow-2xs sm:p-10">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
                <p className="font-semibold">Məlumatlar göndərilmədi</p>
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
                <p className="font-semibold">Məcburi xanalar doldurulmayıb</p>
                <p className="mt-0.5 text-xs text-red-800">
                  Davam etmək üçün qırmızı ilə işarələnmiş bütün tələb olunan sahələri doldurun.
                </p>
              </div>
            </div>
          )}

          {/* Elanın adı * */}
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
              placeholder='Məsələn: "EcoTrack" — Startap komandasına dizayner axtarılır'
              className={inputClass(Boolean(errors.title))}
            />
            {errors.title && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{errors.title}</p>
            )}
          </div>

          {/* Elan növü * & Kateqoriya * */}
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
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.category}</p>
              )}
            </div>
          </div>

          {/* Təsvir * */}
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
              placeholder="Layihənin məqsədini, tələb olunan bacarıqları və əməkdaşlıq şərtlərini qısa izah edin..."
              className={inputClass(Boolean(errors.description))}
            />
            {errors.description && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{errors.description}</p>
            )}
          </div>

          {/* Qiymət / Şərt & Əlaqə məlumatı * */}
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

          {/* Action Buttons */}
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
      </div>
    </section>
  )
}

export default PostAd
