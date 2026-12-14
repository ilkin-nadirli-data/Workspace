import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, AlertCircle, ImagePlus, Trash2 } from 'lucide-react'
import { categories, getCategoryName } from '../data/mockData'

const listingTypes = ['Layihə', 'Komanda', 'Bacarıq', 'Tədbir']

const initialForm = {
  title: '',
  listingType: listingTypes[0],
  categoryId: categories[0]?.id || 'hakatonlar',
  description: '',
  requiredSkills: '',
  contact: '',
  deadline: '',
}

function PostAd() {
  const [formData, setFormData] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [submittedAd, setSubmittedAd] = useState(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview)
      }
    }
  }, [imagePreview])

  const validate = (values) => {
    const nextErrors = {}

    if (!values.title.trim()) {
      nextErrors.title = 'Elanın adı daxil edilməlidir.'
    }

    if (!values.listingType) {
      nextErrors.listingType = 'Elan növü seçilməlidir.'
    }

    if (!values.categoryId) {
      nextErrors.categoryId = 'Kateqoriya seçilməlidir.'
    }

    if (!values.description.trim()) {
      nextErrors.description = 'Təsvir daxil edilməlidir.'
    }

    if (!values.requiredSkills.trim()) {
      nextErrors.requiredSkills = 'Tələb olunan bacarıqlar qeyd edilməlidir.'
    }

    if (!values.contact.trim()) {
      nextErrors.contact = 'Əlaqə məlumatı daxil edilməlidir.'
    }

    return nextErrors
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, image: 'Yalnız şəkil formatında fayl seçin.' }))
      return
    }

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview)
    }

    setErrors((prev) => ({ ...prev, image: '' }))
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleRemoveImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview)
    }
    setImageFile(null)
    setImagePreview('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleReset = () => {
    handleRemoveImage()
    setFormData(initialForm)
    setErrors({})
    setSubmittedAd(null)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const validationErrors = validate(formData)

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    const parsedSkills = formData.requiredSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    setErrors({})
    setSubmittedAd({
      title: formData.title.trim(),
      listingType: formData.listingType,
      categoryName: getCategoryName(formData.categoryId),
      description: formData.description.trim(),
      requiredSkills: parsedSkills,
      contact: formData.contact.trim(),
      deadline: formData.deadline,
      imageName: imageFile?.name || '',
    })
  }

  const inputClass = (hasError) =>
    `mt-2 block w-full rounded-xl border bg-white px-4 py-3 text-sm text-dark placeholder:text-dark/40 transition focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
        : 'border-primary/35 focus:border-primary focus:ring-primary/25'
    }`

  const hasValidationErrors = Object.values(errors).some(Boolean)

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Page Heading matching Figma (125:18) + UX Copywriting (Page 12) */}
      <div className="mx-auto max-w-[640px]">
        <h1 className="font-heading text-3xl font-bold text-dark sm:text-4xl">
          Yeni elan yarat
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-dark/75 sm:text-base">
          Elanın növünü seçin, tələb olunan bacarıqları qeyd edin və tələbələrin sizə müraciət etməsinə şərait yaradın.
        </p>
      </div>

      <div className="mx-auto mt-7 w-full max-w-[640px] rounded-2xl border border-primary/20 bg-white p-6 shadow-2xs sm:p-10">
        {submittedAd ? (
          /* Success Card (UX Copywriting Page 9 Section 6.1: "Elanınız dərc olundu") */
          <div
            role="status"
            className="rounded-2xl border border-primary/35 bg-light/45 p-6 text-dark"
          >
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
              <div className="flex-1">
                <h2 className="font-heading text-xl font-bold text-dark">
                  Elanınız dərc olundu
                </h2>
                <p className="mt-1 text-sm text-dark/80">
                  Elanınız platformada yayımlandı və digər tələbələr üçün əlçatandır.
                </p>

                <dl className="mt-5 space-y-2.5 rounded-xl border border-primary/15 bg-white p-4 text-sm">
                  <div className="flex flex-col sm:flex-row sm:gap-2">
                    <dt className="font-semibold text-dark">Elanın adı:</dt>
                    <dd className="text-dark/85">{submittedAd.title}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:gap-2">
                    <dt className="font-semibold text-dark">Elan növü:</dt>
                    <dd className="text-dark/85">{submittedAd.listingType}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:gap-2">
                    <dt className="font-semibold text-dark">Kateqoriya:</dt>
                    <dd className="text-dark/85">{submittedAd.categoryName}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:gap-2">
                    <dt className="font-semibold text-dark">Tələb olunan bacarıqlar:</dt>
                    <dd className="text-dark/85">{submittedAd.requiredSkills.join(', ')}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:gap-2">
                    <dt className="font-semibold text-dark">Əlaqə məlumatı:</dt>
                    <dd className="text-dark/85">{submittedAd.contact}</dd>
                  </div>
                  {submittedAd.deadline && (
                    <div className="flex flex-col sm:flex-row sm:gap-2">
                      <dt className="font-semibold text-dark">Son müraciət tarixi:</dt>
                      <dd className="text-dark/85">{submittedAd.deadline}</dd>
                    </div>
                  )}
                </dl>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="cursor-pointer rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
                  >
                    Elan yarat
                  </button>
                  <Link
                    to="/skills"
                    className="rounded-xl border border-primary/30 bg-white px-5 py-2.5 text-sm font-semibold text-dark transition-colors hover:bg-surface"
                  >
                    Elanlara bax
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <p className="text-xs text-dark/70">
              Ulduz (*) ilə işarələnmiş xanaların doldurulması məcburidir.
            </p>

            {/* Error Summary Banner (UX Copywriting Page 9 Section 6.2) */}
            {hasValidationErrors && (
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
                placeholder='Məsələn: Hakaton "Smart Campus 2027"'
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
                  className={inputClass(Boolean(errors.listingType))}
                >
                  {listingTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                {errors.listingType && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{errors.listingType}</p>
                )}
              </div>

              <div>
                <label htmlFor="adCategory" className="block text-sm font-medium text-dark">
                  Kateqoriya *
                </label>
                <select
                  id="adCategory"
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleChange}
                  className={inputClass(Boolean(errors.categoryId))}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{errors.categoryId}</p>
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
                placeholder="Layihənin məqsədini, axtardığınız komanda üzvlərini və ya təklif etdiyiniz bacarığı qısa izah edin..."
                className={inputClass(Boolean(errors.description))}
              />
              {errors.description && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.description}</p>
              )}
            </div>

            {/* Tələb olunan bacarıqlar * */}
            <div>
              <label htmlFor="adSkills" className="block text-sm font-medium text-dark">
                Tələb olunan bacarıqlar *
              </label>
              <input
                id="adSkills"
                name="requiredSkills"
                type="text"
                value={formData.requiredSkills}
                onChange={handleChange}
                placeholder="Məsələn: Python, UI/UX, Komanda işi"
                className={inputClass(Boolean(errors.requiredSkills))}
              />
              {errors.requiredSkills && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.requiredSkills}
                </p>
              )}
            </div>

            {/* Əlaqə məlumatı * & Son müraciət tarixi */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="adContact" className="block text-sm font-medium text-dark">
                  Əlaqə məlumatı *
                </label>
                <input
                  id="adContact"
                  name="contact"
                  type="text"
                  value={formData.contact}
                  onChange={handleChange}
                  placeholder="numune@qu.edu.az və ya +994 XX XXX XX XX"
                  className={inputClass(Boolean(errors.contact))}
                />
                {errors.contact && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{errors.contact}</p>
                )}
              </div>

              <div>
                <label htmlFor="adDeadline" className="block text-sm font-medium text-dark">
                  Son müraciət tarixi
                </label>
                <input
                  id="adDeadline"
                  name="deadline"
                  type="date"
                  value={formData.deadline}
                  onChange={handleChange}
                  className={inputClass(false)}
                />
              </div>
            </div>

            {/* Şəkil (istəyə bağlı) matching Figma (126:101) */}
            <div>
              <label htmlFor="adImage" className="block text-sm font-medium text-dark">
                Şəkil <span className="font-normal text-dark/55">(istəyə bağlı)</span>
              </label>

              <div className="mt-2">
                <label
                  htmlFor="adImage"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary/35 bg-surface px-4 py-6 text-center transition hover:border-primary hover:bg-light/35"
                >
                  <ImagePlus className="h-7 w-7 text-primary" />
                  <span className="mt-2 text-sm font-medium text-dark">
                    Şəkil seçmək üçün klikləyin
                  </span>
                  <span className="mt-0.5 text-xs text-dark/60">
                    PNG, JPG və ya WEBP formatları dəstəklənir
                  </span>
                </label>
                <input
                  ref={fileInputRef}
                  id="adImage"
                  name="image"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="sr-only"
                />
              </div>

              {errors.image && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.image}</p>
              )}

              {imagePreview && (
                <div className="mt-3 overflow-hidden rounded-xl border border-primary/25 bg-surface p-3">
                  <div className="flex items-center justify-between gap-3 pb-2.5">
                    <span className="truncate text-xs font-medium text-dark/80">
                      {imageFile?.name}
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Sil</span>
                    </button>
                  </div>
                  <img
                    src={imagePreview}
                    alt="Seçilmiş şəkil önizləməsi"
                    className="max-h-56 w-full rounded-lg object-cover"
                  />
                </div>
              )}
            </div>

            {/* Action Buttons matching Figma (126:104) + UX Copywriting ("Elan yerləşdir" & "Təmizlə") */}
            <div className="flex flex-wrap items-center gap-3 pt-3">
              <button
                type="submit"
                className="inline-flex min-w-[200px] cursor-pointer items-center justify-center rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-dark focus:ring-2 focus:ring-primary/40 focus:outline-none"
              >
                Elan yerləşdir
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
