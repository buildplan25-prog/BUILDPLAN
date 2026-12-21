import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  Timer,
  TrendingUp,
  ListChecks,
  Trophy,
  ChevronDown,
  Download,
  CheckCircle2,
  User as UserIcon,
  LogOut,
  Upload,
  Sparkles,
  LogIn,
  Bell,
  Info,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { AppRoute } from '../types/workout';
import { toAppHref } from '../utils/paths';
import { BrandLogo } from './BrandLogo';
import { COLOR_THEMES, type ColorTheme } from '../hooks/useColorTheme';

interface HeaderProps {
  theme: ColorTheme;
  onThemeChange: (theme: ColorTheme) => void;
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  userDisplayName: string | null;
  userEmail: string | null;
  avatarDataUrl?: string;
  isSignedIn: boolean;
  showLeaderboard: boolean;
  notificationsEnabled?: boolean;
  onOpenProfile: () => void;
  onOpenUpload: () => void;
  onOpenWelcome: () => void;
  onOpenNotifications: () => void;
  onOpenAbout: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ route: AppRoute; label: string; shortLabel: string; icon: typeof CalendarDays }> = [
  { route: '/calendar', label: 'Calendar', shortLabel: 'Calendar', icon: CalendarDays },
  { route: '/timer', label: 'Rest Timer', shortLabel: 'Timer', icon: Timer },
  { route: '/habits', label: 'Daily Habits', shortLabel: 'Habits', icon: TrendingUp },
  { route: '/routine', label: 'Routine', shortLabel: 'Routine', icon: ListChecks },
  { route: '/leaderboard', label: 'Leaderboard', shortLabel: 'Board', icon: Trophy },
];

