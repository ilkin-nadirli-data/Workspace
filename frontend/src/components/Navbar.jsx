import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, LogOut, Menu, User, X } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/api'

const navItems = [
  { label: 'Ana səhifə', to: '/', end: true },
  { label: 'Bacarıqlar', to: '/skills' },
  { label: 'Tədbirlər', to: '/events' },
  { label: 'Elan yerləşdirmə', to: '/post' },
]

function formatNotifTime(value) {
  if (!value) return ''
  const dt = new Date(value)
  if (Number.isNaN(dt.getTime())) return ''
  return dt.toLocaleString('az-AZ', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const { user, token, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const notifContainerRef = useRef(null)

  const closeMenu = () => setMobileOpen(false)

  const refreshNotifications = useCallback(() => {
    if (!isAuthenticated || !token) return
    getNotifications(25)
      .then((res) => {
        if (!res) return
        setNotifications(
          Array.isArray(res.notifications) ? res.notifications : []
        )
        setUnreadCount(
          typeof res.unread_count === 'number' ? res.unread_count : 0
        )
      })
      .catch(() => {})
  }, [isAuthenticated, token])

  useEffect(() => {
    if (!isAuthenticated || !token) return
    let active = true

    const fetchLatest = () => {
      getNotifications(25)
        .then((res) => {
          if (!active || !res) return
          setNotifications(
            Array.isArray(res.notifications) ? res.notifications : []
          )
          setUnreadCount(
            typeof res.unread_count === 'number' ? res.unread_count : 0
          )
        })
        .catch(() => {})
    }

    fetchLatest()
    const intervalId = window.setInterval(fetchLatest, 30000)
    window.addEventListener('fifsspace:notifications-refresh', fetchLatest)

    return () => {
      active = false
      window.clearInterval(intervalId)
      window.removeEventListener('fifsspace:notifications-refresh', fetchLatest)
    }
  }, [isAuthenticated, token, location.pathname])

  useEffect(() => {
    if (!notifOpen) return
    const handleOutsideClick = (e) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target)
      ) {
        setNotifOpen(false)
      }
    }
    const handleEscape = (e) => {
      if (e.key === 'Escape') setNotifOpen(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [notifOpen])

  const handleToggleNotifDropdown = () => {
    const next = !notifOpen
    setNotifOpen(next)
    if (next) {
      refreshNotifications()
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      setUnreadCount(0)
    } catch {
      // ignore transient network errors
    }
  }

  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      try {
        await markNotificationRead(notif.id)
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
        )
        setUnreadCount((prev) => Math.max(0, prev - 1))
      } catch {
        // continue navigation even if read update fails
      }
    }
    setNotifOpen(false)
    closeMenu()
    if (notif.link) {
      navigate(notif.link)
    }
  }

  const handleLogout = () => {
    setNotifOpen(false)
    setNotifications([])
    setUnreadCount(0)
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

        {/* Right Actions (Notification Bell + Desktop Auth / Mobile Hamburger) */}
        <div className="flex items-center gap-2 sm:gap-3" ref={notifContainerRef}>
          {isAuthenticated && user && (
            <div className="relative">
              <button
                type="button"
                onClick={handleToggleNotifDropdown}
                aria-label="Bildirişlər"
                aria-expanded={notifOpen}
                className="relative inline-flex cursor-pointer items-center justify-center rounded-xl bg-dark/35 p-2.5 text-white transition-colors hover:bg-dark/55 focus:ring-2 focus:ring-light/60 focus:outline-none"
              >
                <Bell className="h-5 w-5 text-light" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-light px-1 font-heading text-[11px] font-bold text-dark shadow-xs ring-2 ring-primary">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2.5 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-primary/25 bg-white text-dark shadow-xl sm:w-96">
                  <div className="flex items-center justify-between border-b border-primary/15 bg-surface px-4 py-3">
                    <span className="font-heading text-sm font-bold text-dark">
                      Bildirişlər
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-primary transition-colors hover:text-dark"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>Hamısını oxunmuş et</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-88 divide-y divide-primary/10 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-dark/60">
                        Hələ bildirişiniz yoxdur.
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => handleNotificationClick(notif)}
                          className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface ${
                            !notif.is_read ? 'bg-light/30' : 'bg-white'
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              !notif.is_read ? 'bg-primary' : 'bg-transparent'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p
                                className={`truncate text-xs ${
                                  !notif.is_read
                                    ? 'font-bold text-dark'
                                    : 'font-semibold text-dark/80'
                                }`}
                              >
                                {notif.title}
                              </p>
                              <span className="shrink-0 text-[10px] text-dark/55">
                                {formatNotifTime(notif.created_at)}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-dark/75">
                              {notif.message}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Desktop Auth Area */}
          <div className="hidden md:flex md:items-center md:gap-2.5">
            {isAuthenticated && user ? (
              <>
                <Link
                  to="/profile"
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors ${
                    location.pathname === '/profile'
                      ? 'bg-dark text-light font-semibold shadow-2xs'
                      : 'bg-dark/35 text-white hover:bg-dark/55'
                  }`}
                >
                  <User className="h-4 w-4 text-light" />
                  <span className="max-w-[150px] truncate">{user.full_name}</span>
                </Link>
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
                  <Link
                    to="/profile"
                    onClick={closeMenu}
                    className="flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-2.5 text-sm text-white transition-colors hover:bg-white/18"
                  >
                    <User className="h-4 w-4 shrink-0 text-light" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{user.full_name}</p>
                      <p className="truncate text-xs text-white/65">{user.email}</p>
                    </div>
                  </Link>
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
