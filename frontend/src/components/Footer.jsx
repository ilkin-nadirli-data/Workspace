import { Link } from 'react-router-dom'

const quickLinks = [
  { label: 'Ana səhifə', to: '/' },
  { label: 'Bacarıqlar', to: '/skills' },
  { label: 'Tədbirlər', to: '/events' },
  { label: 'Elan yerləşdirmə', to: '/post' },
  { label: 'Giriş', to: '/login' },
  { label: 'Qeydiyyat', to: '/register' },
]

function Footer() {
  return (
    <footer className="border-t border-primary/15 bg-dark text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          {/* Brand Info */}
          <div className="max-w-sm">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-heading text-xl font-bold tracking-tight text-white transition-opacity hover:opacity-90"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-light font-heading text-base font-bold text-dark">
                B
              </span>
              <span>Bridge</span>
            </Link>
            <p className="mt-2.5 text-sm leading-relaxed text-white/75">
              Qarabağ Universiteti tələbələri üçün bacarıq mübadiləsi, əməkdaşlıq və tədbirlər platforması.
            </p>
          </div>

          {/* Quick Navigation Links */}
          <nav aria-label="Sürətli keçidlər">
            <ul className="flex flex-wrap gap-x-6 gap-y-2.5 text-sm font-medium text-white/80">
              {quickLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="transition-colors hover:text-light"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-8 border-t border-white/10 pt-6 text-center text-xs text-white/65 sm:text-left">
          <p>© 2026 Qarabağ Universiteti Tələbə Platforması</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