export function Header({
  theme,
  onThemeChange,
  activeRoute,
  onNavigate,
  userDisplayName,
  userEmail,
  avatarDataUrl,
  isSignedIn,
  showLeaderboard,
  notificationsEnabled = false,
  onOpenProfile,
  onOpenUpload,
  onOpenWelcome,
  onOpenNotifications,
  onOpenAbout,
  onSignOut,
}: HeaderProps) {
  const visibleNavItems = NAV_ITEMS.filter((item) => item.route !== '/leaderboard' || showLeaderboard);
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showInstallHint, setShowInstallHint] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    if (isIOS || isAndroid) setShowInstallHint(true);
  };

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <>
      <header className="bm-animate-header sticky top-0 z-30 bg-[var(--bp-bg)]/82 px-3 pb-2 pt-2.5 backdrop-blur-md sm:px-6 sm:pb-3 sm:pt-3.5 lg:px-8">
        <div className="relative mx-auto max-w-[1360px]" ref={menuRef}>
          {/* Chamfered neon-blue outer frame matching reference */}
          <div className="bp-nav-shell">
            <div className="bp-nav-inner">
              {/* Desktop single-row bar / Top row on mobile & tablet */}
              <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 sm:gap-3 sm:px-5 sm:py-2.5 lg:gap-6 lg:px-6 xl:gap-10">
                {/* Zone 1: Brand Emblem + Divider + BUILDPLAN (returns to Home screen) */}
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('/calendar');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  aria-label="Go to BUILDPLAN home screen"
                  className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg py-0.5 pr-1 text-left transition-opacity hover:opacity-90 sm:gap-3"
                >
                  <BrandLogo size="sm" />
                  <span className="bp-nav-divider hidden sm:block" aria-hidden="true" />
                  <span className="text-[15px] font-extrabold tracking-[0.05em] text-[#F4F8FF] sm:text-lg sm:tracking-[0.06em]">
                    BUILD<span className="bm-text-gradient">PLAN</span>
                  </span>
                </button>

                {/* Zone 2: Primary Route Links (Desktop >= lg) */}
                <nav
                  aria-label="Primary navigation"
                  className="hidden min-w-0 flex-1 items-center justify-center lg:flex lg:gap-1 lg:pl-3 xl:gap-2 xl:pl-6"
                >
                  {visibleNavItems.map((item, idx) => {
                    const Icon = item.icon;
                    const isActive = activeRoute === item.route;
                    return (
                      <div key={item.route} className="flex items-center">
                        {idx > 0 && !isActive && activeRoute !== visibleNavItems[idx - 1].route && (
                          <span className="bp-nav-divider mx-1 hidden xl:block" aria-hidden="true" />
                        )}
                        <a
                          href={toAppHref(item.route)}
                          aria-current={isActive ? 'page' : undefined}
                          onClick={(e) => handleNavClick(e, item.route)}
                          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-[12.5px] font-semibold transition-all xl:gap-2 xl:px-3.5 xl:text-sm ${
                            isActive
                              ? 'bp-nav-item-active'
                              : 'border border-transparent text-[var(--bp-muted-strong)] hover:bg-[var(--bp-surface-hover)]/55 hover:text-[#F4F8FF]'
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-[var(--bp-accent-light)]' : 'text-[var(--bp-accent)]'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{item.label}</span>
                        </a>
                      </div>
                    );
                  })}
                </nav>

                {/* Zone 3: Divider + Notifications + Circular Avatar Dropdown */}
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
                  <span className="bp-nav-divider hidden lg:block" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={onOpenNotifications}
                    aria-label="Notifications and reminders"
                    title="Notifications & reminders"
                    className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--bp-border)] bg-[var(--bp-surface-2)]/90 text-[var(--bp-muted)] transition-colors hover:border-[var(--bp-accent)]/65 hover:text-[#F4F8FF] sm:h-9 sm:w-9"
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                    {notificationsEnabled && (
                      <span
                        aria-hidden="true"
                        className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#22C55E] shadow-[0_0_8px_rgba(34,197,94,0.8)]"
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                    aria-label={isSignedIn ? 'Account and profile menu' : 'No account — open menu'}
                    className="group inline-flex shrink-0 items-center gap-1 rounded-full py-0.5 pl-0.5 pr-1 transition-colors hover:bg-[var(--bp-surface-hover)]/70 sm:gap-1.5 sm:pr-1.5"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--bp-accent)]/65 bg-gradient-to-br from-[var(--bp-surface-hover)] to-[var(--bp-surface-2)] shadow-[0_0_12px_rgba(0,136,255,0.3)] transition-shadow group-hover:shadow-[0_0_16px_rgba(56,189,248,0.5)] sm:h-9 sm:w-9">
                      {avatarDataUrl ? (
                        <img
                          src={avatarDataUrl}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UserIcon className="h-4 w-4 text-[var(--bp-accent-light)] sm:h-4.5 sm:w-4.5" aria-hidden="true" />
                      )}
                    </span>
                    {!isSignedIn && (
                      <span className="hidden whitespace-nowrap text-[10.5px] font-semibold text-[var(--bp-muted)] min-[380px]:inline sm:text-xs lg:hidden xl:inline">
                        No account
                      </span>
                    )}
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 text-[var(--bp-muted)] transition-transform duration-150 sm:h-4 sm:w-4 ${
                        menuOpen ? 'rotate-180 text-[var(--bp-accent)]' : 'group-hover:text-[#F4F8FF]'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              {/* Mobile & Tablet Compact Navigation Row (< lg) */}
              <nav
                aria-label="Compact navigation"
                className="grid grid-flow-col auto-cols-fr gap-0.5 border-t border-[var(--bp-border)]/60 px-1.5 py-1.5 sm:gap-1.5 sm:px-3 sm:py-2 lg:hidden"
              >
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeRoute === item.route;
                  return (
                    <a
                      key={item.route}
                      href={toAppHref(item.route)}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={(e) => handleNavClick(e, item.route)}
                      className={`flex min-h-[38px] min-w-0 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-lg px-0.5 text-[10px] font-semibold transition-all sm:flex-row sm:gap-1.5 sm:rounded-xl sm:px-2 sm:text-xs ${
                        isActive
                          ? 'bp-nav-item-active'
                          : 'border border-transparent text-[var(--bp-muted)] hover:text-[#F4F8FF]'
                      }`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4 ${
                          isActive ? 'text-[var(--bp-accent-light)]' : 'text-[var(--bp-accent)]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate sm:hidden">{item.shortLabel}</span>
                      <span className="hidden truncate sm:inline">{item.label}</span>
                    </a>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Account Dropdown Menu (outside clip-path shell so never clipped) */}
          {menuOpen && (
            <div
              role="menu"
              className="bp-card bp-modal-panel absolute right-0 mt-2 w-64 rounded-2xl border p-2 shadow-2xl"
            >
              <div className="flex items-center gap-2.5 border-b border-[var(--bp-border)]/60 px-3 py-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--bp-accent)]/50 bg-[var(--bp-surface-2)]">
                  {avatarDataUrl ? (
                    <img
                      src={avatarDataUrl}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserIcon className="h-4 w-4 text-[var(--bp-accent-light)]" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#F4F8FF]">
                    {isSignedIn ? userDisplayName || 'BUILDPLAN Athlete' : 'No account'}
                  </p>
                  <p className="truncate text-xs text-[var(--bp-muted)]">
                    {isSignedIn
                      ? userEmail || 'Signed in'
                      : 'Offline mode · Sign in to join Leaderboard'}
                  </p>
                </div>
              </div>

              <div className="py-1">
                <label className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-medium text-[#F4F8FF]">
                  <span>Color theme</span>
                  <select
                    value={theme}
                    onChange={(event) => onThemeChange(event.target.value as ColorTheme)}
                    className="rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-2 py-1.5 text-[#F4F8FF]"
                  >
                    {COLOR_THEMES.map((option) => (
                      <option key={option.id} value={option.id}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenProfile();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-[#F4F8FF] transition-colors hover:bg-[var(--bp-surface-hover)]"
                >
                  <UserIcon className="h-4 w-4 text-[var(--bp-accent)]" aria-hidden="true" />
                  <span>Edit profile &amp; photo</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenUpload();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-[#F4F8FF] transition-colors hover:bg-[var(--bp-surface-hover)]"
                >
                  <Upload className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                  <span>Upload workout plan</span>
                </button>
                {isInstalled ? (
                  <div className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#22C55E]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>App installed</span>
                  </div>
                ) : (isInstallable || isIOS || isAndroid) && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      if (isInstallable) setMenuOpen(false);
                      void handleInstallClick();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-[#F4F8FF] transition-colors hover:bg-[var(--bp-surface-hover)]"
                  >
                    <Download className="h-4 w-4 text-[var(--bp-accent-light)]" aria-hidden="true" />
                    <span>Install app</span>
                  </button>
                )}
                {showInstallHint && (isIOS || isAndroid) && (
                  <p role="status" className="px-3 py-2 text-xs text-[var(--bp-muted)]">
                    {isAndroid
                      ? 'Open the browser menu and choose Install app or Add to Home screen.'
                      : 'In Safari, tap Share, then Add to Home Screen.'}
                  </p>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenNotifications();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-[#F4F8FF] transition-colors hover:bg-[var(--bp-surface-hover)]"
                >
                  <Bell className="h-4 w-4 text-[#FDE047]" aria-hidden="true" />
                  <span>Notifications &amp; reminders</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenWelcome();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-[#F4F8FF] transition-colors hover:bg-[var(--bp-surface-hover)]"
                >
                  {isSignedIn ? (
                    <Sparkles className="h-4 w-4 text-[var(--bp-accent)]" aria-hidden="true" />
                  ) : (
                    <LogIn className="h-4 w-4 text-[var(--bp-accent)]" aria-hidden="true" />
                  )}
                  <span>{isSignedIn ? 'Welcome screen' : 'Sign in / Sign up'}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenAbout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-[var(--bp-muted)] transition-colors hover:bg-[var(--bp-surface-hover)] hover:text-[#F4F8FF]"
                >
                  <Info className="h-4 w-4 text-[var(--bp-accent)]" aria-hidden="true" />
                  <span>About BUILDPLAN</span>
                </button>
              </div>

              {isSignedIn && (
                <div className="border-t border-[var(--bp-border)]/60 pt-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-red-300 transition-colors hover:bg-red-500/15"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

    </>
  );
}
