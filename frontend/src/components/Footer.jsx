import { Link } from 'react-router-dom'

const footerLinks = [
  { label: 'Ana səhifə', to: '/' },
  { label: 'Bacarıqlar', to: '/skills' },
  { label: 'Tədbirlər', to: '/events' },
  { label: 'Elan yerləşdirmə', to: '/post' },
]

function Footer() {
  return (
    <footer className="border-t border-primary/20 bg-dark text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          {/* Brand */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 font-heading text-xl font-bold tracking-tight text-white transition-opacity hover:opacity-90"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-light font-heading text-sm font-bold text-dark">
              FS
            </span>
            <span>FİFSSPACE</span>
          </Link>

          {/* Dot-separated Quick Navigation Links matching Figma */}
          <nav aria-label="Alt naviqasiya">
            <ul className="flex flex-wrap items-center gap-y-2 text-sm font-medium text-white/85 sm:text-base">
              {footerLinks.map((link, index) => (
                <li key={link.to} className="flex items-center">
                  {index > 0 && (
                    <span className="mx-3 text-primary-60" aria-hidden="true">
                      ·
                    </span>
                  )}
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

        <div className="mt-7 border-t border-white/10 pt-6 text-sm text-white/70">
          <p>© 2026 FİFSSPACE — Qarabağ Universiteti Tələbə Platforması</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
