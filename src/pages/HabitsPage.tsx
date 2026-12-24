import { Check, Flame, Award, CalendarDays, Target } from 'lucide-react';
import { DailyHabits } from '../components/DailyHabits';
import { WEEKDAY_SHORT } from '../data/routineTemplate';
import type { HabitTip } from '../types/workout';
import { buildWeekGrid, formatWeekRangeHeading, parseDateKey } from '../utils/calendar';

interface HabitsPageProps {
  habits: HabitTip[];
  habitsByDate: Record<string, string[]>;
  habitLabels?: Record<string, string>;
  activeDateKey: string;
  todayKey: string;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onChangeDate: (nextDateKey: string) => void;
  onUpdateHabits: (nextHabits: HabitTip[]) => void;
}

export function HabitsPage({
  habits,
  habitsByDate,
  habitLabels,
  activeDateKey,
  todayKey,
  onToggleHabit,
  onChangeDate,
  onUpdateHabits,
}: HabitsPageProps) {
  const habitsWeekAnchor = parseDateKey(activeDateKey);
  const weekCells = buildWeekGrid(habitsWeekAnchor, todayKey);
  const weekLabel = formatWeekRangeHeading(habitsWeekAnchor);
  const activeIds = new Set(habits.map((h) => h.id));
  const archivedIds = new Set(weekCells.flatMap((cell) => habitsByDate[cell.dateKey] ?? [])
    .filter((id) => !activeIds.has(id)));
  const matrixHabits = [
    ...habits,
    ...Array.from(archivedIds, (id) => ({ id, label: habitLabels?.[id] || 'Archived habit (' + id + ')' })),
  ];

  const todayDone = (habitsByDate[activeDateKey] ?? []).filter((id) => activeIds.has(id)).length;
  const todayPct = habits.length > 0 ? Math.round((todayDone / habits.length) * 100) : 0;

  let weekTotalChecks = 0;
  let weekBonusDays = 0;
  for (const cell of weekCells) {
    const unique = new Set(habitsByDate[cell.dateKey] ?? []);
    weekTotalChecks += unique.size;
    if (habits.length > 0 && habits.every((habit) => unique.has(habit.id))) {
      weekBonusDays += 1;
    }
  }
  const weekPossible = habits.length * 7 + weekCells.reduce((count, cell) =>
    count + new Set((habitsByDate[cell.dateKey] ?? []).filter((id) => archivedIds.has(id))).size, 0);
  const weekPct = weekPossible > 0 ? Math.round((weekTotalChecks / weekPossible) * 100) : 0;
  const weekHabitPoints = weekTotalChecks * 10 + weekBonusDays * 20;

  return (
    <div className="bm-animate-grid space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F4F8FF] sm:text-3xl">
          Daily Habits
        </h1>
        <p className="mt-1 text-sm text-[var(--bp-muted)]">
          Check off your daily habits, customize your checklist, and track weekly consistency.
        </p>
      </div>

      {/* KPI Strip */}
      <section aria-label="Habit statistics" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="bp-card rounded-2xl border p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--bp-muted)] sm:text-xs">
            <span className="truncate">Selected day</span>
            <Target className="h-3.5 w-3.5 shrink-0 text-[var(--bp-accent)] sm:h-4 sm:w-4" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[#F4F8FF] sm:mt-2 sm:text-2xl">
            {todayDone}/{habits.length}
          </p>
          <p className="mt-0.5 text-[11px] tabular-nums text-[#22C55E] sm:text-xs">{todayPct}% complete</p>
        </div>

        <div className="bp-card rounded-2xl border p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--bp-muted)] sm:text-xs">
            <span className="truncate">This week</span>
            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[var(--bp-accent)] sm:h-4 sm:w-4" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[#F4F8FF] sm:mt-2 sm:text-2xl">{weekPct}%</p>
          <p className="mt-0.5 text-[11px] tabular-nums text-[var(--bp-muted)] sm:text-xs">
            {weekTotalChecks} of {weekPossible} check-offs
          </p>
        </div>

        <div className="bp-card rounded-2xl border p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--bp-muted)] sm:text-xs">
            <span className="truncate">Perfect days</span>
            <Flame className="h-3.5 w-3.5 shrink-0 text-[#22C55E] sm:h-4 sm:w-4" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[#F4F8FF] sm:mt-2 sm:text-2xl">
            {weekBonusDays}/7
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--bp-muted)] sm:text-xs">+20 bonus pts / day</p>
        </div>

        <div className="bp-card rounded-2xl border p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--bp-muted)] sm:text-xs">
            <span className="truncate">Habit points</span>
            <Award className="h-3.5 w-3.5 shrink-0 text-[#FDE047] sm:h-4 sm:w-4" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[var(--bp-accent)] sm:mt-2 sm:text-2xl">
            +{weekHabitPoints} pts
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--bp-muted)] sm:text-xs">Weekly rank points</p>
        </div>
      </section>

      {/* Main Content: Interactive checklist + Weekly Matrix */}
      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
        <DailyHabits
          habits={habits}
          activeDateKey={activeDateKey}
          todayKey={todayKey}
          completedIds={habitsByDate[activeDateKey] ?? []}
          onToggleHabit={onToggleHabit}
          onChangeDate={onChangeDate}
          onUpdateHabits={onUpdateHabits}
        />

        <section
          aria-label="Weekly habit tracker matrix"
          className="bp-card min-w-0 rounded-2xl border p-3 sm:p-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--bp-border)]/60 pb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F4F8FF]">Weekly Habit Matrix</h2>
              <p className="mt-0.5 text-xs text-[var(--bp-muted)]">
                {weekLabel} · Tap any square to check off or undo
              </p>
            </div>
            <span className="text-xs font-semibold tabular-nums text-[var(--bp-accent)]">
              {weekPct}% this week
            </span>
          </div>

          <div
            className="bp-matrix-scroll mt-4 overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label="Scrollable weekly habit matrix"
          >
            <table className="w-full min-w-[620px] border-separate border-spacing-y-2 text-left">
              <thead>
                <tr className="text-[11px] font-medium text-[var(--bp-muted)]">
                  <th className="pb-1 pr-3 font-medium">Habit</th>
                  {weekCells.map((cell) => (
                    <th
                      key={cell.dateKey}
                      className={`pb-1 text-center font-medium ${
                        cell.isToday ? 'text-[var(--bp-accent-light)]' : ''
                      }`}
                    >
                      <span className="block">{WEEKDAY_SHORT[cell.weekdayIndex]}</span>
                      <span className="tabular-nums text-[10px] opacity-80">{cell.day}</span>
                    </th>
                  ))}
                  <th className="pb-1 pl-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {matrixHabits.map((habit) => {
                  let doneCount = 0;
                  for (const cell of weekCells) {
                    if ((habitsByDate[cell.dateKey] ?? []).includes(habit.id)) {
                      doneCount += 1;
                    }
                  }
                  return (
                    <tr key={habit.id}>
                      <td className="pr-3">
                        <span className="block max-w-[180px] truncate text-sm font-medium text-[#F4F8FF]">
                          {habit.label}
                        </span>
                      </td>
                      {weekCells.map((cell) => {
                        const checked = (habitsByDate[cell.dateKey] ?? []).includes(habit.id);
                        return (
                          <td key={cell.dateKey} className="text-center">
                            <button
                              type="button"
                              disabled={!activeIds.has(habit.id)}
                              onClick={() => onToggleHabit(habit.id, cell.dateKey)}
                              aria-label={`${habit.label} on ${cell.dateKey}`}
                              aria-pressed={checked}
                              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-all ${
                                checked
                                  ? 'border-[#22C55E] bg-[#22C55E]/25 text-[#22C55E]'
                                  : cell.isToday
                                    ? 'border-[var(--bp-accent)]/55 bg-[var(--bp-bg)] text-transparent hover:border-[var(--bp-accent)]'
                                    : 'border-[var(--bp-border)] bg-[var(--bp-bg)]/80 text-transparent hover:border-[var(--bp-accent)]/60'
                              }`}
                            >
                              <Check className="h-4 w-4 stroke-[2.8]" aria-hidden="true" />
                            </button>
                          </td>
                        );
                      })}
                      <td className="pl-2 text-right text-xs font-semibold tabular-nums text-[var(--bp-muted)]">
                        {doneCount}/7
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
