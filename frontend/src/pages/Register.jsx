import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { uiMessages } from '../data/mockData'
import { useAuth } from '../context/useAuth'

const initialForm = {
  fullName: '',
  facultyMajor: '',
  email: '',
  password: '',
  confirmPassword: '',
}

function isValidQuEmail(value) {
  return /^[^\s@]+@qu\.edu\.az$/i.test(value.trim())
}

function Register() {
  const [formData, setFormData] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { register } = useAuth()
  const navigate = useNavigate()

  const validate = (values) => {
    const nextErrors = {}

    if (!values.fullName.trim()) {
      nextErrors.fullName = 'Ad və soyad daxil edilməlidir.'
    }

    if (!values.facultyMajor.trim()) {
      nextErrors.facultyMajor = 'Fakültə və ixtisas daxil edilməlidir.'
    }

    if (!values.email.trim()) {
      nextErrors.email = 'E-poçt ünvanı daxil edilməlidir.'
    } else if (!isValidQuEmail(values.email)) {
      nextErrors.email = 'Yalnız @qu.edu.az universitet e-poçtu ilə qeydiyyat mümkündür.'
    }

    if (!values.password) {
      nextErrors.password = 'Şifrə daxil edilməlidir.'
    } else if (values.password.length < 6) {
      nextErrors.password = 'Şifrə ən azı 6 simvoldan ibarət olmalıdır.'
    }

    if (!values.confirmPassword) {
      nextErrors.confirmPassword = 'Şifrə təsdiqi daxil edilməlidir.'
    } else if (values.confirmPassword !== values.password) {
      nextErrors.confirmPassword = 'Daxil edilən şifrələr uyğun gəlmir.'
    }

    return nextErrors
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (serverError) {
      setServerError('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    const validationErrors = validate(formData)

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setErrors({})
    setSubmitting(true)
    try {
      await register({
        full_name: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        faculty: formData.facultyMajor.trim(),
      })
      navigate('/', { replace: true })
    } catch (err) {
      setServerError(
        err.message || 'Qeydiyyat zamanı xəta baş verdi. Məlumatları yoxlayın.'
      )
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

  const hasValidationErrors = Object.values(errors).some(Boolean)

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto w-full max-w-[640px] rounded-2xl border border-primary/20 bg-white p-6 shadow-2xs sm:p-10">
        {/* Header */}
        <div>
          <h1 className="font-heading text-2xl font-bold text-dark sm:text-3xl">
            Yeni hesab yaradın
          </h1>
          <p className="mt-2 text-sm text-dark/75">
            FİFSSPACE platformasına qoşulmaq üçün məlumatlarınızı daxil edin. Ulduz (*) ilə işarələnmiş xanaların doldurulması məcburidir.
          </p>
        </div>

        {/* Backend Error Banner */}
        {serverError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="text-sm">
              <p className="font-semibold">Qeydiyyat tamamlanmadı</p>
              <p className="mt-0.5 text-xs text-red-800">{serverError}</p>
            </div>
          </div>
        )}

        {/* Client Error Summary Banner */}
        {hasValidationErrors && !serverError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="text-sm">
              <p className="font-semibold">
                {errors.email && formData.email.trim()
                  ? uiMessages.error.invalid_email.title
                  : uiMessages.error.required_fields.title}
              </p>
              <p className="mt-0.5 text-xs text-red-800">
                {uiMessages.error.required_fields.message}
              </p>
            </div>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
          {/* Ad və soyad */}
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-dark">
              Ad və soyad *
            </label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              value={formData.fullName}
              onChange={handleChange}
              placeholder="Məsələn: Fatimə Məmmədova"
              className={inputClass(Boolean(errors.fullName))}
            />
            {errors.fullName && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{errors.fullName}</p>
            )}
          </div>

          {/* Fakültə və ixtisas */}
          <div>
            <label htmlFor="facultyMajor" className="block text-sm font-medium text-dark">
              Fakültə və ixtisas *
            </label>
            <input
              id="facultyMajor"
              name="facultyMajor"
              type="text"
              value={formData.facultyMajor}
              onChange={handleChange}
              placeholder="Məsələn: İnformasiya texnologiyaları fakültəsi, Kompüter elmləri"
              className={inputClass(Boolean(errors.facultyMajor))}
            />
            {errors.facultyMajor && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{errors.facultyMajor}</p>
            )}
          </div>

          {/* Universitet e-poçtu */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-dark">
              Universitet e-poçtu *
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="numune@qu.edu.az"
              className={inputClass(Boolean(errors.email))}
            />
            {errors.email && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{errors.email}</p>
            )}
          </div>

          {/* Şifrə */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-dark">
              Şifrə *
            </label>
            <input
              id="password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Ən azı 6 simvol daxil edin"
              className={inputClass(Boolean(errors.password))}
            />
            {errors.password && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{errors.password}</p>
            )}
          </div>

          {/* Şifrəni təsdiqlə */}
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-dark">
              Şifrəni təsdiqlə *
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Şifrəni yenidən daxil edin"
              className={inputClass(Boolean(errors.confirmPassword))}
            />
            {errors.confirmPassword && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-w-[220px] cursor-pointer items-center justify-center rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-dark focus:ring-2 focus:ring-primary/40 focus:outline-none disabled:cursor-not-allowed disabled:opacity-65"
            >
              {submitting ? 'Qeydiyyat aparılır...' : 'Qeydiyyatdan keç'}
            </button>
          </div>
        </form>

        <p className="mt-7 border-t border-primary/10 pt-5 text-sm text-dark/80">
          Artıq hesabınız var?{' '}
          <Link
            to="/login"
            className="font-semibold text-primary underline-offset-4 hover:text-dark hover:underline"
          >
            Daxil ol
          </Link>
        </p>
      </div>
    </section>
  )
}

export default Register
