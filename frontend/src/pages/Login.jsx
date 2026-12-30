import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, Info } from 'lucide-react'
import { uiMessages } from '../data/mockData'
import { useAuth } from '../context/useAuth'

const initialForm = {
  email: '',
  password: '',
}

function isValidQuEmail(value) {
  return /^[^\s@]+@qu\.edu\.az$/i.test(value.trim())
}

function Login() {
  const [formData, setFormData] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [forgotPasswordNotice, setForgotPasswordNotice] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || '/'

  const validate = (values) => {
    const nextErrors = {}
    const trimmedIdentifier = values.email.trim()

    if (!trimmedIdentifier) {
      nextErrors.email = 'E-poçt ünvanı daxil edilməlidir.'
    } else if (trimmedIdentifier.includes('@') && !isValidQuEmail(trimmedIdentifier)) {
      nextErrors.email =
        'Yalnız @qu.edu.az universitet e-poçtu ilə giriş mümkündür (məsələn: numune@qu.edu.az).'
    }

    if (!values.password) {
      nextErrors.password = 'Şifrə daxil edilməlidir.'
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
      const rawIdentifier = formData.email.trim()
      const loginPayload = {
        email: rawIdentifier.includes('@')
          ? rawIdentifier.toLowerCase()
          : rawIdentifier,
        password: formData.password,
      }
      const data = await login(loginPayload)

      if (data?.user?.is_admin) {
        const target = location.state?.from || '/admin'
        navigate(target, { replace: true })
      } else {
        navigate(redirectTo, { replace: true })
      }
    } catch (err) {
      setServerError(
        err.message || 'E-poçt ünvanı və ya şifrə yanlışdır.'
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
            Hesaba daxil olun
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-dark/75">
            FİFSSPACE platformasının imkanlarından istifadə etmək üçün universitet e-poçtu və ya hesab məlumatlarınızla daxil olun.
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
              <p className="font-semibold">Giriş tamamlanmadı</p>
              <p className="mt-0.5 text-xs text-red-800">{serverError}</p>
            </div>
          </div>
        )}

        {/* Client Validation Error Banner */}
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

        {/* Forgot Password Helper */}
        {forgotPasswordNotice && (
          <div
            role="status"
            className="mt-6 flex items-start gap-3 rounded-xl border border-primary/25 bg-surface p-4 text-dark"
          >
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="text-sm">
              <p className="font-semibold">Şifrənin bərpası</p>
              <p className="mt-0.5 text-xs leading-relaxed text-dark/75">
                Şifrənizi sıfırlamaq üçün universitet İT dəstək xidmətinə müraciət edin və ya qeydiyyatdan keçdiyiniz @qu.edu.az e-poçt ünvanını yoxlayın.
              </p>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
          <div>
            <label htmlFor="loginEmail" className="block text-sm font-medium text-dark">
              E-poçt ünvanı *
            </label>
            <input
              id="loginEmail"
              name="email"
              type="text"
              inputMode="email"
              autoComplete="username"
              value={formData.email}
              onChange={handleChange}
              placeholder="numune@qu.edu.az"
              className={inputClass(Boolean(errors.email))}
            />
            {errors.email && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{errors.email}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="loginPassword" className="block text-sm font-medium text-dark">
                Şifrə *
              </label>
              <button
                type="button"
                onClick={() => setForgotPasswordNotice((prev) => !prev)}
                className="cursor-pointer text-xs font-semibold text-primary hover:text-dark hover:underline"
              >
                Şifrəni unutmusunuz?
              </button>
            </div>
            <input
              id="loginPassword"
              name="password"
              type="password"
              autoComplete="current-password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Şifrənizi daxil edin"
              className={inputClass(Boolean(errors.password))}
            />
            {errors.password && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{errors.password}</p>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-w-[200px] cursor-pointer items-center justify-center rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-dark focus:ring-2 focus:ring-primary/40 focus:outline-none disabled:cursor-not-allowed disabled:opacity-65"
            >
              {submitting ? 'Daxil olunur...' : 'Daxil ol'}
            </button>
          </div>
        </form>

        <p className="mt-7 border-t border-primary/10 pt-5 text-sm text-dark/80">
          Hesabınız yoxdur?{' '}
          <Link
            to="/register"
            className="font-semibold text-primary underline-offset-4 hover:text-dark hover:underline"
          >
            Qeydiyyatdan keç
          </Link>
        </p>
      </div>
    </section>
  )
}

export default Login
