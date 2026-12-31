import React, { useState, useEffect } from 'react';
import {
  X,
  Menu,
  ChevronDown,
  ExternalLink,
  Phone,
  Search,
} from 'lucide-react';
import { mainNavigation } from '../../data/navigation';
import type { LanguageType, NavigationItem } from '../../types/index';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../i18n/languages';
import { cn, isExternal, searchShortcutLabel } from '../../lib/utils';
import SearchModal from '../search/SearchModal';

const REPO_URL = 'https://github.com/BetterPuertoPrincesa/betterpuertoprincesa';

function LanguageToggle({
  language,
  onChange,
  className = '',
  tone = 'dark',
}: {
  language: string;
  onChange: (lang: LanguageType) => void;
  className?: string;
  tone?: 'dark' | 'light';
}) {
  return (
    <div className={cn('inline-flex gap-1', className)}>
      {Object.entries(LANGUAGES).map(([code, lang]) => {
        const active = language === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => onChange(code as LanguageType)}
            aria-pressed={active}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-bold transition-colors',
              tone === 'dark'
                ? active
                  ? 'bg-balayong-200 text-gray-900'
                  : 'text-primary-100 hover:bg-primary-700'
                : active
                  ? 'bg-primary-700 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
            )}
          >
            {lang.nativeName}
          </button>
        );
      })}
    </div>
  );
}

