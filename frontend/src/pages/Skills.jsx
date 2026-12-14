import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, SearchX, PlusCircle, X } from 'lucide-react'
import { categories, mockData, getCategoryName } from '../data/mockData'
import SkillCard from '../components/SkillCard'

function normalizeText(str = '') {
  return str.toLocaleLowerCase('az').trim()
}

function Skills() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialCategory = searchParams.get('category') || 'all'

  const [inputValue, setInputValue] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    categories.some((c) => c.id === initialCategory) ? initialCategory : 'all'
  )

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setSearchQuery(inputValue)
  }

  const handleInputChange = (e) => {
    const val = e.target.value
    setInputValue(val)
    setSearchQuery(val)
  }

  const handleCategorySelect = (categoryId) => {
    setSelectedCategoryId(categoryId)
    if (categoryId === 'all') {
      searchParams.delete('category')
      setSearchParams(searchParams, { replace: true })
    } else {
      setSearchParams({ category: categoryId }, { replace: true })
    }
  }

  const handleClearSearch = () => {
    setInputValue('')
    setSearchQuery('')
  }

  const handleResetFilters = () => {
    setInputValue('')
    setSearchQuery('')
    handleCategorySelect('all')
  }

  const filteredItems = useMemo(() => {
    const query = normalizeText(searchQuery)

    return mockData.filter((item) => {
      const matchesCategory =
        selectedCategoryId === 'all' || item.categoryId === selectedCategoryId

      if (!matchesCategory) return false
      if (!query) return true

      const categoryName = getCategoryName(item.categoryId)
      const searchableParts = [
        item.title,
        item.description,
        categoryName,
        ...(Array.isArray(item.requiredSkills) ? item.requiredSkills : []),
      ]

      return searchableParts.some((part) => normalizeText(part).includes(query))
    })
  }, [searchQuery, selectedCategoryId])

  const hasActiveFilters = Boolean(searchQuery.trim()) || selectedCategoryId !== 'all'

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Page Header (UX Copywriting Page 11: "Bütün elanlar") */}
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

      {/* Full-Width Search Panel matching Figma (58:66) + UX Copywriting */}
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
              onChange={handleInputChange}
              placeholder="Elan adı, bacarıq və ya açar söz daxil edin..."
              className="w-full rounded-xl border border-primary/30 bg-white py-3 pr-10 pl-11 text-sm text-dark placeholder:text-dark/45 transition focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
            />
            {inputValue && (
              <button
                type="button"
                onClick={handleClearSearch}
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

      {/* Horizontal Category Filter Pills matching Figma (58:68) */}
      <div className="mt-5">
        <p className="mb-2 text-xs font-semibold text-dark/70">Filtrlər</p>
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Kateqoriyalar">
          <button
            type="button"
            onClick={() => handleCategorySelect('all')}
            aria-pressed={selectedCategoryId === 'all'}
            className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              selectedCategoryId === 'all'
                ? 'bg-primary text-white shadow-2xs'
                : 'border border-primary/25 bg-surface text-dark hover:bg-light/55'
            }`}
          >
            Hamısı
          </button>

          {categories.map((cat) => {
            const isActive = selectedCategoryId === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategorySelect(cat.id)}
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
        <span>Nəticələr: {filteredItems.length} elan</span>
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

      {/* 3-Column Grid or Empty State (UX Copywriting Page 10 Section 6.4) */}
      {filteredItems.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <SkillCard key={item.id} skill={item} />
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
            Axtarışı təmizlə
          </button>
        </div>
      )}
    </section>
  )
}

export default Skills
