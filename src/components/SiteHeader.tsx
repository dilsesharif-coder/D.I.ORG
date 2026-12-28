import { useState } from 'react';
import { ExternalLink, Menu, Moon, Sun, X } from 'lucide-react';
import { SMIS_EXTERNAL_URL } from '../lib/firebase';
import type { PageRoute, UserProfile } from '../types/domain';

interface SiteHeaderProps {
  route: PageRoute;
  onNavigate: (route: PageRoute) => void;
  currentUser: UserProfile | null;
  demoRole: UserProfile['role'] | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function SiteHeader({ route, onNavigate, currentUser, demoRole, theme, onToggleTheme }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; target: PageRoute }[] = [
    { label: 'Explore', target: 'explore' },
    { label: 'Live Classes', target: 'live-classes' },
    { label: 'Library', target: 'digital-library' },
    { label: 'Uganda NCDC Hub', target: 'uganda-curriculum' },
    { label: 'Uniforms', target: 'uniforms' },
    { label: 'About', target: 'about' },
  ];

  const dashboardTarget: PageRoute = (() => {
    const role = currentUser?.role || demoRole;
    if (role === 'super_admin' || role === 'admin' || role === 'course_admin') return 'admin-dashboard';
    if (role === 'teacher') return 'teacher-dashboard';
    if (role === 'parent') return 'parent-dashboard';
    return 'student-dashboard';
  })();

  const handleNav = (target: PageRoute) => {
    onNavigate(target);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#DCE1DA]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark with Official Logo */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 font-display text-lg md:text-xl font-semibold tracking-tight text-[#0D3B26] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C99A2E]"
        >
          <img
            src="/assets/aistudio/DILSE_LOGO_6e3e245c.png"
            alt="DILSE Logo"
            className="w-9 h-9 object-contain"
          />
          <span>DILSE Smart Learning</span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#111614]"
        >
          {navItems.map((item) => {
            const active = route === item.target;
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNav(item.target)}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 ${
                  active
                    ? 'border-[#C99A2E] text-[#0D3B26]'
                    : 'border-transparent text-[#4A5952] hover:text-[#0D3B26]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <a
            href={SMIS_EXTERNAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 py-1 text-sm font-semibold text-[#0D3B26] border-b-2 border-[#C99A2E] hover:text-[#A67B1B] whitespace-nowrap shrink-0 transition-colors"
          >
            DILSE SCHOOLS SMIS
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </nav>

        {/* Zone 3: Theme Toggle + Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={theme === 'dark'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            className="inline-flex items-center justify-center w-9 h-9 border border-[#DCE1DA] dark:border-[#283A31] text-[#0D3B26] dark:text-[#EAB308] hover:bg-[#F2F4F0] dark:hover:bg-[#1A2821] transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99A2E]"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {currentUser || demoRole ? (
            <button
              type="button"
              onClick={() => handleNav(dashboardTarget)}
              className="hidden sm:inline-flex items-center px-5 py-2.5 bg-[#0D3B26] text-white text-sm font-medium hover:bg-[#082618] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99A2E]"
            >
              Dashboard
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('login')}
              className="hidden sm:inline-flex items-center px-5 py-2.5 bg-[#0D3B26] text-white text-sm font-medium hover:bg-[#082618] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99A2E]"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 text-[#0D3B26] hover:bg-[#F2F4F0] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#DCE1DA] bg-white px-5 py-4 space-y-4">
          <div className="flex flex-col space-y-1">
            {navItems.map((item) => (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNav(item.target)}
                className="text-left py-2.5 text-sm font-medium text-[#111614] border-b border-[#F2F4F0] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('recorded-lessons')}
              className="text-left py-2.5 text-sm font-medium text-[#111614] border-b border-[#F2F4F0] cursor-pointer"
            >
              Recorded Lessons
            </button>
            <button
              type="button"
              onClick={() => handleNav('placement')}
              className="text-left py-2.5 text-sm font-medium text-[#111614] border-b border-[#F2F4F0] cursor-pointer"
            >
              Smart Placement
            </button>
            <button
              type="button"
              onClick={() => handleNav('contact')}
              className="text-left py-2.5 text-sm font-medium text-[#111614] border-b border-[#F2F4F0] cursor-pointer"
            >
              Contact Us
            </button>
          </div>

          <div className="pt-2 border-t border-[#DCE1DA] grid grid-cols-2 gap-2">
            {(['nursery', 'primary', 'secondary', 'tertiary', 'adult'] as PageRoute[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => handleNav(lvl)}
                className="text-left py-2 px-3 bg-[#F2F4F0] text-xs font-medium text-[#0D3B26] capitalize cursor-pointer"
              >
                {lvl === 'adult' ? 'Adult Education' : `${lvl} Education`}
              </button>
            ))}
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <a
              href={SMIS_EXTERNAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 border border-[#C99A2E] text-sm font-semibold text-[#0D3B26]"
            >
              DILSE SCHOOLS SMIS
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => handleNav(currentUser || demoRole ? dashboardTarget : 'login')}
              className="w-full py-2.5 bg-[#0D3B26] text-white text-sm font-medium cursor-pointer"
            >
              {currentUser || demoRole ? 'Open Dashboard' : 'Sign In / Register'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
