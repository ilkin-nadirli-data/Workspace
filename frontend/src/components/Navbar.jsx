import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'

const navItems = [
  { label: 'Ana səhifə', to: '/', end: true },
  { label: 'Bacarıqlar', to: '/skills' },
  { label: 'Tədbirlər', to: '/events' },
  { label: 'Elan yerləşdirmə', to: '/post' },
]

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const closeMenu = () => setMobileOpen(false)

  return (
    <header className="sticky top-0 z-50 w-full border-b border-dark/15 bg-primary text-white shadow-xs">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          onClick={closeMenu}
          className="flex items-center gap-2.5 font-heading text-2xl font-bold tracking-tight text-white transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light font-heading text-base font-bold text-dark shadow-2xs">
            UG
          </span>
          <span>UniGroup</span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden md:flex md:items-center md:gap-2 lg:gap-4"
          aria-label="Əsas naviqasiya"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-150 lg:text-[15px] ${
                  isActive
                    ? 'bg-dark text-light font-semibold shadow-2xs'
                    : 'text-white/90 hover:bg-white/12 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Giriş Button */}
        <div className="hidden md:flex md:items-center">
          <Link
            to="/login"
            className="inline-flex items-center justify-center rounded-xl bg-light px-6 py-2.5 font-heading text-sm font-semibold text-dark shadow-2xs transition-colors duration-150 hover:bg-white focus:ring-2 focus:ring-light/60 focus:outline-none"
          >
            Giriş
          </Link>
        </div>

        {/* Mobile Hamburger Button (<768px) */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Menyunu bağla' : 'Menyunu aç'}
          className="inline-flex cursor-pointer items-center justify-center rounded-xl p-2 text-white transition-colors hover:bg-white/15 focus:ring-2 focus:ring-light/50 focus:outline-none md:hidden"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/15 bg-dark px-4 pt-3 pb-5 shadow-lg md:hidden">
          <nav className="flex flex-col gap-1.5" aria-label="Mobil naviqasiya">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary font-semibold text-light'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="mt-2 border-t border-white/10 pt-3">
              <Link
                to="/login"
                onClick={closeMenu}
                className="flex w-full items-center justify-center rounded-xl bg-light px-4 py-2.5 font-heading text-sm font-semibold text-dark transition-colors hover:bg-white"
              >
                Giriş
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

export default Navbar
