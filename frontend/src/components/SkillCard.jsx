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
  User,
  X,
  Copy,
  Check,
  Pencil,
  Trash2,
  AlertCircle,
} from 'lucide-react'
import { categories, getCategoryName } from '../data/mockData'
import { useAuth } from '../context/useAuth'
import { deleteSkill, updateSkill } from '../services/api'

const categoryIconMap = {
  Hakatonlar: Code2,
  'Startap layihələri': Rocket,
  'Elmi tədqiqatlar': FlaskConical,
  Müsabiqələr: Trophy,
  Könüllülük: HeartHandshake,
  'Təcrübə proqramları': Briefcase,
  'Mühəndislik və texniki bacarıqlar': Cpu,
  'Təhsil və pedaqogika': BookOpen,
  'Təlimlər və workshoplar': Palette,
  'Tələbə klubları': Users,
  Konfranslar: Mic,
  'Təqaüd proqramları': GraduationCap,
  'Beynəlxalq proqramlar': Shield,
  'İdman tədbirləri': Award,
  'Mədəniyyət tədbirləri': Music,
}

function SkillCard({ skill, onUpdated, onDeleted, ...rest }) {
  const item = skill || rest
  const { user } = useAuth()

  const categoryName = item.category || getCategoryName(item.categoryId)
  const CategoryIcon = categoryIconMap[categoryName] || Sparkles
  const isOwner = Boolean(user && item.user_id && user.id === item.user_id)

  const [activeModal, setActiveModal] = useState(null) // 'details' | 'edit' | 'confirmDelete' | null
  const [copied, setCopied] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [actionError, setActionError] = useState('')

  const [editForm, setEditForm] = useState({
    title: item.title || '',
    category: categoryName || categories[0]?.name || '',
    description: item.description || '',
    price: item.price || 'Razılaşma yolu ilə',
    contact_info: item.contact_info || '',
  })

  const openEditModal = () => {
    setEditForm({
      title: item.title || '',
      category: item.category || getCategoryName(item.categoryId) || categories[0]?.name || '',
      description: item.description || '',
      price: item.price || 'Razılaşma yolu ilə',
      contact_info: item.contact_info || '',
    })
    setActionError('')
    setActiveModal('edit')
  }

  useEffect(() => {
    if (!activeModal) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveModal(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeModal])

  const handleCopyContact = async () => {
    const textToCopy = item.contact_info || item.author?.email || ''
    if (!textToCopy || !navigator?.clipboard) return
    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    if (!editForm.title.trim() || !editForm.description.trim() || !editForm.contact_info.trim()) {
      setActionError('Məcburi xanalar doldurulmalıdır.')
      return
    }

    setSubmitting(true)
    setActionError('')
    try {
      const updated = await updateSkill(item.id, {
        title: editForm.title.trim(),
        category: editForm.category,
        description: editForm.description.trim(),
        price: editForm.price.trim() || 'Razılaşma yolu ilə',
        contact_info: editForm.contact_info.trim(),
      })
      onUpdated?.(updated)
      setActiveModal(null)
    } catch (err) {
      setActionError(err.message || 'Dəyişiklikləri yadda saxlamaq mümkün olmadı.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    setSubmitting(true)
    setActionError('')
    try {
      await deleteSkill(item.id)
      setActiveModal(null)
      onDeleted?.(item.id)
    } catch (err) {
      setActionError(err.message || 'Elanı silmək mümkün olmadı.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <article className="group flex h-full flex-col rounded-2xl border border-primary/25 bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-md">
        {/* Inset Gradient Banner matching Figma Wireframe (zero text overlap) */}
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

        {/* Card Content */}
        <div className="flex flex-1 flex-col pt-4">
          <h3 className="line-clamp-2 font-heading text-lg leading-snug font-semibold text-dark">
            {item.title}
          </h3>

          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-dark/75">
            {item.description}
          </p>

          {/* Category & Price Badges */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {categoryName && (
              <span className="inline-flex items-center rounded-lg border border-primary/35 bg-light/55 px-3 py-1 text-xs font-semibold text-dark">
                {categoryName}
              </span>
            )}
            {item.price && (
              <span className="inline-flex items-center rounded-md bg-surface px-2.5 py-1 text-xs font-medium text-primary ring-1 ring-primary/20">
                {item.price}
              </span>
            )}
          </div>

          {/* Author Metadata */}
          {item.author && (
            <div className="mt-4 border-t border-primary/10 pt-3 text-xs text-dark/75">
              <div className="flex items-center gap-1.5 font-semibold text-dark">
                <User className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate">{item.author.full_name}</span>
              </div>
              {item.author.faculty && (
                <p className="mt-0.5 truncate pl-5 text-dark/65">{item.author.faculty}</p>
              )}
            </div>
          )}

          {/* Card Footer Actions */}
          <div className="mt-auto flex items-center gap-2 pt-4">
            <button
              type="button"
              onClick={() => {
                setActionError('')
                setActiveModal('details')
              }}
              className="flex-1 cursor-pointer rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-dark sm:text-sm"
            >
              Ətraflı bax
            </button>

            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={openEditModal}
                  aria-label="Redaktə et"
                  title="Redaktə et"
                  className="cursor-pointer rounded-xl border border-primary/30 bg-white p-2.5 text-dark transition-colors hover:bg-surface"
                >
                  <Pencil className="h-4 w-4 text-primary" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActionError('')
                    setActiveModal('confirmDelete')
                  }}
                  aria-label="Sil"
                  title="Sil"
                  className="cursor-pointer rounded-xl border border-red-200 bg-white p-2.5 text-red-600 transition-colors hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </article>

      {/* Details & Contact Modal ("Ətraflı bax") */}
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
                <div className="flex flex-wrap items-center gap-2">
                  {categoryName && (
                    <span className="inline-block rounded-lg border border-primary/30 bg-light/65 px-3 py-0.5 text-xs font-semibold text-dark">
                      {categoryName}
                    </span>
                  )}
                  {item.price && (
                    <span className="inline-block rounded-md bg-white px-2.5 py-0.5 text-xs font-semibold text-primary ring-1 ring-primary/25">
                      {item.price}
                    </span>
                  )}
                </div>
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

              <div className="rounded-xl border border-primary/20 bg-surface p-4 text-sm">
                {item.author && (
                  <div className="mb-3 border-b border-primary/10 pb-3">
                    <p className="font-semibold text-dark">{item.author.full_name}</p>
                    {item.author.faculty && (
                      <p className="mt-0.5 text-xs text-dark/70">{item.author.faculty}</p>
                    )}
                  </div>
                )}

                <p className="text-xs font-semibold text-dark/70">Əlaqə məlumatı</p>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-primary">
                    {item.contact_info || item.author?.email}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyContact}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-dark ring-1 ring-primary/25 transition-colors hover:bg-light/50"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-primary" />
                        <span>Kopyalandı</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-primary" />
                        <span>Kopyala</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-primary/10 pt-4">
                {isOwner && (
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="cursor-pointer rounded-xl border border-primary/30 px-4 py-2.5 text-sm font-semibold text-dark transition-colors hover:bg-surface"
                  >
                    Redaktə et
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="cursor-pointer rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
                >
                  Bağla
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Owner Edit Modal ("Redaktə et") */}
      {activeModal === 'edit' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-primary/25 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-primary/15 bg-surface px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-dark">Elanı redaktə et</h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Ləğv et"
                className="cursor-pointer rounded-lg p-1.5 text-dark/65 hover:bg-white hover:text-dark"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 p-6">
              {actionError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>{actionError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-dark">Elanın adı *</label>
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-dark">Kateqoriya *</label>
                  <select
                    value={editForm.category}
                    onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-dark">Qiymət / Şərt</label>
                  <input
                    type="text"
                    value={editForm.price}
                    onChange={(e) => setEditForm((p) => ({ ...p, price: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-dark">Təsvir *</label>
                <textarea
                  rows={4}
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-dark">Əlaqə məlumatı *</label>
                <input
                  type="text"
                  value={editForm.contact_info}
                  onChange={(e) => setEditForm((p) => ({ ...p, contact_info: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-primary/30 px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="cursor-pointer rounded-xl border border-primary/25 px-4 py-2.5 text-sm font-semibold text-dark hover:bg-surface"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-dark disabled:opacity-60"
                >
                  {submitting ? 'Yadda saxlanılır...' : 'Yadda saxla'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Owner Delete Confirmation Modal (UX Copywriting Section 6.3: "Əməliyyatı təsdiqləyirsiniz?") */}
      {activeModal === 'confirmDelete' && (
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
            <h3 className="font-heading text-lg font-bold text-dark">
              Əməliyyatı təsdiqləyirsiniz?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-dark/75">
              Bu əməliyyatı yerinə yetirmək istədiyinizə əminsiniz? Silinmiş məlumatları bərpa etmək mümkün olmayacaq.
            </p>

            {actionError && (
              <p className="mt-3 text-xs font-medium text-red-600">{actionError}</p>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="cursor-pointer rounded-xl border border-primary/25 px-4 py-2.5 text-sm font-semibold text-dark hover:bg-surface"
              >
                Ləğv et
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDeleteConfirm}
                className="cursor-pointer rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {submitting ? 'Silinir...' : 'Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default SkillCard
