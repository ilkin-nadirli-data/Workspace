import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LogIn, CheckCircle2, AlertCircle } from 'lucide-react'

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
  const [loggedInEmail, setLoggedInEmail] = useState('')

  const validate = (values) => {
    const nextErrors = {}

    if (!values.email.trim()) {
      nextErrors.email = 'Universitet e-poçtu daxil edilməlidir.'
    } else if (!isValidQuEmail(values.email)) {
      nextErrors.email = 'Yalnız @qu.edu.az universitet e-poçtu ilə giriş mümkündür.'
    }

    if (!values.password) {
      nextErrors.password = 'Şifrə daxil edilməlidir.'
    } else if (values.password.length < 6) {
      nextErrors.password = 'Şifrə ən azı 6 simvoldan ibarət olmalıdır.'
    }

    return nextErrors
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (loggedInEmail) {
      setLoggedInEmail('')
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const validationErrors = validate(formData)

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setLoggedInEmail('')
      return
    }

    setErrors({})
    setLoggedInEmail(formData.email.trim().toLowerCase())
    setFormData(initialForm)
  }

  const inputClass = (hasError) =>
    `mt-1.5 block w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-dark placeholder:text-dark/40 transition focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
        : 'border-primary/25 focus:border-primary focus:ring-primary/25'
    }`

  return (
    <section className="mx-auto flex max-w-7xl justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md rounded-2xl border border-primary/15 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-light/70 text-dark">
            <LogIn className="h-6 w-6 text-primary" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-dark sm:text-3xl">
            Hesaba Giriş
          </h1>
          <p className="mt-1.5 text-sm text-dark/70">
            Universitet e-poçtunuz və şifrənizlə Bridge hesabınıza daxil olun.
          </p>
        </div>

        {loggedInEmail && (
          <div
            role="status"
            className="mb-6 flex items-start gap-3 rounded-xl border border-primary/30 bg-light/45 p-4 text-dark"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="text-sm">
              <p className="font-semibold">Giriş uğurla tamamlandı!</p>
              <p className="mt-0.5 text-dark/80">
                <span className="font-medium">{loggedInEmail}</span> hesabı ilə platformaya daxil oldunuz.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Universitet e-poçtu */}
          <div>
            <label htmlFor="loginEmail" className="block text-sm font-medium text-dark">
              Universitet e-poçtu <span className="text-red-600">*</span>
            </label>
            <input
              id="loginEmail"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="ad.soyad@qu.edu.az"
              className={inputClass(Boolean(errors.email))}
            />
            {errors.email && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.email}</span>
              </p>
            )}
          </div>

          {/* Şifrə */}
          <div>
            <label htmlFor="loginPassword" className="block text-sm font-medium text-dark">
              Şifrə <span className="text-red-600">*</span>
            </label>
            <input
              id="loginPassword"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Şifrənizi daxil edin"
              className={inputClass(Boolean(errors.password))}
            />
            {errors.password && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.password}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            className="mt-2 w-full cursor-pointer rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-dark focus:ring-2 focus:ring-primary/40 focus:outline-none"
          >
            Daxil ol
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-dark/75">
          Hesabınız yoxdur?{' '}
          <Link
            to="/register"
            className="font-semibold text-primary underline-offset-4 hover:text-dark hover:underline"
          >
            Qeydiyyatdan keçin
          </Link>
        </p>
      </div>
    </section>
  )
}

export default Login
