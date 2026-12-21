import { CheckCircle2, PlusSquare, Share, X } from 'lucide-react';

interface InstallGuideModalProps {
  isIOS: boolean;
  onClose: () => void;
}

export function InstallGuideModal({ isIOS, onClose }: InstallGuideModalProps) {
  return (
    <div
      className="bm-backdrop bp-scroll-touch fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      onClick={onClose}
    >
      <div
        className="bp-card bp-modal-panel w-full max-w-md rounded-2xl border p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="install-guide-title" className="text-lg font-semibold text-[#F4F8FF]">
              Install BUILDPLAN
            </h2>
            <p className="mt-1 text-sm text-[var(--bp-muted)]">
              Safe to install on PC, Android, and Apple devices for offline access.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--bp-muted)] transition-colors hover:bg-[var(--bp-surface-hover)] hover:text-[#F4F8FF]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {isIOS ? (
          <ol className="mt-5 space-y-3 text-sm text-[#F4F8FF]">
            <li className="flex items-start gap-3">
              <Share className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bp-accent)]" aria-hidden="true" />
              <span>Tap the Share button in Safari&apos;s toolbar.</span>
            </li>
            <li className="flex items-start gap-3">
              <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
              <span>Scroll down and select Add to Home Screen.</span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
              <span>Tap Add to launch BUILDPLAN as a standalone offline app.</span>
            </li>
          </ol>
        ) : (
          <ol className="mt-5 space-y-3 text-sm text-[#F4F8FF]">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 font-semibold tabular-nums text-[var(--bp-accent)]">1.</span>
              <span>Open your browser&apos;s install icon in the address bar (Chrome, Edge, or Brave on PC/Android).</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 font-semibold tabular-nums text-[#22C55E]">2.</span>
              <span>Select Install BUILDPLAN or Add to Home Screen.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 font-semibold tabular-nums text-[#22C55E]">3.</span>
              <span>Use it offline anytime — changes sync automatically when you sign in online.</span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="bm-btn-secondary mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-medium"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
