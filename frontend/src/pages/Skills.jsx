import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search,
  SearchX,
  PlusCircle,
  X,
  AlertCircle,
  Layers,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import {
  allSkillFilterCategories,
  projectCategories,
  skillCategories,
  uiMessages,
} from '../data/mockData'
import { useAuth } from '../context/useAuth'
import { getMyApplications, getSkills } from '../services/api'
import SkillCard from '../components/SkillCard'

const PAGE_SIZE = 12
const workFormatOptions = ['Hamısı', 'Əyani', 'Onlayn', 'Hibrid']

function resolveInitialCategory(paramValue) {
  if (!paramValue) return 'Hamısı'
  const byId = allSkillFilterCategories.find((c) => c.id === paramValue)
  if (byId) return byId.name
  const byName = allSkillFilterCategories.find(
    (c) => c.name.toLowerCase() === paramValue.toLowerCase()
  )
  return byName ? byName.name : 'Hamısı'
}

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  const pages = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)
  if (start > 2) pages.push('...')
  for (let p = start; p <= end; p += 1) pages.push(p)
  if (end < totalPages - 1) pages.push('...')
  pages.push(totalPages)
  return pages
}

function Skills() {
  const { isAuthenticated, token } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [inputValue, setInputValue] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(() =>
    resolveInitialCategory(searchParams.get('category'))
  )
  const [selectedFormat, setSelectedFormat] = useState('Hamısı')
  const [page, setPage] = useState(1)

  const [skills, setSkills] = useState([])
  const [totalSkills, setTotalSkills] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [appliedSkillIds, setAppliedSkillIds] = useState(() => new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    if (!isAuthenticated || !token) return
    let active = true
    getMyApplications()
      .then((apps) => {
        if (!active || !Array.isArray(apps)) return
        setAppliedSkillIds(new Set(apps.map((a) => a.skill_id)))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isAuthenticated, token])

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      setError('')
      setPage(1)
      setDebouncedSearch(inputValue)
    }, 250)
    return () => clearTimeout(timer)
  }, [inputValue])

  useEffect(() => {
    let active = true
    const categoryParam = selectedCategory === 'Hamısı' ? '' : selectedCategory
    const formatParam = selectedFormat === 'Hamısı' ? '' : selectedFormat

    getSkills(debouncedSearch, categoryParam, formatParam, page, PAGE_SIZE, {
      skipCache: reloadTick > 0,
    })
      .then((res) => {
        if (!active) return
        setSkills(res.items)
        setTotalSkills(res.total)
        setTotalPages(res.total_pages)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || uiMessages.error.network.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [debouncedSearch, selectedCategory, selectedFormat, page, reloadTick])

  const handleRetry = () => {
    setLoading(true)
    setError('')
    setReloadTick((n) => n + 1)
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setPage(1)
    setDebouncedSearch(inputValue)
  }

  const handleCategorySelect = (categoryName) => {
    setLoading(true)
    setError('')
    setPage(1)
    setSelectedCategory(categoryName)
    if (categoryName === 'Hamısı') {
      searchParams.delete('category')
      setSearchParams(searchParams, { replace: true })
    } else {
      setSearchParams({ category: categoryName }, { replace: true })
    }
  }

  const handleFormatSelect = (fmt) => {
    setLoading(true)
    setError('')
    setPage(1)
    setSelectedFormat(fmt)
  }

  const handleResetFilters = () => {
    setInputValue('')
    setDebouncedSearch('')
    setSelectedFormat('Hamısı')
    handleCategorySelect('Hamısı')
  }

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return
    setLoading(true)
    setError('')
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSkillUpdated = (updated) => {
    setSkills((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
  }

  const handleSkillDeleted = (deletedId) => {
    setSkills((prev) => prev.filter((s) => s.id !== deletedId))
    setTotalSkills((prev) => Math.max(0, prev - 1))
  }

  const hasActiveFilters =
    Boolean(inputValue.trim()) ||
    selectedCategory !== 'Hamısı' ||
    selectedFormat !== 'Hamısı'

  const pageButtons = buildPageNumbers(page, totalPages)

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-dark sm:text-4xl">
            Bütün elanlar
          </h1>
          <p className="mt-1.5 text-sm text-dark/75 sm:text-base">
            Layihə, komanda və bacarıq paylaşımı üzrə aktiv tələbə elanları.
          </p>
        </div>

        <Link
          to="/post"
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-dark focus:ring-2 focus:ring-primary/40 focus:outline-none"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Elan yarat</span>
        </Link>
      </div>

      {/* Search & Format Panel */}
      <form onSubmit={handleSearchSubmit} className="mt-7">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-7 lg:col-span-8">
            <label
              htmlFor="skills-search"
              className="mb-1.5 block text-xs font-semibold text-dark/75"
            >
              Axtarış
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-primary"
                aria-hidden="true"
              />
              <input
                id="skills-search"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Elan adı, tələb olunan bacarıq və ya açar söz daxil edin..."
                className="w-full rounded-xl border border-primary/30 bg-white py-3 pr-10 pl-11 text-sm text-dark placeholder:text-dark/45 transition focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={() => {
                    setInputValue('')
                    setDebouncedSearch('')
                    setPage(1)
                  }}
                  aria-label="Təmizlə"
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-dark/55 transition-colors hover:bg-surface hover:text-dark"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="sm:col-span-3 lg:col-span-2">
            <label
              htmlFor="skills-format"
              className="mb-1.5 block text-xs font-semibold text-dark/75"
            >
              İş formatı
            </label>
            <select
              id="skills-format"
              value={selectedFormat}
              onChange={(e) => handleFormatSelect(e.target.value)}
              className="w-full rounded-xl border border-primary/30 bg-white px-3.5 py-3 text-sm text-dark focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
            >
              {workFormatOptions.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="w-full cursor-pointer rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-dark"
            >
              Axtar
            </button>
          </div>
        </div>
      </form>

      {/* Separated Skill & Project Category Pills */}
      <div className="mt-5 space-y-3">
        <div>
          <p className="mb-2 text-xs font-semibold text-dark/70">
            Bacarıq kateqoriyaları
          </p>
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Bacarıq kateqoriyaları"
          >
            <button
              type="button"
              onClick={() => handleCategorySelect('Hamısı')}
              aria-pressed={selectedCategory === 'Hamısı'}
              className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                selectedCategory === 'Hamısı'
                  ? 'bg-primary text-white shadow-2xs'
                  : 'border border-primary/25 bg-surface text-dark hover:bg-light/55'
              }`}
            >
              Hamısı
            </button>

            {skillCategories.map((cat) => {
              const isActive = selectedCategory === cat.name
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.name)}
                  aria-pressed={isActive}
                  className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    isActive
                      ? 'bg-primary text-white shadow-2xs'
                      : 'border border-primary/25 bg-surface text-dark hover:bg-light/55'
                  }`}
                >
                  {cat.name}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-dark/65">
            Layihə və komanda istiqamətləri
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {projectCategories.map((cat) => {
              const isActive = selectedCategory === cat.name
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.name)}
                  aria-pressed={isActive}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-white shadow-2xs'
                      : 'border border-primary/20 bg-white text-dark/85 hover:bg-light/45'
                  }`}
                >
                  {cat.name}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Active Filter Summary */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-dark/70">
        <span>
          {loading
            ? 'Yüklənir...'
            : `Nəticələr: ${totalSkills} elan${totalPages > 1 ? ` (Səhifə ${page} / ${totalPages})` : ''}`}
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="cursor-pointer font-semibold text-primary underline-offset-4 hover:text-dark hover:underline"
          >
            Filtrləri təmizlə
          </button>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="cursor-pointer rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-dark"
          >
            Yenidən yoxla
          </button>
        </div>
      )}

      {/* Loading Skeletons / Grid / Pagination / Empty State */}
      {loading ? (
        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-2xl border border-primary/15 bg-surface"
            />
          ))}
        </div>
      ) : skills.length > 0 ? (
        <>
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {skills.map((item) => (
              <SkillCard
                key={item.id}
                skill={item}
                hasApplied={isAuthenticated && appliedSkillIds.has(item.id)}
                onApplied={(skillId) =>
                  setAppliedSkillIds((prev) => new Set([...prev, skillId]))
                }
                onUpdated={handleSkillUpdated}
                onDeleted={handleSkillDeleted}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Səhifələmə"
              className="mt-10 flex flex-wrap items-center justify-center gap-2"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-primary/30 bg-white px-4 py-2.5 text-xs font-semibold text-dark transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Əvvəlki</span>
              </button>

              {pageButtons.map((p, idx) =>
                p === '...' ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-2 text-sm font-medium text-dark/50"
                  >
                    ...
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePageChange(p)}
                    aria-current={p === page ? 'page' : undefined}
                    className={`h-10 min-w-10 cursor-pointer rounded-xl px-3 text-xs font-semibold transition-colors sm:text-sm ${
                      p === page
                        ? 'bg-primary text-white shadow-2xs'
                        : 'border border-primary/25 bg-white text-dark hover:bg-surface'
                    }`}
                  >
                    {p}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-primary/30 bg-white px-4 py-2.5 text-xs font-semibold text-dark transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                <span>Növbəti</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </>
      ) : (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-surface px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light/70 text-primary">
            {hasActiveFilters ? (
              <SearchX className="h-6 w-6" />
            ) : (
              <Layers className="h-6 w-6" />
            )}
          </div>
          <h2 className="mt-4 font-heading text-lg font-bold text-dark sm:text-xl">
            {hasActiveFilters
              ? uiMessages.empty.no_search_results.title
              : 'Hələ elan yerləşdirilməyib'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-dark/75">
            {hasActiveFilters
              ? uiMessages.empty.no_search_results.message
              : 'Hazırda platformada aktiv bacarıq və ya layihə elanı yoxdur. Yeni elan əlavə edərək komanda yoldaşları tapa bilərsiniz.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/post"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-dark"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Elan yarat</span>
            </Link>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="cursor-pointer rounded-xl border border-primary/30 bg-white px-5 py-2.5 text-sm font-semibold text-dark transition-colors hover:bg-light/45"
              >
                {uiMessages.empty.no_search_results.action}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default Skills
