import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FileText, Heart, LayoutDashboard, Menu, X } from 'lucide-react';

interface ShellLayoutProps {
  children: ReactNode;
  githubUrl?: string;
  sponsorUrl?: string;
}

export function ShellLayout({
  children,
  githubUrl = 'https://github.com/abdulkadir-in/neargrab',
  sponsorUrl = 'https://github.com/sponsors/abdulkadir-in',
}: ShellLayoutProps) {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isDashboard = location.pathname === '/';
  const isBlogs = location.pathname.startsWith('/blog');

  return (
    <div className="min-h-screen w-full bg-[#141416] p-2 sm:p-3 flex flex-col">
      <div className="flex flex-1 flex-col w-full">
        {/* Top Dark Navbar */}
        <header className="relative flex items-center justify-between px-3 py-2.5 sm:px-5 sm:py-3">
          {/* Brand Mark */}
          <Link
            to="/"
            className="flex items-center text-[20px] sm:text-[22px] font-bold tracking-[-0.03em] text-white"
          >
            <span>neargrab</span>
            <span className="ml-0.5 inline-block h-2 w-2 rounded-full bg-[#DDF247]" />
          </Link>

          {/* Center Tabs (Desktop) */}
          <nav className="hidden md:flex items-center gap-2">
            <Link
              to="/"
              className={`relative flex items-center gap-2 rounded-full px-4 py-1.5 text-[14px] font-medium transition-colors ${
                isDashboard
                  ? 'bg-[#252529] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Dashboard</span>
              {isDashboard && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-[15px] left-1/2 -translate-x-1/2 h-0 w-0 border-x-[7px] border-b-[7px] border-x-transparent border-b-white"
                />
              )}
            </Link>

            <Link
              to="/blog"
              className={`relative flex items-center gap-2 rounded-full px-4 py-1.5 text-[14px] font-medium transition-colors ${
                isBlogs
                  ? 'bg-[#252529] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <FileText className="h-4 w-4" />
              <span>Blogs</span>
              {isBlogs && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-[15px] left-1/2 -translate-x-1/2 h-0 w-0 border-x-[7px] border-b-[7px] border-x-transparent border-b-white"
                />
              )}
            </Link>
          </nav>

          {/* Right Actions (Desktop) */}
          <div className="hidden md:flex items-center gap-2.5">
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub Repository"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-[#1F1F23] text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
              </svg>
            </a>
            <a
              href={sponsorUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-full bg-[#DDF247] px-4 py-1.5 text-[13.5px] font-semibold text-[#141416] transition-transform hover:-translate-y-0.5"
            >
              <Heart className="h-3.5 w-3.5 fill-[#141416]" />
              <span>Sponsor</span>
            </a>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation"
            className="flex md:hidden h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-[#1F1F23] text-white"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </header>

        {/* Mobile Collapsible Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute left-2 right-2 top-[72px] z-50 rounded-2xl border border-zinc-800 bg-[#1C1C20] p-3 space-y-2 shadow-2xl">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
                isDashboard ? 'bg-[#2A2A30] text-white' : 'text-zinc-400'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
            <Link
              to="/blog"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
                isBlogs ? 'bg-[#2A2A30] text-white' : 'text-zinc-400'
              }`}
            >
              <FileText className="h-4 w-4" />
              Blogs
            </Link>
            <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-[#252529] py-2 text-xs font-medium text-white"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
                </svg>
                GitHub
              </a>
              <a
                href={sponsorUrl}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#DDF247] py-2 text-xs font-semibold text-[#141416]"
              >
                <Heart className="h-3.5 w-3.5 fill-[#141416]" />
                Sponsor
              </a>
            </div>
          </div>
        )}

        {/* Inner White Sheet with Dot Grid */}
        <main className="bg-dot-grid flex-1 rounded-[18px] sm:rounded-[22px] border border-[#141416]/10 p-4 sm:p-6 md:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
