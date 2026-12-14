import { Link } from 'react-router-dom'
import { ArrowRight, PlusCircle, Code2, Rocket, Cpu, Layers } from 'lucide-react'
import { categories, mockData, mockSkills, mockEvents, getCategoryName } from '../data/mockData'
import SkillCard from '../components/SkillCard'
import EventCard from '../components/EventCard'

const featuredCategories = categories.slice(0, 6)

function Home() {
  const latestSkills = mockSkills.slice(0, 3)
  const upcomingEvents = mockEvents.slice(0, 3)
  const heroHighlights = [mockData[0], mockData[1], mockData[6]].filter(Boolean)
  const heroIcons = [Code2, Rocket, Cpu]

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section matching Figma (56:19) + UX Copywriting Document (Page 11) */}
      <section className="border-b border-primary/15 bg-surface pt-10 pb-14 sm:pt-14 sm:pb-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
          {/* Left Column */}
          <div>
            <span className="inline-flex items-center gap-2 rounded-lg border border-primary/25 bg-light/60 px-3.5 py-1.5 text-xs font-semibold text-dark">
              <Layers className="h-3.5 w-3.5 text-primary" />
              <span>UniGroup — Qarabağ Universiteti</span>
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

          {/* Right Column Visual Showcase Card matching Figma Rectangle 3 */}
          <div className="rounded-3xl border border-primary/25 bg-dark p-6 text-white shadow-lg sm:p-8">
            <div className="flex items-center justify-between border-b border-white/12 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light font-heading text-sm font-bold text-dark">
                  UG
                </span>
                <div>
                  <p className="font-heading text-sm font-semibold text-white">UniGroup Platforması</p>
                  <p className="text-xs text-white/65">Aktiv layihə və tədbir elanları</p>
                </div>
              </div>
              <span className="rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-light">
                {mockData.length} elan
              </span>
            </div>

            <div className="mt-5 space-y-3">
              {heroHighlights.map((entry, idx) => {
                const IconComp = heroIcons[idx] || Code2
                return (
                  <div
                    key={entry.id}
                    className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/8 p-3.5"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-light text-dark">
                      <IconComp className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{entry.title}</p>
                      <p className="truncate text-xs text-white/70">
                        {getCategoryName(entry.categoryId)} · {entry.requiredSkills.slice(0, 2).join(', ')}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-primary/70 px-2.5 py-1 text-[11px] font-semibold text-light">
                      {entry.buttonText}
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/12 pt-4 text-center">
              <div className="rounded-xl bg-white/6 px-2 py-2.5">
                <p className="font-heading text-lg font-bold text-light">{mockData.length}</p>
                <p className="text-[11px] text-white/70">Aktiv elan</p>
              </div>
              <div className="rounded-xl bg-white/6 px-2 py-2.5">
                <p className="font-heading text-lg font-bold text-light">{categories.length}</p>
                <p className="text-[11px] text-white/70">Kateqoriya</p>
              </div>
              <div className="rounded-xl bg-white/6 px-2 py-2.5">
                <p className="font-heading text-lg font-bold text-light">{mockEvents.length}</p>
                <p className="text-[11px] text-white/70">Tədbir</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Quick Navigation (UX Copywriting Page 11: "Kateqoriyalar üzrə keçid") */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold text-dark sm:text-xl">
            Kateqoriyalar üzrə keçid
          </h2>
          <Link
            to="/skills"
            className="text-sm font-semibold text-primary transition-colors hover:text-dark"
          >
            Bütün elanlar →
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {featuredCategories.map((cat) => (
            <Link
              key={cat.id}
              to={`/skills?category=${cat.id}`}
              className="rounded-xl border border-primary/25 bg-surface px-4 py-2 text-sm font-medium text-dark transition-colors hover:border-primary hover:bg-light/55"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Latest Skills & Project Listings Section matching Figma (81:18) */}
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

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {latestSkills.map((skill) => (
            <SkillCard key={skill.id} skill={skill} />
          ))}
        </div>
      </section>

      {/* Upcoming Events Section matching Figma (81:46) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-semibold text-dark sm:text-3xl">
              Yaxınlaşan tədbirlər
            </h2>
            <p className="mt-1 text-sm text-dark/70">
              Universitet daxilində və tələbə icmalarında keçirilən hakaton, seminar, təlim və görüşlər.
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

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {upcomingEvents.map((event) => (
            <EventCard key={event.id} event={event} layout="vertical" />
          ))}
        </div>
      </section>
    </div>
  )
}

export default Home
