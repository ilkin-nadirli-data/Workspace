import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X, User, LogOut } from 'lucide-react'
import { useAuth } from '../context/useAuth'

const navItems = [
  { label: 'Ana səhifə', to: '/', end: true },
  { label: 'Bacarıqlar', to: '/skills' },
  { label: 'Tədbirlər', to: '/events' },
  { label: 'Elan yerləşdirmə', to: '/post' },
]

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()

  const closeMenu = () => setMobileOpen(false)

  const handleLogout = () => {
    logout()
    closeMenu()
    navigate('/')
  }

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
            FS
          </span>
          <span>FİFSSPACE</span>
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

        {/* Desktop Auth Area */}
        <div className="hidden md:flex md:items-center md:gap-3">
          {isAuthenticated && user ? (
            <>
              <div className="flex items-center gap-2 rounded-xl bg-dark/35 px-3.5 py-2 text-xs font-medium text-white">
                <User className="h-4 w-4 text-light" />
                <span className="max-w-[160px] truncate">{user.full_name}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-light px-4 py-2 font-heading text-sm font-semibold text-dark shadow-2xs transition-colors duration-150 hover:bg-white focus:ring-2 focus:ring-light/60 focus:outline-none"
              >
                <LogOut className="h-4 w-4" />
                <span>Çıxış</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-xl bg-light px-6 py-2.5 font-heading text-sm font-semibold text-dark shadow-2xs transition-colors duration-150 hover:bg-white focus:ring-2 focus:ring-light/60 focus:outline-none"
            >
              Giriş
            </Link>
          )}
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
              {isAuthenticated && user ? (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5 rounded-xl bg-white/8 px-4 py-2.5 text-sm text-white">
                    <User className="h-4 w-4 shrink-0 text-light" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{user.full_name}</p>
                      <p className="truncate text-xs text-white/65">{user.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-light px-4 py-2.5 font-heading text-sm font-semibold text-dark transition-colors hover:bg-white"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Çıxış</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="flex w-full items-center justify-center rounded-xl bg-light px-4 py-2.5 font-heading text-sm font-semibold text-dark transition-colors hover:bg-white"
                >
                  Giriş
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

export default Navbar
