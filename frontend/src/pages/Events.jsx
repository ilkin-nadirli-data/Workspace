import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search,
  CalendarX2,
  X,
  RotateCcw,
  AlertCircle,
  PlusCircle,
} from 'lucide-react'
import { eventCategories, uiMessages } from '../data/mockData'
import { getEvents } from '../services/api'
import EventCard from '../components/EventCard'

const INITIAL_VISIBLE_COUNT = 6

const dateFilterOptions = ['Bütün tarixlər', 'Bu gün', 'Bu həftə', 'Bu ay']
const formatFilterOptions = ['Hamısı', 'Əyani', 'Onlayn', 'Hibrid']
const sortOptions = [
  'Ən yaxın tarixə görə',
  'Ən yeni əlavə edilənlər',
  'Əlifba sırası ilə (A-Z)',
]

function resolveInitialEventCategory(paramValue) {
  if (!paramValue) return 'Bütün kateqoriyalar'
  const byId = eventCategories.find((c) => c.id === paramValue)
  if (byId) return byId.name
  const byName = eventCategories.find(
    (c) => c.name.toLowerCase() === paramValue.toLowerCase()
  )
  return byName ? byName.name : 'Bütün kateqoriyalar'
}

function matchesDateWindow(dateStr, selectedWindow) {
  if (selectedWindow === 'Bütün tarixlər') return true
  if (!dateStr) return false

  const parsed = new Date(dateStr.includes(' ') ? dateStr.replace(' ', 'T') : `${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return true

  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)

  if (selectedWindow === 'Bu gün') {
    return parsed >= startOfToday && parsed < endOfToday
  }
  if (selectedWindow === 'Bu həftə') {
    const weekAhead = new Date(startOfToday)
    weekAhead.setDate(weekAhead.getDate() + 7)
    return parsed >= startOfToday && parsed <= weekAhead
  }
  if (selectedWindow === 'Bu ay') {
    return (
      parsed.getFullYear() === now.getFullYear() &&
      parsed.getMonth() === now.getMonth()
    )
  }
  return true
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
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT)

  const [events, setEvents] = useState([])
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
    const catParam =
      selectedCategory === 'Bütün kateqoriyalar' ? '' : selectedCategory
    const fmtParam = selectedFormat === 'Hamısı' ? '' : selectedFormat

    getEvents(debouncedSearch, catParam, fmtParam)
      .then((data) => {
        if (!active) return
        setEvents(Array.isArray(data) ? data : [])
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
  }, [debouncedSearch, selectedCategory, selectedFormat, reloadTick])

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
    setVisibleCount(INITIAL_VISIBLE_COUNT)
  }

  const handleCategoryChange = (value) => {
    setLoading(true)
    setError('')
    setSelectedCategory(value)
    setVisibleCount(INITIAL_VISIBLE_COUNT)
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
    setVisibleCount(INITIAL_VISIBLE_COUNT)
    searchParams.delete('category')
    setSearchParams(searchParams, { replace: true })
  }

  const filteredAndSortedEvents = useMemo(() => {
    const dateFiltered = events.filter((ev) =>
      matchesDateWindow(ev.date, selectedDate)
    )

    const sorted = [...dateFiltered]
    if (sortBy === 'Əlifba sırası ilə (A-Z)') {
      sorted.sort((a, b) => a.title.localeCompare(b.title, 'az'))
    } else if (sortBy === 'Ən yeni əlavə edilənlər') {
      sorted.sort((a, b) => b.id - a.id)
    } else {
      sorted.sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    }
    return sorted
  }, [events, selectedDate, sortBy])

  const visibleEvents = filteredAndSortedEvents.slice(0, visibleCount)
  const hasMore = filteredAndSortedEvents.length > visibleCount
  const hasActiveFilters =
    Boolean(inputValue.trim()) ||
    selectedCategory !== 'Bütün kateqoriyalar' ||
    selectedDate !== 'Bütün tarixlər' ||
    selectedFormat !== 'Hamısı'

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
                onChange={(e) => {
                  setInputValue(e.target.value)
                  setVisibleCount(INITIAL_VISIBLE_COUNT)
                }}
                placeholder="Tədbir adı, mövzu və ya açar söz daxil edin..."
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

        {/* Separated Event Categories + Date + Format + Sort */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Kateqoriya (strictly eventCategories) */}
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
            <label htmlFor="event-date-filter" className="mb-1 block text-xs font-semibold text-dark/80">
              Tarix
            </label>
            <select
              id="event-date-filter"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value)
                setVisibleCount(INITIAL_VISIBLE_COUNT)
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
                setSelectedFormat(e.target.value)
                setVisibleCount(INITIAL_VISIBLE_COUNT)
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
            <label htmlFor="event-sort" className="mb-1 block text-xs font-semibold text-dark/80">
              Sırala:
            </label>
            <select
              id="event-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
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
            {loading ? 'Yüklənir...' : `Aktiv tədbirlər: ${filteredAndSortedEvents.length}`}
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

      {/* Loading / Grid / Empty State */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-primary/15 bg-surface"
            />
          ))}
        </div>
      ) : visibleEvents.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleEvents.map((event) => (
              <EventCard key={event.id} event={event} layout="horizontal" />
            ))}
          </div>

          {hasMore && (
            <div className="mt-9 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + INITIAL_VISIBLE_COUNT)}
                className="cursor-pointer rounded-xl border border-primary/35 bg-white px-6 py-3 text-sm font-semibold text-dark shadow-2xs transition-colors hover:border-primary hover:bg-light/45"
              >
                Daha çox tədbir göstər
              </button>
            </div>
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
