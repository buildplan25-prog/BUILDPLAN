import { X, Smartphone, ShieldCheck, Trophy } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface AboutModalProps {
  onClose: () => void;
}

export function AboutModal({ onClose }: AboutModalProps) {
  return (
    <div
      className="bm-backdrop bp-scroll-touch fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-title"
      onClick={onClose}
    >
      <div
        className="bp-card bp-modal-panel w-full max-w-md rounded-2xl border p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <h2 id="about-title" className="text-lg font-extrabold text-[#F4F8FF]">
                BUILD<span className="bm-text-gradient">PLAN</span>
              </h2>
              <p className="text-xs font-medium text-[var(--bp-muted)]">Created by ARIF</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--bp-muted)] hover:bg-[var(--bp-surface-hover)] hover:text-[#F4F8FF]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm font-semibold text-[var(--bp-accent-light)]">
          Plan Smart. Build Stronger.
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[var(--bp-muted-strong)]">
          BUILDPLAN is your personal fitness planning platform for custom workouts, daily habits, routines, rest timers, weekly challenges, and rank progression from Bronze to Champion.
        </p>

        <ul className="mt-4 space-y-2.5 text-xs text-[var(--bp-muted-strong)]">
          <li className="flex items-start gap-2.5">
            <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE047]" aria-hidden="true" />
            <span>+20 pts per completed workout day, +5 pts per weekly challenge task, and +10 bonus pts for each rank unlocked.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bp-accent)]" aria-hidden="true" />
            <span>Install directly from your browser on Windows PC, Android, iPhone, and iPad for standalone offline access. Native app store packages are not published separately yet.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
            <span>Local-first storage with optional owner-only cloud sync when signed in online.</span>
          </li>
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="bm-btn-primary mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-semibold"
        >
          Close
        </button>
      </div>
    </div>
  );
}