// Notification-style "!" badge for nav items that need attention (e.g.
// Mining Watch); the item itself is also filled balayong pink. Lucide only
// ships "!" inside a circle/triangle, so the bare mark is drawn here with
// Lucide's own stroke geometry.
function ImportantBadge({ corner = false }: { corner?: boolean }) {
  const { t } = useTranslation('common');
  return (
    <span
      className={cn(
        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-800 text-white ring-2 ring-white',
        corner ? 'absolute -top-1.5 -right-1.5' : 'ml-2'
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={3.5}
        strokeLinecap="round"
        className="h-3.5 w-3.5"
        aria-hidden="true"
      >
        <path d="M12 5v9" />
        <path d="M12 19h.01" />
      </svg>
      <span className="sr-only">{t('navbar.importantBadge')}</span>
    </span>
  );
}

const HIGHLIGHT_CLASSES =
  'bg-balayong-500 text-white hover:bg-balayong-600 hover:text-white';

const navLabel = (label: string) =>
  `navbar.${label.replace(' ', '').toLowerCase()}`;

// A top-level item stays highlighted on its own pages and on its dropdown
// pages, e.g. Services on /markets and /fare-calculator.
function isSectionActive(item: NavigationItem, pathname: string) {
  if (isExternal(item.href)) return false;
  if (item.href === '/') return pathname === '/';
  const section = `/${item.href.split('/')[1]}`;
  return [section, ...(item.children ?? []).map(c => c.href)].some(
    href => pathname === href || pathname.startsWith(`${href}/`)
  );
}

// Top-level nav items can point to sister sites (e.g. the budget portal);
// those open in a new tab with a small external-link icon.
function NavItemLink({
  href,
  className,
  onClick,
  children,
}: {
  href: string;
  className: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  if (!isExternal(href)) {
    return (
      <Link to={href} className={className} onClick={onClick}>
        {children}
      </Link>
    );
  }
  return (
    <a
      href={href}
      className={className}
      onClick={onClick}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <ExternalLink className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const { t, i18n } = useTranslation('common');
  const { pathname } = useLocation();

  // The home hero has its own search box, so the header one stays out of the
  // way until that box has scrolled off.
  const [heroSearchShown, setHeroSearchShown] = useState(false);
  useEffect(() => {
    const target = document.querySelector('[data-hero-search]');
    if (!target) {
      setHeroSearchShown(false);
      return;
    }
    const observer = new IntersectionObserver(([entry]) =>
      setHeroSearchShown(entry.isIntersecting)
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
    if (isOpen) {
      setActiveMenu(null);
    }
  };

  const closeMenu = () => {
    setIsOpen(false);
    setActiveMenu(null);
  };

  const toggleSubmenu = (label: string) => {
    setActiveMenu(activeMenu === label ? null : label);
  };

  const changeLanguage = (newLanguage: LanguageType) => {
    i18n.changeLanguage(newLanguage);
  };

  return (
    <nav className="sticky top-0 z-50 bg-white">
      {/* Top bar: hotline ticker + meta links + language switcher */}
      {/* Top bar: hotline ticker + minimum wage + search bar + meta links + language switcher */}
      <div className="bg-primary-800 text-primary-100">
        <div className="container mx-auto flex h-11 items-center justify-between gap-2 lg:gap-4 px-4">
          <div className="flex items-center gap-2 lg:gap-3 shrink-0">
            <Link
              to="/hotlines"
              className="flex items-center gap-1.5 text-xs font-bold text-white hover:text-balayong-200"
            >
              <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>911 · {t('navbar.emergency')}</span>
            </Link>
          </div>

          {/* Quick-Search Bar in Top Bar: Spacious, centered, zero main nav collision */}
          <div
            className={`hidden md:flex flex-1 justify-center max-w-xs lg:max-w-md px-2 ${
              heroSearchShown ? 'invisible' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex w-full items-center gap-2 rounded-full border border-white/20 bg-primary-900/60 hover:bg-primary-900 hover:border-balayong-300 px-3.5 py-1 text-xs text-primary-100 transition-all shadow-inner"
              aria-label="Search city services, public markets, and offices"
            >
              <Search className="h-3.5 w-3.5 text-balayong-200 shrink-0" />
              <span className="truncate text-left text-primary-100 font-medium">
                Search services, markets, offices...
              </span>
              <kbd className="ml-auto shrink-0 rounded border border-white/20 bg-white/10 px-1.5 py-0.2 text-[10px] font-mono text-primary-200">
                {searchShortcutLabel}
              </kbd>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-3 lg:gap-5">
            <a
              href={REPO_URL}
              className="hidden xl:inline text-xs hover:text-white"
              target="_blank"
              rel="noreferrer"
            >
              {t('navbar.joinUs')}
            </a>
            <a
              href="https://puertoprincesa.ph"
              className="hidden sm:inline text-xs hover:text-white"
              target="_blank"
              rel="noreferrer"
            >
              {t('navbar.officialSite')}
            </a>
            <LanguageToggle
              className="inline-flex"
              language={i18n.resolvedLanguage ?? i18n.language}
              onChange={changeLanguage}
            />
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <div className="border-b border-gray-200">
        <div className="container mx-auto flex items-center justify-between px-4 py-3">
          <Link
            to="/"
            className="-mb-3 flex items-end self-end shrink-0"
            onClick={closeMenu}
          >
            <img
              src="/logos/logo.svg"
              alt="Better Puerto Princesa — home"
              className="block h-16 w-auto md:h-20"
            />
          </Link>

          {/* Desktop navigation links */}
          <div className="hidden items-center gap-0.5 xl:gap-1 lg:flex shrink-0">
            {mainNavigation.map(item => (
              <div key={item.label} className="group relative">
                <NavItemLink
                  href={item.href}
                  className={cn(
                    'relative flex items-center rounded-full px-3 py-2 text-sm font-bold text-gray-800 transition-colors hover:bg-balayong-50 hover:text-balayong-800',
                    isSectionActive(item, pathname) &&
                      'bg-balayong-100 text-balayong-800',
                    item.highlight && HIGHLIGHT_CLASSES,
                    item.highlight &&
                      isSectionActive(item, pathname) &&
                      'ring-2 ring-balayong-200 ring-offset-1'
                  )}
                >
                  {t(navLabel(item.label))}
                  {item.highlight && <ImportantBadge corner />}
                  {item.children && (
                    <ChevronDown className="ml-1 h-4 w-4" aria-hidden="true" />
                  )}
                </NavItemLink>
                {item.children && (
                  <div className="invisible absolute left-0 z-50 pt-2 opacity-0 transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    <div
                      className="w-64 rounded-xl border border-gray-200 bg-white p-1.5 shadow-[0_8px_24px_-12px_rgb(14_55_85/0.35)]"
                      role="menu"
                      aria-orientation="vertical"
                    >
                      {item.children.map(child => (
                        <React.Fragment key={child.label}>
                          {child.dividerBefore && (
                            <hr className="mx-3 my-1.5 border-gray-200" />
                          )}
                          <Link
                            to={child.href}
                            className="block rounded-lg px-3 py-2 text-sm text-gray-800 hover:bg-balayong-50 hover:text-balayong-800"
                            role="menuitem"
                          >
                            {child.label}
                          </Link>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Mobile actions: 1-tap direct search button + menu toggle */}
          <div className="flex items-center gap-1 lg:hidden">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="rounded-full p-2 text-gray-700 hover:bg-balayong-50 hover:text-balayong-800 transition-colors"
              aria-label="Search city services"
            >
              <Search className="h-5 w-5" />
            </button>
            <button
              onClick={toggleMenu}
              aria-expanded={isOpen}
              className="inline-flex items-center justify-center rounded-full p-2 text-gray-800 hover:bg-balayong-50"
            >
              <span className="sr-only">
                {isOpen ? 'Close main menu' : 'Open main menu'}
              </span>
              {isOpen ? (
                <X className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Menu className="h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        className={cn(
          'max-h-[calc(100vh-7rem)] overflow-y-auto border-b border-gray-200 bg-white lg:hidden',
          isOpen ? 'block' : 'hidden'
        )}
      >
        <div className="container mx-auto space-y-1 px-4 py-3">
          {/* Mobile search bar */}
          <div className="pb-2">
            <button
              type="button"
              onClick={() => {
                closeMenu();
                setSearchOpen(true);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-balayong-50 hover:text-balayong-800 transition-colors"
            >
              <Search className="h-4 w-4 text-gray-400" />
              <span>Search permits, markets, fare...</span>
            </button>
          </div>

          {mainNavigation.map(item =>
            item.children ? (
              <div key={item.label}>
                <button
                  onClick={() => toggleSubmenu(item.label)}
                  aria-expanded={activeMenu === item.label}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left font-bold text-gray-800 hover:bg-balayong-50"
                >
                  {t(navLabel(item.label))}
                  <ChevronDown
                    className={cn(
                      'h-5 w-5 transition-transform',
                      activeMenu === item.label && 'rotate-180'
                    )}
                    aria-hidden="true"
                  />
                </button>
                {activeMenu === item.label && (
                  <div className="ml-3 space-y-0.5 border-l-2 border-balayong-200 py-1 pl-3">
                    {item.children.map(child => (
                      <React.Fragment key={child.label}>
                        {child.dividerBefore && (
                          <hr className="mx-3 my-1.5 border-gray-200" />
                        )}
                        <Link
                          to={child.href}
                          onClick={closeMenu}
                          className="block rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-balayong-50"
                        >
                          {child.label}
                        </Link>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <NavItemLink
                key={item.label}
                href={item.href}
                onClick={closeMenu}
                className={cn(
                  'flex items-center rounded-lg px-3 py-2.5 font-bold text-gray-800 hover:bg-balayong-50',
                  item.highlight && HIGHLIGHT_CLASSES
                )}
              >
                {t(navLabel(item.label))}
                {item.highlight && <ImportantBadge />}
              </NavItemLink>
            )
          )}
          <a
            href={REPO_URL}
            onClick={closeMenu}
            target="_blank"
            rel="noreferrer"
            className="block rounded-lg px-3 py-2.5 text-primary-700 hover:bg-primary-50"
          >
            {t('navbar.joinUs')}
          </a>
          <div className="border-t border-gray-200 px-3 pt-3">
            <LanguageToggle
              tone="light"
              language={i18n.resolvedLanguage ?? i18n.language}
              onChange={changeLanguage}
            />
          </div>
        </div>
      </div>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </nav>
  );
};

export default Navbar;
