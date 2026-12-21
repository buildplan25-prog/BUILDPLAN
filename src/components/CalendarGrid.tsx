import {
  ChevronLeft,
  ChevronRight,
  Check,
  Plus,
  LayoutGrid,
  Columns,
  Calendar as CalendarIcon,
  Sparkles,
  Timer,
  Trash2,
  Pencil,
} from 'lucide-react';
import { WEEKDAY_SHORT } from '../data/routineTemplate';
import type { CalendarCell, ViewMode, WorkoutEntry } from '../types/workout';
import {
  formatDateKey,
  formatDayHeading,
  formatMonthHeading,
  formatWeekRangeHeading,
  getDayStatus,
  getEntriesForDate,
} from '../utils/calendar';

interface CalendarGridProps {
  anchorDate: Date;
  viewMode: ViewMode;
  cells: CalendarCell[];
  entries: WorkoutEntry[];
  selectedDateKey: string | null;
  pulsingDateKey: string | null;
  transitionDir: 'next' | 'prev' | 'fade';
  transitionNonce: number;
  isActiveWeekComplete: boolean;
  onChangeView: (mode: ViewMode) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onSelectDay: (dateKey: string) => void;
  onToggleEntryComplete: (entryId: string, dateKey: string) => void;
  onDeleteEntry?: (entryId: string) => void;
  onStartTimer?: (seconds: number) => void;
  onQuickAddToday: () => void;
}

