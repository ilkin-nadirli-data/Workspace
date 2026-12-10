import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X, LogIn } from 'lucide-react'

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
    <header className="sticky top-0 z-50 w-full border-b border-primary/15 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          onClick={closeMenu}
          className="flex items-center gap-2.5 font-heading text-2xl font-bold tracking-tight text-dark transition-colors hover:text-primary"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary font-heading text-lg font-bold text-white shadow-sm">
            B
          </span>
          <span>Bridge</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex md:items-center md:gap-1 lg:gap-2" aria-label="Əsas naviqasiya">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-light/70 font-semibold text-dark shadow-xs'
                    : 'text-dark/75 hover:bg-light/35 hover:text-dark'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Login Button */}
        <div className="hidden md:flex md:items-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-dark focus:ring-2 focus:ring-primary/40 focus:outline-none"
          >
            <LogIn className="h-4 w-4" />
            <span>Giriş</span>
          </Link>
        </div>

        {/* Mobile Hamburger Button (<768px) */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Menyunu bağla' : 'Menyunu aç'}
          className="inline-flex items-center justify-center rounded-lg p-2 text-dark transition-colors hover:bg-light/40 focus:ring-2 focus:ring-primary/40 focus:outline-none md:hidden"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Navigation Menu */}
      {mobileOpen && (
        <div className="border-t border-primary/15 bg-white px-4 pt-3 pb-4 shadow-lg md:hidden">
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
                      ? 'bg-light/80 font-semibold text-dark'
                      : 'text-dark/80 hover:bg-light/35 hover:text-dark'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="mt-2 border-t border-primary/10 pt-3">
              <Link
                to="/login"
                onClick={closeMenu}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-dark"
              >
                <LogIn className="h-4 w-4" />
                <span>Giriş</span>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

export default Navbar
