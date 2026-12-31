import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search,
  CalendarX2,
  X,
  RotateCcw,
  AlertCircle,
  PlusCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { eventCategories, uiMessages } from '../data/mockData'
import { getEvents } from '../services/api'
import EventCard from '../components/EventCard'

const PAGE_SIZE = 12

const dateFilterOptions = ['Bütün tarixlər', 'Bu gün', 'Bu həftə', 'Bu ay']
const formatFilterOptions = ['Hamısı', 'Əyani', 'Onlayn', 'Hibrid']
const sortOptions = [
  'Ən yaxın tarixə görə',
  'Ən yeni əlavə edilənlər',
  'Əlifba sırası ilə (A-Z)',
]

const DATE_WINDOW_TO_PARAM = {
  'Bütün tarixlər': 'all',
  'Bu gün': 'today',
  'Bu həftə': 'week',
  'Bu ay': 'month',
}

const SORT_LABEL_TO_PARAM = {
  'Ən yaxın tarixə görə': 'date_asc',
  'Ən yeni əlavə edilənlər': 'newest',
  'Əlifba sırası ilə (A-Z)': 'title_asc',
}

function resolveInitialEventCategory(paramValue) {
  if (!paramValue) return 'Bütün kateqoriyalar'
  const byId = eventCategories.find((c) => c.id === paramValue)
  if (byId) return byId.name
  const byName = eventCategories.find(
    (c) => c.name.toLowerCase() === paramValue.toLowerCase()
  )
  return byName ? byName.name : 'Bütün kateqoriyalar'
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

function Events() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [inputValue, setInputValue] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(() =>
    resolveInitialEventCategory(searchParams.get('category'))
  )
  const [selectedDate, setSelectedDate] = useState('Bütün tarixlər')
  const [selectedFormat, setSelectedFormat] = useState('Hamısı')
  const [sortBy, setSortBy] = useState('Ən yaxın tarixə görə')
  const [page, setPage] = useState(1)

  const [events, setEvents] = useState([])
  const [totalEvents, setTotalEvents] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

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
    const catParam =
      selectedCategory === 'Bütün kateqoriyalar' ? '' : selectedCategory
    const fmtParam = selectedFormat === 'Hamısı' ? '' : selectedFormat
    const dateWindow = DATE_WINDOW_TO_PARAM[selectedDate] || 'all'
    const sortParam = SORT_LABEL_TO_PARAM[sortBy] || 'date_asc'

    getEvents(debouncedSearch, catParam, fmtParam, page, PAGE_SIZE, {
      dateWindow,
      sort: sortParam,
      skipCache: reloadTick > 0,
    })
      .then((res) => {
        if (!active) return
        setEvents(res.items)
        setTotalEvents(res.total)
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
  }, [
    debouncedSearch,
    selectedCategory,
    selectedFormat,
    selectedDate,
    sortBy,
    page,
    reloadTick,
  ])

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

  const handleCategoryChange = (value) => {
    setLoading(true)
    setError('')
    setPage(1)
    setSelectedCategory(value)
    if (value === 'Bütün kateqoriyalar') {
      searchParams.delete('category')
      setSearchParams(searchParams, { replace: true })
    } else {
      setSearchParams({ category: value }, { replace: true })
    }
  }

  const handleClearFilters = () => {
    setLoading(true)
    setError('')
    setInputValue('')
    setDebouncedSearch('')
    setSelectedCategory('Bütün kateqoriyalar')
    setSelectedDate('Bütün tarixlər')
    setSelectedFormat('Hamısı')
    setSortBy('Ən yaxın tarixə görə')
    setPage(1)
    searchParams.delete('category')
    setSearchParams(searchParams, { replace: true })
  }

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return
    setLoading(true)
    setError('')
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const hasActiveFilters =
    Boolean(inputValue.trim()) ||
    selectedCategory !== 'Bütün kateqoriyalar' ||
    selectedDate !== 'Bütün tarixlər' ||
    selectedFormat !== 'Hamısı'

  const pageButtons = buildPageNumbers(page, totalPages)

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Page Header */}
      <div>
        <h1 className="font-heading text-3xl font-bold text-dark sm:text-4xl">
          Tədbirlər
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-dark/75 sm:text-base">
          Universitet daxilində və tələbə icmalarında keçirilən hakaton, seminar, təlim və görüşləri kəşf edin, komandanızı qurun və iştirak edin.
        </p>
      </div>

      {/* Search & Filter Panel */}
      <div className="mt-7 rounded-2xl border border-primary/20 bg-surface p-4 sm:p-6">
        <form onSubmit={handleSearchSubmit}>
          <label
            htmlFor="event-search-input"
            className="mb-1.5 block text-xs font-semibold text-dark"
          >
            Tədbir axtarışı
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-primary"
                aria-hidden="true"
              />
              <input
                id="event-search-input"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Tədbir adı, mövzu və ya açar söz daxil edin..."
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

            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-dark"
            >
              Axtar
            </button>
          </div>
        </form>

        {/* Separated Event Categories + Date + Format + Sort */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Kateqoriya */}
          <div>
            <label
              htmlFor="event-category-filter"
              className="mb-1 block text-xs font-semibold text-dark/80"
            >
              Kateqoriya
            </label>
            <select
              id="event-category-filter"
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
            >
              <option value="Bütün kateqoriyalar">Bütün kateqoriyalar</option>
              {eventCategories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tarix */}
          <div>
            <label
              htmlFor="event-date-filter"
              className="mb-1 block text-xs font-semibold text-dark/80"
            >
              Tarix
            </label>
            <select
              id="event-date-filter"
              value={selectedDate}
              onChange={(e) => {
                setLoading(true)
                setError('')
                setPage(1)
                setSelectedDate(e.target.value)
              }}
              className="w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
            >
              {dateFilterOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Məkan və format */}
          <div>
            <label
              htmlFor="event-format-filter"
              className="mb-1 block text-xs font-semibold text-dark/80"
            >
              Məkan və format
            </label>
            <select
              id="event-format-filter"
              value={selectedFormat}
              onChange={(e) => {
                setLoading(true)
                setError('')
                setPage(1)
                setSelectedFormat(e.target.value)
              }}
              className="w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
            >
              {formatFilterOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Sırala: */}
          <div>
            <label
              htmlFor="event-sort"
              className="mb-1 block text-xs font-semibold text-dark/80"
            >
              Sırala:
            </label>
            <select
              id="event-sort"
              value={sortBy}
              onChange={(e) => {
                setLoading(true)
                setError('')
                setPage(1)
                setSortBy(e.target.value)
              }}
              className="w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
            >
              {sortOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Filter Footer */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 pt-3 text-xs text-dark/70">
          <span>
            {loading
              ? 'Yüklənir...'
              : `Aktiv tədbirlər: ${totalEvents}${totalPages > 1 ? ` (Səhifə ${page} / ${totalPages})` : ''}`}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-primary transition-colors hover:text-dark"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Filtrləri təmizlə</span>
            </button>
          )}
        </div>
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

      {/* Loading / Grid / Pagination / Empty State */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-primary/15 bg-surface"
            />
          ))}
        </div>
      ) : events.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} layout="horizontal" />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Tədbirlər səhifələmə"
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
            <CalendarX2 className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-heading text-lg font-bold text-dark sm:text-xl">
            {uiMessages.empty.no_events.title}
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-dark/75">
            {uiMessages.empty.no_events.message}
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
                onClick={handleClearFilters}
                className="cursor-pointer rounded-xl border border-primary/30 bg-white px-5 py-2.5 text-sm font-semibold text-dark transition-colors hover:bg-light/45"
              >
                {uiMessages.empty.no_events.action}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default Events