export function CalendarGrid({
  anchorDate,
  viewMode,
  cells,
  entries,
  selectedDateKey,
  pulsingDateKey,
  transitionDir,
  transitionNonce,
  isActiveWeekComplete,
  onChangeView,
  onPrev,
  onNext,
  onToday,
  onSelectDay,
  onToggleEntryComplete,
  onDeleteEntry,
  onStartTimer,
  onQuickAddToday,
}: CalendarGridProps) {
  const anchorKey = formatDateKey(anchorDate);
  const heading =
    viewMode === 'month'
      ? formatMonthHeading(anchorDate)
      : viewMode === 'week'
        ? formatWeekRangeHeading(anchorDate)
        : formatDayHeading(anchorKey);

  const slideClass =
    transitionDir === 'next'
      ? 'bm-slide-next'
      : transitionDir === 'prev'
        ? 'bm-slide-prev'
        : 'bm-animate-grid';

  const prevLabel =
    viewMode === 'month' ? 'Previous month' : viewMode === 'week' ? 'Previous week' : 'Previous day';
  const nextLabel =
    viewMode === 'month' ? 'Next month' : viewMode === 'week' ? 'Next week' : 'Next day';

  const dayAgendaEntries = viewMode === 'day' ? getEntriesForDate(entries, anchorKey) : [];

  return (
    <section
      id="calendar-section"
      aria-label="Workout calendar"
      className="bm-animate-grid bp-card rounded-2xl border p-4 sm:p-6"
    >
      {/* Calendar Toolbar */}
      <div className="flex flex-col gap-4 border-b border-[var(--bp-border)]/60 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold tracking-tight text-[#F4F8FF] sm:text-2xl">
            {heading}
          </h1>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onPrev}
              aria-label={prevLabel}
              className="bm-btn-secondary inline-flex h-10 w-10 items-center justify-center rounded-lg"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onToday}
              className="bm-btn-secondary inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-lg px-3.5 text-sm font-medium"
            >
              Today
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label={nextLabel}
              className="bm-btn-secondary inline-flex h-10 w-10 items-center justify-center rounded-lg"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Calendar view toggle"
            className="inline-flex rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] p-1"
          >
            <button
              type="button"
              onClick={() => onChangeView('month')}
              aria-pressed={viewMode === 'month'}
              className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
                viewMode === 'month'
                  ? 'bg-[var(--bp-strong)] text-[#F4F8FF]'
                  : 'text-[var(--bp-muted)] hover:text-[#F4F8FF]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Month
            </button>
            <button
              type="button"
              onClick={() => onChangeView('week')}
              aria-pressed={viewMode === 'week'}
              className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
                viewMode === 'week'
                  ? 'bg-[var(--bp-strong)] text-[#F4F8FF]'
                  : 'text-[var(--bp-muted)] hover:text-[#F4F8FF]'
              }`}
            >
              <Columns className="h-3.5 w-3.5" aria-hidden="true" />
              Week
            </button>
            <button
              type="button"
              onClick={() => onChangeView('day')}
              aria-pressed={viewMode === 'day'}
              className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
                viewMode === 'day'
                  ? 'bg-[var(--bp-strong)] text-[#F4F8FF]'
                  : 'text-[var(--bp-muted)] hover:text-[#F4F8FF]'
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Day
            </button>
          </div>

          <button
            type="button"
            onClick={viewMode === 'day' ? () => onSelectDay(anchorKey) : onQuickAddToday}
            className="bm-btn-primary inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add workout</span>
          </button>
        </div>
      </div>

      {/* Week celebration notice */}
      {isActiveWeekComplete && (
        <div
          role="status"
          aria-live="polite"
          className="bm-week-complete-glow mt-4 flex items-center gap-2.5 rounded-xl border border-[#22C55E]/50 bg-[#15803D]/20 px-4 py-2.5 text-sm font-medium text-[#F4F8FF]"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
          <span>Full week completed. Recover well and keep the momentum going.</span>
        </div>
      )}

      {/* Animated Grid Container */}
      <div key={`${viewMode}-${transitionNonce}`} className={`mt-5 ${slideClass}`}>
        {viewMode === 'month' ? (
          <div>
            <div className="mb-2 grid grid-cols-7 gap-1.5 sm:gap-2">
              {WEEKDAY_SHORT.map((dayName) => (
                <div
                  key={dayName}
                  className="px-1 py-1 text-center text-xs font-medium text-[var(--bp-muted)]"
                >
                  {dayName}
                </div>
              ))}
            </div>

            <div className="bp-month-grid grid grid-cols-7 gap-1.5 sm:gap-2">
              {cells.map((cell) => {
                const dayEntries = getEntriesForDate(entries, cell.dateKey);
                const status = getDayStatus(dayEntries);
                const isSelected = selectedDateKey === cell.dateKey;
                const isPulsing = pulsingDateKey === cell.dateKey;

                const statusClass =
                  status === 'completed'
                    ? 'bm-day-cell-completed'
                    : status === 'planned'
                      ? 'bm-day-cell-planned'
                      : status === 'rest-completed'
                        ? 'bm-day-cell-rest-completed'
                        : status === 'rest'
                          ? 'bm-day-cell-rest'
                          : 'border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/75 hover:border-[var(--bp-accent)]/55';

                const firstTitle = dayEntries[0]?.title;
                const statusLabel =
                  status === 'completed'
                    ? 'completed'
                    : status === 'planned'
                      ? 'planned'
                      : status === 'rest-completed'
                        ? 'rest completed'
                        : status === 'rest'
                          ? 'rest day'
                          : 'no workouts';

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => onSelectDay(cell.dateKey)}
                    data-has-workout={dayEntries.length > 0 ? 'true' : 'false'}
                    aria-label={`${cell.dateKey}, ${statusLabel}${firstTitle ? `: ${firstTitle}` : ''}`}
                    className={`bm-day-cell group relative flex min-h-[72px] flex-col items-start justify-between rounded-xl border p-2 text-left sm:min-h-[88px] sm:p-2.5 ${statusClass} ${
                      cell.isToday ? 'bm-day-cell-today' : ''
                    } ${isSelected ? 'bm-day-cell-selected' : ''} ${
                      isPulsing ? 'bm-pulse-complete' : ''
                    } ${cell.isCurrentMonth ? '' : 'opacity-45 hover:opacity-80'}`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className={`text-xs font-semibold tabular-nums sm:text-sm ${
                          cell.isToday ? 'text-[var(--bp-accent-light)]' : 'text-[#F4F8FF]'
                        }`}
                      >
                        {cell.day}
                      </span>
                      {(status === 'completed' || status === 'rest-completed') && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-[#22C55E] sm:h-4 sm:w-4"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="mt-1.5 w-full min-w-0">
                      {dayEntries.length > 0 ? (
                        <div className="space-y-0.5">
                          <p
                            className={`truncate text-[11px] font-medium leading-tight sm:text-xs ${
                              status === 'completed'
                                ? 'text-[#22C55E]'
                                : status === 'planned'
                                  ? 'text-[var(--bp-accent)]'
                                  : 'text-[var(--bp-muted)]'
                            }`}
                          >
                            {firstTitle}
                          </p>
                          {dayEntries.length > 1 && (
                            <p className="hidden text-[11px] tabular-nums text-[var(--bp-muted)] sm:block">
                              +{dayEntries.length - 1} more
                            </p>
                          )}
                          {dayEntries.length === 1 && dayEntries[0].isRestDay && (
                            <p className="hidden text-[11px] text-[var(--bp-muted)]/80 sm:block">
                              {dayEntries[0].exercises.length > 0 ? 'Active recovery' : 'Recovery'}
                            </p>
                          )}
                          {dayEntries.length === 1 && !dayEntries[0].isRestDay && dayEntries[0].exercises.length > 0 && (
                            <p className="hidden text-[11px] tabular-nums text-[var(--bp-muted)] sm:block">
                              {dayEntries[0].exercises.length} {dayEntries[0].exercises.length === 1 ? 'exercise' : 'exercises'}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="hidden text-[11px] text-[var(--bp-muted)]/60 group-hover:inline sm:text-xs">
                          Add
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : viewMode === 'week' ? (
          /* Weekly View */
          <div className="space-y-2.5">
            {cells.map((cell) => {
              const dayEntries = getEntriesForDate(entries, cell.dateKey);
              const status = getDayStatus(dayEntries);
              const isSelected = selectedDateKey === cell.dateKey;
              const isPulsing = pulsingDateKey === cell.dateKey;

              const statusClass =
                status === 'completed'
                  ? 'bm-day-cell-completed'
                  : status === 'planned'
                    ? 'bm-day-cell-planned'
                    : status === 'rest-completed'
                      ? 'bm-day-cell-rest-completed'
                      : status === 'rest'
                        ? 'bm-day-cell-rest'
                        : 'border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/75';

              return (
                <div
                  key={cell.dateKey}
                  className={`flex flex-col gap-3 rounded-xl border p-4 transition-all duration-200 sm:flex-row sm:items-start sm:gap-5 ${statusClass} ${
                    cell.isToday ? 'bm-day-cell-today' : ''
                  } ${isSelected ? 'bm-day-cell-selected' : ''} ${
                    isPulsing ? 'bm-pulse-complete' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectDay(cell.dateKey)}
                    className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--bp-border)]/60 pb-2 text-left sm:w-20 sm:flex-col sm:items-start sm:justify-start sm:gap-0.5 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4"
                  >
                    <div className="flex items-baseline gap-2 sm:block">
                      <span className="text-xs font-medium text-[var(--bp-muted)]">
                        {WEEKDAY_SHORT[cell.weekdayIndex]}
                      </span>
                      <span
                        className={`block text-xl font-bold tabular-nums leading-tight ${
                          cell.isToday ? 'text-[var(--bp-accent-light)]' : 'text-[#F4F8FF]'
                        }`}
                      >
                        {cell.day}
                      </span>
                    </div>
                    {cell.isToday && (
                      <span className="text-[11px] font-semibold text-[var(--bp-accent-light)]">Today</span>
                    )}
                  </button>

                  <div className="min-w-0 flex-1 space-y-3">
                    {dayEntries.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => onSelectDay(cell.dateKey)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-dashed border-[var(--bp-border)] px-3.5 text-xs font-medium text-[var(--bp-muted)] transition-colors hover:border-[var(--bp-accent)] hover:text-[#F4F8FF]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add workout
                      </button>
                    ) : (
                      dayEntries.map((entry) => (
                        <div key={entry.id} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <input
                                type="checkbox"
                                id={`week-chk-${entry.id}`}
                                checked={entry.completed}
                                onChange={() => onToggleEntryComplete(entry.id, cell.dateKey)}
                                aria-label={`Mark ${entry.title} on ${cell.dateKey} complete`}
                                className="h-4 w-4 shrink-0 cursor-pointer accent-[#22C55E]"
                              />
                              <button
                                type="button"
                                onClick={() => onSelectDay(cell.dateKey)}
                                className="min-w-0 text-left"
                              >
                                <span
                                  className={`block truncate text-sm font-semibold leading-snug ${
                                    entry.completed
                                      ? 'text-[#22C55E] line-through'
                                      : entry.isRestDay
                                        ? 'text-[var(--bp-muted)]'
                                        : 'text-[#F4F8FF]'
                                  }`}
                                >
                                  {entry.title}
                                </span>
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSelectDay(cell.dateKey)}
                              className="shrink-0 text-xs font-medium text-[var(--bp-muted)] transition-colors hover:text-[#F4F8FF]"
                            >
                              Details
                            </button>
                          </div>

                          <p className="pl-6 text-xs text-[var(--bp-muted)]">
                            {entry.isRestDay
                              ? 'Recovery day'
                              : entry.exercises.length > 0
                                ? `${entry.exercises.length} ${entry.exercises.length === 1 ? 'exercise' : 'exercises'} · tap Details to view`
                                : 'No exercises added yet · tap Details to choose'}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Daily View */
          <div className="space-y-4">
            {dayAgendaEntries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--bp-border)] bg-[var(--bp-bg)]/60 px-6 py-12 text-center">
                <CalendarIcon className="mx-auto h-10 w-10 text-[var(--bp-accent)]/70" aria-hidden="true" />
                <h2 className="mt-3 text-base font-semibold text-[#F4F8FF]">
                  No workouts scheduled for this day
                </h2>
                <p className="mt-1 text-sm text-[var(--bp-muted)]">
                  Plan a workout session or log a recovery day to earn weekly points.
                </p>
                <button
                  type="button"
                  onClick={() => onSelectDay(anchorKey)}
                  className="bm-btn-primary mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-semibold"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add workout for this day</span>
                </button>
              </div>
            ) : (
              dayAgendaEntries.map((entry) => (
                <article
                  key={entry.id}
                  className={`rounded-2xl border p-5 transition-colors ${
                    entry.completed
                      ? 'border-[#22C55E]/55 bg-[#15803D]/15'
                      : 'border-[var(--bp-border)] bg-[var(--bp-bg)]/75'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <input
                        type="checkbox"
                        checked={entry.completed}
                        onChange={() => onToggleEntryComplete(entry.id, anchorKey)}
                        aria-label={`Mark ${entry.title} complete`}
                        className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-[#22C55E]"
                      />
                      <div className="min-w-0">
                        <h2
                          className={`text-lg font-bold ${
                            entry.completed ? 'text-[#22C55E] line-through' : 'text-[#F4F8FF]'
                          }`}
                        >
                          {entry.title}
                        </h2>
                        <p className="mt-0.5 text-xs text-[var(--bp-muted)]">
                          {entry.isRestDay
                            ? 'Recovery day · +15 pts when checked'
                            : `${entry.exercises.length} ${entry.exercises.length === 1 ? 'exercise' : 'exercises'} · +${50 + entry.exercises.length * 10} pts when checked`}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {onStartTimer && !entry.isRestDay && (
                        <button
                          type="button"
                          onClick={() => onStartTimer(60)}
                          className="bm-btn-secondary inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold"
                        >
                          <Timer className="h-3.5 w-3.5 text-[var(--bp-accent)]" aria-hidden="true" />
                          <span>Rest 60s</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectDay(anchorKey)}
                        aria-label={`Edit ${entry.title}`}
                        className="bm-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-lg"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {onDeleteEntry && (
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          aria-label={`Delete ${entry.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] text-[var(--bp-muted)] hover:border-red-400/60 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {entry.exercises.length > 0 && (
                    <ul className="mt-4 divide-y divide-[var(--bp-border)]/50 border-t border-[var(--bp-border)]/50 pt-2">
                      {entry.exercises.map((ex) => (
                        <li
                          key={ex.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                        >
                          <span className="font-medium text-[#F4F8FF]">{ex.name}</span>
                          <span className="flex items-center gap-2 text-xs text-[var(--bp-muted)]">
                            {ex.level && <span className="capitalize text-[var(--bp-accent)]">{ex.level}</span>}
                            {ex.level && ex.setsReps && <span aria-hidden="true">·</span>}
                            {ex.setsReps && <span className="tabular-nums">{ex.setsReps}</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {entry.notes && (
                    <p className="mt-3 border-t border-[var(--bp-border)]/50 pt-3 text-xs leading-relaxed text-[var(--bp-muted)]">
                      {entry.notes}
                    </p>
                  )}
                </article>
              ))
            )}
          </div>
        )}
      </div>

      {/* Legend (Month & Week views) */}
      {viewMode !== 'day' && (
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--bp-border)]/60 pt-4 text-xs text-[var(--bp-muted)]">
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border border-[var(--bp-strong)] bg-[var(--bp-strong)]/30" aria-hidden="true" />
            Planned workout
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border border-[#22C55E] bg-[#22C55E]/35" aria-hidden="true" />
            Completed workout
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border-2 border-[var(--bp-accent)] bg-transparent" aria-hidden="true" />
            Today
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border border-[var(--bp-border)] bg-[var(--bp-surface)]" aria-hidden="true" />
            Rest day
          </span>
        </div>
      )}
    </section>
  );
}
