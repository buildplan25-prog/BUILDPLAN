import { Upload, Trash2, CalendarPlus } from 'lucide-react';
import type { CustomRoutine } from '../types/workout';

interface RoutinePreviewProps {
  activeWeekLabel: string;
  customRoutines: CustomRoutine[];
  onApplyCustom: (routine: CustomRoutine) => void;
  onDeleteCustom: (routineId: string) => void;
  onOpenUpload: () => void;
}

export function RoutinePreview({
  activeWeekLabel,
  customRoutines,
  onApplyCustom,
  onDeleteCustom,
  onOpenUpload,
}: RoutinePreviewProps) {
  return (
    <section
      id="routine-section"
      aria-label="Your routines and plans"
      className="bp-card rounded-2xl border p-5"
    >
      <div>
        <h2 className="text-base font-semibold text-[#F2F6FA]">Routines &amp; plans</h2>
        <p className="text-xs text-[var(--bp-muted)]">
          {customRoutines.length === 0
            ? 'Plans appear here once you add or upload them'
            : `Apply any saved plan to ${activeWeekLabel}`}
        </p>
      </div>

      {customRoutines.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/60 p-4 text-center">
          <p className="text-xs leading-relaxed text-[var(--bp-muted)]">
            No routines added yet. Upload a plan file to save and apply it to any week whenever you want.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {customRoutines.map((rt) => (
            <div
              key={rt.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/70 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#F2F6FA]">{rt.name}</p>
                <p className="text-[11px] tabular-nums text-[var(--bp-muted)]">
                  {rt.days.length} {rt.days.length === 1 ? 'day' : 'days'}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onApplyCustom(rt)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--bp-border-soft)] bg-[var(--bp-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--bp-accent)] transition-colors hover:border-[var(--bp-accent)]"
                >
                  <CalendarPlus className="h-3 w-3" aria-hidden="true" />
                  Apply
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCustom(rt.id)}
                  aria-label={`Delete uploaded plan ${rt.name}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--bp-muted)] hover:bg-red-500/15 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4">
        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/60 px-3.5 text-xs font-semibold text-[#2ECC71] transition-colors hover:border-[#2ECC71]"
        >
          <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Upload plan file</span>
        </button>
      </div>
    </section>
  );
}
