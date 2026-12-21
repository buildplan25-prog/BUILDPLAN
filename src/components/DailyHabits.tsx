import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { DAILY_HABITS } from '../data/routineTemplate';
import type { HabitTip } from '../types/workout';
import { addDays, createId, formatDateKey, formatShortHabitDate, parseDateKey } from '../utils/calendar';

interface DailyHabitsProps {
  habits: HabitTip[];
  activeDateKey: string;
  todayKey: string;
  completedIds: string[];
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onChangeDate: (nextDateKey: string) => void;
  onUpdateHabits: (nextHabits: HabitTip[]) => void;
}

const QUICK_HABIT_IDEAS: Array<{ label: string; detail: string }> = [
  { label: '10,000 steps', detail: 'Keep moving throughout the day.' },
  { label: 'Stretch 10 min', detail: 'Loosen tight muscles for better mobility.' },
  { label: 'Protein goal', detail: 'Fuel muscle repair and energy levels.' },
  { label: 'No added sugar', detail: 'Keep energy steady all day long.' },
  { label: 'Read 20 min', detail: 'Grow your mindset every single day.' },
  { label: 'Meditate 5 min', detail: 'Reset focus and lower stress.' },
];

export function DailyHabits({
  habits,
  activeDateKey,
  todayKey,
  completedIds,
  onToggleHabit,
  onChangeDate,
  onUpdateHabits,
}: DailyHabitsProps) {
  const [editing, setEditing] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newDetail, setNewDetail] = useState('');

  const checkedSet = new Set(completedIds);
  const doneCount = habits.filter((h) => checkedSet.has(h.id)).length;
  const allComplete = habits.length > 0 && doneCount === habits.length;
  const dayLabel = formatShortHabitDate(activeDateKey, todayKey);
  const isToday = activeDateKey === todayKey;

  const shiftDay = (delta: number) => {
    const next = formatDateKey(addDays(parseDateKey(activeDateKey), delta));
    onChangeDate(next);
  };

  const handleRename = (id: string, field: 'label' | 'detail', value: string) => {
    onUpdateHabits(
      habits.map((h) =>
        h.id === id ? { ...h, [field]: value.slice(0, field === 'label' ? 60 : 140) } : h,
      ),
    );
  };

  const handleDelete = (id: string) => {
    if (habits.length <= 1) return;
    onUpdateHabits(habits.filter((h) => h.id !== id));
  };

  const handleAddHabit = (label: string, detail: string) => {
    const cleanLabel = label.trim().slice(0, 60);
    if (!cleanLabel || habits.length >= 12) return;
    onUpdateHabits([
      ...habits,
      {
        id: createId('hb'),
        label: cleanLabel,
        detail: detail.trim().slice(0, 140),
      },
    ]);
    setNewLabel('');
    setNewDetail('');
  };

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    handleAddHabit(newLabel, newDetail);
  };

  const handleResetDefaults = () => {
    onUpdateHabits(DAILY_HABITS.map((h) => ({ ...h })));
  };

  return (
    <section
      id="habits-section"
      aria-label="Daily habits"
      className={`bp-card rounded-2xl border p-5 transition-shadow duration-300 ${
        allComplete && !editing ? 'border-[#22C55E]/70 bm-week-complete-glow' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#F4F8FF]">Daily habits</h2>
          <p className="text-xs text-[var(--bp-muted)]">
            {editing ? 'Customize your daily checklist' : `${dayLabel} · +10 pts each`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!editing && (
            <span className="text-xs font-semibold tabular-nums text-[#22C55E]">
              {doneCount}/{habits.length}
            </span>
          )}
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            aria-expanded={editing}
            aria-label={editing ? 'Finish editing habits' : 'Edit daily habits'}
            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              editing
                ? 'border-[var(--bp-accent)] bg-[var(--bp-strong)]/25 text-[#F4F8FF]'
                : 'border-[var(--bp-border)] bg-[var(--bp-bg)]/70 text-[var(--bp-muted)] hover:border-[var(--bp-accent)] hover:text-[#F4F8FF]'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{editing ? 'Done' : 'Edit'}</span>
          </button>
        </div>
      </div>

      {!editing ? (
        <>
          {/* Day navigation */}
          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-[var(--bp-border)]/70 bg-[var(--bp-bg)]/75 px-2 py-1">
            <button
              type="button"
              onClick={() => shiftDay(-1)}
              aria-label="Previous day habits"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--bp-muted)] transition-colors hover:bg-[var(--bp-surface-hover)] hover:text-[#F4F8FF]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#F4F8FF]">{dayLabel}</span>
              {!isToday && (
                <button
                  type="button"
                  onClick={() => onChangeDate(todayKey)}
                  className="text-[11px] font-medium text-[var(--bp-accent)] hover:underline"
                >
                  Today
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => shiftDay(1)}
              aria-label="Next day habits"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--bp-muted)] transition-colors hover:bg-[var(--bp-surface-hover)] hover:text-[#F4F8FF]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <ul className="mt-4 divide-y divide-[var(--bp-border)]/50">
            {habits.map((habit) => {
              const isChecked = checkedSet.has(habit.id);
              return (
                <li key={habit.id} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onToggleHabit(habit.id, activeDateKey)}
                    aria-pressed={isChecked}
                    className="flex w-full items-start gap-3 text-left transition-opacity hover:opacity-90"
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        isChecked
                          ? 'border-[#22C55E] bg-[#22C55E] text-[var(--bp-bg)]'
                          : 'border-[var(--bp-border)] bg-[var(--bp-bg)]'
                      }`}
                    >
                      {isChecked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-sm font-medium ${
                          isChecked ? 'text-[#22C55E] line-through' : 'text-[#F4F8FF]'
                        }`}
                      >
                        {habit.label}
                      </span>
                      {habit.detail && (
                        <span className="mt-0.5 block text-xs leading-snug text-[var(--bp-muted)]">
                          {habit.detail}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {allComplete && (
            <div
              role="status"
              aria-live="polite"
              className="mt-4 rounded-xl border border-[#22C55E]/50 bg-[#15803D]/20 p-3"
            >
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#22C55E]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>All habits complete! +20 bonus pts</span>
              </p>
              <button
                type="button"
                onClick={() => shiftDay(1)}
                className="bm-btn-primary mt-2.5 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold"
              >
                <span>Next day</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="mt-4 space-y-3">
          {/* Edit existing habits */}
          <div className="space-y-2">
            {habits.map((h, idx) => (
              <div
                key={h.id}
                className="space-y-1.5 rounded-xl border border-[var(--bp-border)]/70 bg-[var(--bp-bg)]/80 p-2.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={`Habit ${idx + 1} title`}
                    value={h.label}
                    maxLength={60}
                    onChange={(e) => handleRename(h.id, 'label', e.target.value)}
                    placeholder="Habit name"
                    className="min-w-0 flex-1 rounded-md border border-[var(--bp-border)] bg-[var(--bp-surface)] px-2.5 py-1.5 text-xs font-medium text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={habits.length <= 1}
                    onClick={() => handleDelete(h.id)}
                    aria-label={`Delete habit ${h.label}`}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--bp-muted)] hover:bg-red-500/15 hover:text-red-300 disabled:opacity-35"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <input
                  type="text"
                  aria-label={`Habit ${idx + 1} description`}
                  value={h.detail}
                  maxLength={140}
                  onChange={(e) => handleRename(h.id, 'detail', e.target.value)}
                  placeholder="Short description (optional)"
                  className="w-full rounded-md border border-[var(--bp-border)]/60 bg-[var(--bp-surface)]/70 px-2.5 py-1.5 text-[11px] text-[var(--bp-muted)] focus:border-[var(--bp-accent)] focus:outline-none focus:text-[#F4F8FF]"
                />
              </div>
            ))}
          </div>

          {/* Add new habit */}
          <form onSubmit={handleSubmitNew} className="space-y-2 border-t border-[var(--bp-border)]/50 pt-3">
            <p className="text-xs font-semibold text-[#F4F8FF]">Add a custom habit</p>
            <input
              type="text"
              aria-label="New habit name"
              value={newLabel}
              maxLength={60}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g. Drink 3L water"
              className="w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-xs text-[#F4F8FF] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
            />
            <input
              type="text"
              aria-label="New habit note"
              value={newDetail}
              maxLength={140}
              onChange={(e) => setNewDetail(e.target.value)}
              placeholder="Short tip (optional)"
              className="w-full rounded-lg border border-[var(--bp-border)]/70 bg-[var(--bp-bg)] px-3 py-1.5 text-xs text-[#F4F8FF] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newLabel.trim() || habits.length >= 12}
              className="bm-btn-primary inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add habit</span>
            </button>
          </form>

          {/* Quick-add ideas */}
          <div className="border-t border-[var(--bp-border)]/50 pt-3">
            <p className="mb-2 text-[11px] font-medium text-[var(--bp-muted)]">Quick ideas</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_HABIT_IDEAS.map((idea) => (
                <button
                  key={idea.label}
                  type="button"
                  disabled={habits.length >= 12}
                  onClick={() => handleAddHabit(idea.label, idea.detail)}
                  className="rounded-md border border-[var(--bp-border)] bg-[var(--bp-bg)] px-2 py-1 text-[11px] font-medium text-[var(--bp-accent)] transition-colors hover:border-[var(--bp-accent)] disabled:opacity-40"
                >
                  + {idea.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--bp-border)]/60 py-2 text-[11px] font-medium text-[var(--bp-muted)] hover:border-[var(--bp-accent)] hover:text-[#F4F8FF]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset to default habits</span>
          </button>
        </div>
      )}
    </section>
  );
}
