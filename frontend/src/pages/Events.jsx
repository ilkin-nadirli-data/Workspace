import { useMemo, useState } from 'react'
import { Search, CalendarX2, X, RotateCcw } from 'lucide-react'
import { categories, EVENT_CATEGORY_IDS, mockEvents, getCategoryName } from '../data/mockData'
import EventCard from '../components/EventCard'

const INITIAL_VISIBLE_COUNT = 6

const dateFilterOptions = [
  'Bütün tarixlər',
  'Bu gün',
  'Bu həftə',
  'Bu ay',
]

const formatFilterOptions = ['Hamısı', 'Əyani', 'Onlayn', 'Hibrid']

const sortOptions = [
  'Ən yaxın tarixə görə',
  'Ən yeni əlavə edilənlər',
  'Əlifba sırası ilə (A-Z)',
]

// Non-visual filter metadata so format & date quick filters work interactively without fabricating card text
const inferredFormatByCategory = {
  hakatonlar: 'Hibrid',
  competitions: 'Hibrid',
  volunteering: 'Əyani',
  workshops: 'Əyani',
  clubs: 'Əyani',
  conferences: 'Onlayn',
  sports: 'Əyani',
  culture: 'Əyani',
}

const inferredDateBucketById = {
  1: 'Bu ay',
  4: 'Bu ay',
  5: 'Bu həftə',
  9: 'Bu həftə',
  10: 'Bu həftə',
  11: 'Bu ay',
  14: 'Bu həftə',
  15: 'Bu ay',
}

function normalizeText(str = '') {
  return str.toLocaleLowerCase('az').trim()
}

function Events() {
  const eventCategories = useMemo(
    () => categories.filter((cat) => EVENT_CATEGORY_IDS.includes(cat.id)),
    []
  )

  const [inputValue, setInputValue] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedDate, setSelectedDate] = useState('Bütün tarixlər')
  const [selectedFormat, setSelectedFormat] = useState('Hamısı')
  const [sortBy, setSortBy] = useState('Ən yaxın tarixə görə')
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT)

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setSearchQuery(inputValue)
    setVisibleCount(INITIAL_VISIBLE_COUNT)
  }

  const handleInputChange = (e) => {
    const val = e.target.value
    setInputValue(val)
    setSearchQuery(val)
    setVisibleCount(INITIAL_VISIBLE_COUNT)
  }

  const handleClearFilters = () => {
    setInputValue('')
    setSearchQuery('')
    setSelectedCategory('all')
    setSelectedDate('Bütün tarixlər')
    setSelectedFormat('Hamısı')
    setSortBy('Ən yaxın tarixə görə')
    setVisibleCount(INITIAL_VISIBLE_COUNT)
  }

  const filteredAndSortedEvents = useMemo(() => {
    const query = normalizeText(searchQuery)

    const filtered = mockEvents.filter((event) => {
      if (selectedCategory !== 'all' && event.categoryId !== selectedCategory) {
        return false
      }

      if (selectedFormat !== 'Hamısı') {
        const eventFormat = event.format || inferredFormatByCategory[event.categoryId]
        if (eventFormat !== selectedFormat) return false
      }

      if (selectedDate !== 'Bütün tarixlər') {
        const bucket = inferredDateBucketById[event.id]
        if (selectedDate === 'Bu gün') {
          return false
        }
        if (selectedDate === 'Bu həftə' && bucket !== 'Bu həftə') {
          return false
        }
        if (selectedDate === 'Bu ay' && bucket !== 'Bu həftə' && bucket !== 'Bu ay') {
          return false
        }
      }

      if (!query) return true

      const categoryName = getCategoryName(event.categoryId)
      const searchableParts = [
        event.title,
        event.description,
        categoryName,
        ...(Array.isArray(event.requiredSkills) ? event.requiredSkills : []),
      ]

      return searchableParts.some((part) => normalizeText(part).includes(query))
    })

    const sorted = [...filtered]
    if (sortBy === 'Əlifba sırası ilə (A-Z)') {
      sorted.sort((a, b) => a.title.localeCompare(b.title, 'az'))
    } else if (sortBy === 'Ən yeni əlavə edilənlər') {
      sorted.sort((a, b) => b.id - a.id)
    } else {
      sorted.sort((a, b) => a.id - b.id)
    }

    return sorted
  }, [searchQuery, selectedCategory, selectedDate, selectedFormat, sortBy])

  const visibleEvents = filteredAndSortedEvents.slice(0, visibleCount)
  const hasMore = filteredAndSortedEvents.length > visibleCount
  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCategory !== 'all' ||
    selectedDate !== 'Bütün tarixlər' ||
    selectedFormat !== 'Hamısı'

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Page Header (UX Copywriting Section 2, Page 1) */}
      <div>
        <h1 className="font-heading text-3xl font-bold text-dark sm:text-4xl">
          Tədbirlər
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-dark/75 sm:text-base">
          Universitet daxilində və tələbə icmalarında keçirilən hakaton, seminar, təlim və görüşləri kəşf edin, komandanızı qurun və iştirak edin.
        </p>
      </div>

      {/* Search & Filter Panel (UX Copywriting Section 2, Pages 1-2 + Figma 86:10) */}
      <div className="mt-7 rounded-2xl border border-primary/20 bg-surface p-4 sm:p-6">
        {/* Search Row */}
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
                onChange={handleInputChange}
                placeholder="Tədbir adı, mövzu və ya açar söz daxil edin..."
                className="w-full rounded-xl border border-primary/30 bg-white py-3 pr-10 pl-11 text-sm text-dark placeholder:text-dark/45 transition focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={() => {
                    setInputValue('')
                    setSearchQuery('')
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

        {/* Dropdown Filters Row matching Figma ("Tarix", "Kateqoriya") + Copy Doc ("Məkan və format", "Sırala:", "Filtrləri təmizlə") */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
              onChange={(e) => {
                setSelectedCategory(e.target.value)
                setVisibleCount(INITIAL_VISIBLE_COUNT)
              }}
              className="w-full rounded-xl border border-primary/30 bg-white px-3.5 py-2.5 text-sm text-dark focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
            >
              <option value="all">Bütün kateqoriyalar</option>
              {eventCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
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

        {/* Filter Footer Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 pt-3 text-xs text-dark/70">
          <span>Aktiv tədbirlər: {filteredAndSortedEvents.length}</span>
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

      {/* Events 3-Column Grid (matching Figma 86:10) or Empty State (UX Copywriting Page 2) */}
      {visibleEvents.length > 0 ? (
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
            Uyğun tədbir tapılmadı
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-dark/75">
            Seçdiyiniz filtrlərə və ya axtarış sorğusuna uyğun aktiv tədbir yoxdur. Axtarış sözünü dəyişin və ya filtrləri təmizləyin.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-5 cursor-pointer rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-dark"
          >
            Filtrləri təmizlə
          </button>
        </div>
      )}
    </section>
  )
}

export default Events
