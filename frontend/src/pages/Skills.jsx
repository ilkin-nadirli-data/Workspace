import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, SearchX, PlusCircle, X, AlertCircle } from 'lucide-react'
import { categories } from '../data/mockData'
import { getSkills } from '../services/api'
import SkillCard from '../components/SkillCard'

function resolveInitialCategory(paramValue) {
  if (!paramValue) return 'Hamısı'
  const byId = categories.find((c) => c.id === paramValue)
  if (byId) return byId.name
  const byName = categories.find(
    (c) => c.name.toLowerCase() === paramValue.toLowerCase()
  )
  return byName ? byName.name : 'Hamısı'
}

function Skills() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [inputValue, setInputValue] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(() =>
    resolveInitialCategory(searchParams.get('category'))
  )

  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      setError('')
      setDebouncedSearch(inputValue)
    }, 250)
    return () => clearTimeout(timer)
  }, [inputValue])

  useEffect(() => {
    let active = true
    const categoryParam = selectedCategory === 'Hamısı' ? '' : selectedCategory
    getSkills(debouncedSearch, categoryParam)
      .then((data) => {
        if (!active) return
        setSkills(Array.isArray(data) ? data : [])
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Elanları yükləmək mümkün olmadı.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [debouncedSearch, selectedCategory, reloadTick])

  const handleRetry = () => {
    setLoading(true)
    setError('')
    setReloadTick((n) => n + 1)
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setDebouncedSearch(inputValue)
  }

  const handleCategorySelect = (categoryName) => {
    setLoading(true)
    setError('')
    setSelectedCategory(categoryName)
    if (categoryName === 'Hamısı') {
      searchParams.delete('category')
      setSearchParams(searchParams, { replace: true })
    } else {
      setSearchParams({ category: categoryName }, { replace: true })
    }
  }

  const handleResetFilters = () => {
    setInputValue('')
    setDebouncedSearch('')
    handleCategorySelect('Hamısı')
  }

  const handleSkillUpdated = (updated) => {
    setSkills((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
  }

  const handleSkillDeleted = (deletedId) => {
    setSkills((prev) => prev.filter((s) => s.id !== deletedId))
  }

  const hasActiveFilters =
    Boolean(inputValue.trim()) || selectedCategory !== 'Hamısı'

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

      {/* Full-Width Search Panel */}
      <form onSubmit={handleSearchSubmit} className="mt-7">
        <label htmlFor="skills-search" className="mb-1.5 block text-xs font-semibold text-dark/75">
          Axtarış
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-primary"
              aria-hidden="true"
            />
            <input
              id="skills-search"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Elan adı və ya açar söz daxil edin..."
              className="w-full rounded-xl border border-primary/30 bg-white py-3 pr-10 pl-11 text-sm text-dark placeholder:text-dark/45 transition focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
            />
            {inputValue && (
              <button
                type="button"
                onClick={() => {
                  setInputValue('')
                  setDebouncedSearch('')
                }}
                aria-label="Təmizlə"
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-dark/55 transition-colors hover:bg-surface hover:text-dark"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="cursor-pointer rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-dark"
          >
            Axtar
          </button>
        </div>
      </form>

      {/* Horizontal Category Filter Pills */}
      <div className="mt-5">
        <p className="mb-2 text-xs font-semibold text-dark/70">Filtrlər</p>
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Kateqoriyalar">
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

          {categories.map((cat) => {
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

      {/* Active Filter Summary */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-dark/70">
        <span>{loading ? 'Yüklənir...' : `Nəticələr: ${skills.length} elan`}</span>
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

      {/* Loading Skeletons / Grid / Empty State */}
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
        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {skills.map((item) => (
            <SkillCard
              key={item.id}
              skill={item}
              onUpdated={handleSkillUpdated}
              onDeleted={handleSkillDeleted}
            />
          ))}
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-surface px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light/70 text-primary">
            <SearchX className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-heading text-lg font-bold text-dark sm:text-xl">
            Axtarış nəticəsi tapılmadı
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-dark/75">
            Daxil etdiyiniz açar sözə uyğun nəticə yoxdur. Sözün düzgün yazıldığını yoxlayın və ya başqa açar söz sınayın.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-5 cursor-pointer rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
          >
            Filtrləri təmizlə
          </button>
        </div>
      )}
    </section>
  )
}

export default Skills
