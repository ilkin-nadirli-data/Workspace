import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  PlusCircle,
  Code2,
  Rocket,
  Cpu,
  Layers,
  AlertCircle,
  Calendar,
} from 'lucide-react'
import {
  allSkillFilterCategories,
  eventCategories,
  skillCategories,
  uiMessages,
} from '../data/mockData'
import { useAuth } from '../context/useAuth'
import { getEvents, getMyApplications, getSkills } from '../services/api'
import SkillCard from '../components/SkillCard'
import EventCard from '../components/EventCard'

const heroIcons = [Rocket, Code2, Cpu]

function Home() {
  const { isAuthenticated, token } = useAuth()
  const [skills, setSkills] = useState([])
  const [events, setEvents] = useState([])
  const [totalSkillsCount, setTotalSkillsCount] = useState(0)
  const [totalEventsCount, setTotalEventsCount] = useState(0)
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
    let active = true
    const skipCache = reloadTick > 0
    Promise.all([
      getSkills('', '', '', 1, 6, { skipCache }),
      getEvents('', '', '', 1, 6, { skipCache }),
    ])
      .then(([skillsData, eventsData]) => {
        if (!active) return
        setSkills(skillsData.items)
        setTotalSkillsCount(skillsData.total)
        setEvents(eventsData.items)
        setTotalEventsCount(eventsData.total)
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
  }, [reloadTick])

  const handleRetry = () => {
    setLoading(true)
    setError('')
    setReloadTick((n) => n + 1)
  }

  const handleSkillUpdated = (updated) => {
    setSkills((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
  }

  const handleSkillDeleted = (deletedId) => {
    setSkills((prev) => prev.filter((s) => s.id !== deletedId))
    setTotalSkillsCount((prev) => Math.max(0, prev - 1))
  }

  const latestSkills = skills.slice(0, 3)
  const upcomingEvents = events.slice(0, 3)
  const heroHighlights = [...skills.slice(0, 2), ...events.slice(0, 1)]
  const totalCategoryCount =
    allSkillFilterCategories.length + eventCategories.length

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="border-b border-primary/15 bg-surface pt-10 pb-14 sm:pt-14 sm:pb-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
          {/* Left Column */}
          <div>
            <span className="inline-flex items-center gap-2 rounded-lg border border-primary/25 bg-light/60 px-3.5 py-1.5 text-xs font-semibold text-dark">
              <Layers className="h-3.5 w-3.5 text-primary" />
              <span>FİFSSPACE — Qarabağ Universiteti</span>
            </span>

            <h1 className="mt-5 font-heading text-3xl leading-tight font-bold text-dark sm:text-4xl lg:text-[42px]">
              Universitet tələbələri üçün layihə, komanda və tədbir platforması
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-dark/75 sm:text-lg">
              Bacarıqlarınızı paylaşın, ideyalarınız üçün komanda yoldaşları tapın və tələbə tədbirlərinə qoşulun.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/skills"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-dark focus:ring-2 focus:ring-primary/40 focus:outline-none"
              >
                <span>Elanlara bax</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/post"
                className="inline-flex items-center gap-2 rounded-xl border border-primary/35 bg-white px-6 py-3.5 text-sm font-semibold text-dark transition-colors hover:border-primary hover:bg-light/40 focus:ring-2 focus:ring-primary/40 focus:outline-none"
              >
                <PlusCircle className="h-4 w-4 text-primary" />
                <span>Elan yarat</span>
              </Link>
            </div>
          </div>

          {/* Right Column Visual Showcase Card */}
          <div className="rounded-3xl border border-primary/25 bg-dark p-6 text-white shadow-lg sm:p-8">
            <div className="flex items-center justify-between border-b border-white/12 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light font-heading text-sm font-bold text-dark">
                  FS
                </span>
                <div>
                  <p className="font-heading text-sm font-semibold text-white">
                    FİFSSPACE Platforması
                  </p>
                  <p className="text-xs text-white/65">Canlı universitet icması</p>
                </div>
              </div>
              <span className="rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-light">
                {loading ? '...' : `${totalSkillsCount + totalEventsCount} aktiv elan`}
              </span>
            </div>

            <div className="mt-5 space-y-3">
              {loading ? (
                [0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-16 animate-pulse rounded-2xl bg-white/10"
                  />
                ))
              ) : heroHighlights.length > 0 ? (
                heroHighlights.map((entry, idx) => {
                  const IconComp = heroIcons[idx] || Code2
                  const subtitle = entry.author
                    ? `${entry.category} · ${entry.work_format || entry.author.full_name}`
                    : `${entry.category} · ${entry.date || entry.location || ''}`
                  return (
                    <div
                      key={`${entry.category}-${entry.id}`}
                      className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/8 p-3.5"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-light text-dark">
                        <IconComp className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">
                          {entry.title}
                        </p>
                        <p className="truncate text-xs text-white/70">{subtitle}</p>
                      </div>
                    </div>
                  )
                })
              ) : (
                <p className="py-6 text-center text-xs text-white/70">
                  Hazırda aktiv elan yoxdur.
                </p>
              )}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/12 pt-4 text-center">
              <div className="rounded-xl bg-white/6 px-2 py-2.5">
                <p className="font-heading text-lg font-bold text-light">
                  {loading ? '-' : totalSkillsCount}
                </p>
                <p className="text-[11px] text-white/70">Bacarıq elanı</p>
              </div>
              <div className="rounded-xl bg-white/6 px-2 py-2.5">
                <p className="font-heading text-lg font-bold text-light">
                  {totalCategoryCount}
                </p>
                <p className="text-[11px] text-white/70">Kateqoriya</p>
              </div>
              <div className="rounded-xl bg-white/6 px-2 py-2.5">
                <p className="font-heading text-lg font-bold text-light">
                  {loading ? '-' : totalEventsCount}
                </p>
                <p className="text-[11px] text-white/70">Tədbir</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Error Banner */}
      {error && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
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
        </section>
      )}

      {/* Separated Categories Quick Navigation */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Skill Categories */}
          <div className="rounded-2xl border border-primary/15 bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-semibold text-dark sm:text-lg">
                Bacarıq kateqoriyaları
              </h2>
              <Link
                to="/skills"
                className="text-xs font-semibold text-primary hover:text-dark"
              >
                Bütün elanlar →
              </Link>
            </div>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {skillCategories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/skills?category=${encodeURIComponent(cat.name)}`}
                  className="rounded-xl border border-primary/25 bg-white px-3.5 py-2 text-xs font-semibold text-dark transition-colors hover:border-primary hover:bg-light/55 sm:text-sm"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Event Categories */}
          <div className="rounded-2xl border border-primary/15 bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-semibold text-dark sm:text-lg">
                Tədbir növləri
              </h2>
              <Link
                to="/events"
                className="text-xs font-semibold text-primary hover:text-dark"
              >
                Bütün tədbirlər →
              </Link>
            </div>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {eventCategories.slice(0, 6).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/events?category=${encodeURIComponent(cat.name)}`}
                  className="rounded-xl border border-primary/25 bg-white px-3.5 py-2 text-xs font-semibold text-dark transition-colors hover:border-primary hover:bg-light/55 sm:text-sm"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Latest Skills Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-semibold text-dark sm:text-3xl">
              Ən yeni bacarıq elanları
            </h2>
            <p className="mt-1 text-sm text-dark/70">
              Layihə, komanda və bacarıq paylaşımı üzrə aktiv tələbə elanları.
            </p>
          </div>
          <Link
            to="/skills"
            className="inline-flex items-center gap-1.5 rounded-xl border border-primary/25 bg-surface px-4 py-2 text-sm font-semibold text-dark transition-colors hover:bg-light/55"
          >
            <span>Hamısına bax</span>
            <ArrowRight className="h-4 w-4 text-primary" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-primary/15 bg-surface"
              />
            ))}
          </div>
        ) : latestSkills.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {latestSkills.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                hasApplied={isAuthenticated && appliedSkillIds.has(skill.id)}
                onApplied={(skillId) =>
                  setAppliedSkillIds((prev) => new Set([...prev, skillId]))
                }
                onUpdated={handleSkillUpdated}
                onDeleted={handleSkillDeleted}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-surface px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light/70 text-primary">
              <Layers className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-heading text-lg font-bold text-dark">
              Hələ elan yerləşdirilməyib
            </h3>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-dark/70">
              Hazırda platformada aktiv bacarıq və ya layihə elanı yoxdur. Yeni elan əlavə edərək komanda yoldaşları tapa bilərsiniz.
            </p>
            <Link
              to="/post"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-dark"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Elan yarat</span>
            </Link>
          </div>
        )}
      </section>

      {/* Upcoming Events Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-semibold text-dark sm:text-3xl">
              Yaxınlaşan tədbirlər
            </h2>
            <p className="mt-1 text-sm text-dark/70">
              Universitet daxilində və tələbə icmalarında keçirilən hakaton, seminar, vörkşop və təlimlər.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 rounded-xl border border-primary/25 bg-surface px-4 py-2 text-sm font-semibold text-dark transition-colors hover:bg-light/55"
          >
            <span>Hamısına bax</span>
            <ArrowRight className="h-4 w-4 text-primary" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-primary/15 bg-surface"
              />
            ))}
          </div>
        ) : upcomingEvents.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcomingEvents.map((event) => (
              <EventCard key={event.id} event={event} layout="vertical" />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-surface px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light/70 text-primary">
              <Calendar className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-heading text-lg font-bold text-dark">
              {uiMessages.empty.no_events.title}
            </h3>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-dark/70">
              {uiMessages.empty.no_events.message}
            </p>
            <Link
              to="/post"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-dark"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Elan yarat</span>
            </Link>
          </div>
        )}
      </section>
    </div>
  )
}

export default Home
