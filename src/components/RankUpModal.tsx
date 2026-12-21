import { Sparkles, Trophy, ArrowRight, X, Volume2 } from 'lucide-react';
import { playRankCelebrationSound } from '../utils/sound';
import type { RankTierId, RankTierInfo } from '../types/workout';

interface RankUpModalProps {
  rank: RankTierInfo;
  nextRank: RankTierInfo | null;
  bonusPoints: number;
  totalPoints: number;
  onClose: () => void;
}

const RANK_STYLE_CLASS: Record<RankTierId, string> = {
  rookie: 'bp-rank-rookie',
  bronze: 'bp-rank-bronze',
  silver: 'bp-rank-silver',
  gold: 'bp-rank-gold',
  platinum: 'bp-rank-platinum',
  diamond: 'bp-rank-diamond',
  elite: 'bp-rank-elite',
  master: 'bp-rank-master',
  grandmaster: 'bp-rank-grandmaster',
  champion: 'bp-rank-champion',
};

export function RankUpModal({
  rank,
  nextRank,
  bonusPoints,
  totalPoints,
  onClose,
}: RankUpModalProps) {
  const tierClass = RANK_STYLE_CLASS[rank.id];

  return (
    <div
      className="bm-backdrop bp-scroll-touch fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rank-up-title"
      onClick={onClose}
    >
      <div
        className="bp-card bp-rankup-modal relative w-full max-w-md overflow-hidden rounded-3xl border border-[var(--bp-accent)]/60 p-6 text-center shadow-[0_0_60px_rgba(var(--bp-accent-rgb),0.4)] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close celebration modal"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--bp-muted)] transition-colors hover:bg-[var(--bp-surface-hover)] hover:text-[#F4F8FF]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#FDE047]/45 bg-[#CA8A04]/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FDE047]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Rank Achieved!
        </div>

        <div className="relative mx-auto my-5 flex h-28 w-28 items-center justify-center">
          <span
            aria-hidden="true"
            className="bp-rankup-ring absolute inset-0 rounded-full border-2 border-[var(--bp-accent)]/60"
          />
          <span
            aria-hidden="true"
            className="bp-rankup-ring-delayed absolute inset-2 rounded-full border border-[#22C55E]/50"
          />
          <div
            className={`bp-rankup-badge relative flex h-24 w-24 items-center justify-center rounded-3xl border-2 ${tierClass}`}
          >
            <Trophy className="h-12 w-12" aria-hidden="true" />
          </div>
        </div>

        <h2 id="rank-up-title" className="text-2xl font-extrabold tracking-tight text-[#F4F8FF] sm:text-3xl">
          Congratulations!
        </h2>
        <p className="mt-2 text-sm text-[var(--bp-muted-strong)] sm:text-base">
          You achieved the{' '}
          <strong className="bm-text-gradient text-lg font-extrabold">{rank.label}</strong>{' '}
          rank!
        </p>

        <div className="mt-5 rounded-2xl border border-[#22C55E]/45 bg-[#15803D]/20 px-4 py-3">
          <p className="text-base font-extrabold text-[#86EFAC]">
            +{bonusPoints} Bonus Points Earned!
          </p>
          <p className="mt-0.5 text-xs text-[var(--bp-muted-strong)]">
            Total score: <strong className="tabular-nums text-[#F4F8FF]">{totalPoints} pts</strong>
            {nextRank ? ` · Next rank: ${nextRank.label}` : ' · Highest rank reached!'}
          </p>
        </div>

        <div className="mt-6 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => playRankCelebrationSound(true)}
            aria-label="Replay rank-up sound"
            title="Play sound"
            className="bm-btn-secondary inline-flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
          >
            <Volume2 className="h-4 w-4 text-[var(--bp-accent)]" aria-hidden="true" />
            <span>Play sound</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="bm-btn-primary inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold"
          >
            <span>Keep Building</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
