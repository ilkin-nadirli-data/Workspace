import { useEffect, useRef, useState } from 'react'
import { PlusCircle, CheckCircle2, AlertCircle, ImagePlus, Trash2, RotateCcw } from 'lucide-react'

const categories = [
  'Dizayn',
  'Proqramlaşdırma',
  'MS Office',
  'Tərcümə',
  'Dərs / Repetitorluq',
  'Digər',
]

const initialForm = {
  title: '',
  category: categories[0],
  description: '',
  contact: '',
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
      nextErrors.title = 'Elanın başlığı daxil edilməlidir.'
    }

    if (!values.category) {
      nextErrors.category = 'Kateqoriya seçilməlidir.'
    }

    if (!values.description.trim()) {
      nextErrors.description = 'Qısa təsvir daxil edilməlidir.'
    }

    if (!values.contact.trim()) {
      nextErrors.contact = 'Əlaqə məlumatı (Telegram və ya telefon) daxil edilməlidir.'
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
      setErrors((prev) => ({ ...prev, image: 'Yalnız şəkil faylları yüklənə bilər.' }))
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

  const handleSubmit = (e) => {
    e.preventDefault()
    const validationErrors = validate(formData)

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setErrors({})
    setSubmittedAd({
      title: formData.title.trim(),
      category: formData.category,
      description: formData.description.trim(),
      contact: formData.contact.trim(),
      hasImage: Boolean(imageFile),
      imageName: imageFile?.name || '',
    })
  }

  const handleReset = () => {
    handleRemoveImage()
    setFormData(initialForm)
    setErrors({})
    setSubmittedAd(null)
  }

  const inputClass = (hasError) =>
    `mt-1.5 block w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-dark placeholder:text-dark/40 transition focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
        : 'border-primary/25 focus:border-primary focus:ring-primary/25'
    }`

  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-primary/15 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-light/70 text-primary">
            <PlusCircle className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold text-dark sm:text-3xl">
              Yeni Elan Yerləşdir
            </h1>
            <p className="mt-1 text-sm text-dark/70">
              Bacarığınızı və ya təklif etdiyiniz xidməti digər Qarabağ Universiteti tələbələri ilə paylaşın.
            </p>
          </div>
        </div>

        {submittedAd ? (
          <div
            role="status"
            className="rounded-2xl border border-primary/35 bg-light/45 p-6 text-dark"
          >
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
              <div className="flex-1">
                <h2 className="font-heading text-lg font-bold text-dark">
                  Elanınız uğurla göndərildi!
                </h2>
                <p className="mt-1 text-sm text-dark/80">
                  Elan məlumatları qeydə alındı və tezliklə platformada görünəcək.
                </p>

                <dl className="mt-4 space-y-2 rounded-xl bg-white/80 p-4 text-sm">
                  <div className="flex flex-col sm:flex-row sm:gap-2">
                    <dt className="font-semibold text-dark">Başlıq:</dt>
                    <dd className="text-dark/85">{submittedAd.title}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:gap-2">
                    <dt className="font-semibold text-dark">Kateqoriya:</dt>
                    <dd className="text-dark/85">{submittedAd.category}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:gap-2">
                    <dt className="font-semibold text-dark">Təsvir:</dt>
                    <dd className="text-dark/85">{submittedAd.description}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:gap-2">
                    <dt className="font-semibold text-dark">Əlaqə:</dt>
                    <dd className="text-dark/85">{submittedAd.contact}</dd>
                  </div>
                  {submittedAd.hasImage && (
                    <div className="flex flex-col sm:flex-row sm:gap-2">
                      <dt className="font-semibold text-dark">Şəkil:</dt>
                      <dd className="text-dark/85">{submittedAd.imageName}</dd>
                    </div>
                  )}
                </dl>

                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-dark focus:ring-2 focus:ring-primary/40 focus:outline-none"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Yeni elan yerləşdir (Formu sıfırla)</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Elanın başlığı */}
            <div>
              <label htmlFor="adTitle" className="block text-sm font-medium text-dark">
                Elanın başlığı <span className="text-red-600">*</span>
              </label>
              <input
                id="adTitle"
                name="title"
                type="text"
                value={formData.title}
                onChange={handleChange}
                placeholder="Məsələn: Təqdimatlar üçün müasir Canva və Figma dizaynı"
                className={inputClass(Boolean(errors.title))}
              />
              {errors.title && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errors.title}</span>
                </p>
              )}
            </div>

            {/* Kateqoriya */}
            <div>
              <label htmlFor="adCategory" className="block text-sm font-medium text-dark">
                Kateqoriya <span className="text-red-600">*</span>
              </label>
              <select
                id="adCategory"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className={inputClass(Boolean(errors.category))}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errors.category}</span>
                </p>
              )}
            </div>

            {/* Qısa təsvir */}
            <div>
              <label htmlFor="adDescription" className="block text-sm font-medium text-dark">
                Qısa təsvir <span className="text-red-600">*</span>
              </label>
              <textarea
                id="adDescription"
                name="description"
                rows={4}
                value={formData.description}
                onChange={handleChange}
                placeholder="Təklif etdiyiniz bacarıq, təcrübəniz və şərtlər barədə qısa məlumat yazın..."
                className={inputClass(Boolean(errors.description))}
              />
              {errors.description && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errors.description}</span>
                </p>
              )}
            </div>

            {/* Əlaqə məlumatı */}
            <div>
              <label htmlFor="adContact" className="block text-sm font-medium text-dark">
                Əlaqə məlumatı / Telegram və ya telefon <span className="text-red-600">*</span>
              </label>
              <input
                id="adContact"
                name="contact"
                type="text"
                value={formData.contact}
                onChange={handleChange}
                placeholder="Məsələn: @telebe_qu və ya +994 50 000 00 00"
                className={inputClass(Boolean(errors.contact))}
              />
              {errors.contact && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errors.contact}</span>
                </p>
              )}
            </div>

            {/* Optional Image Upload with Preview */}
            <div>
              <label htmlFor="adImage" className="block text-sm font-medium text-dark">
                Şəkil əlavə et <span className="font-normal text-dark/55">(istəyə bağlı)</span>
              </label>

              <div className="mt-1.5">
                <label
                  htmlFor="adImage"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary/30 bg-light/15 px-4 py-6 text-center transition hover:border-primary hover:bg-light/30"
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
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errors.image}</span>
                </p>
              )}

              {imagePreview && (
                <div className="mt-3 overflow-hidden rounded-xl border border-primary/20 bg-light/20 p-3">
                  <div className="flex items-center justify-between gap-3 pb-2.5">
                    <span className="truncate text-xs font-medium text-dark/80">
                      {imageFile?.name}
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Sil</span>
                    </button>
                  </div>
                  <img
                    src={imagePreview}
                    alt="Yüklənmiş şəkil önizləməsi"
                    className="max-h-56 w-full rounded-lg object-cover"
                  />
                </div>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full cursor-pointer rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-dark focus:ring-2 focus:ring-primary/40 focus:outline-none"
              >
                Elanı paylaş
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}

export default PostAd
