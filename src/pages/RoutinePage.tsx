import { useMemo, useState } from 'react';
import {
  Plus,
  Clock,
  Check,
  Pencil,
  Trash2,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { RoutinePreview } from '../components/RoutinePreview';
import type { CustomRoutine, DailyRoutineTask, RoutineCategory } from '../types/workout';
import { createId, sortRoutineTasks } from '../utils/calendar';

interface RoutinePageProps {
  tasks: DailyRoutineTask[];
  activeWeekLabel: string;
  customRoutines: CustomRoutine[];
  onSaveTasks: (nextTasks: DailyRoutineTask[]) => void;
  onApplyCustom: (routine: CustomRoutine) => void;
  onDeleteCustom: (routineId: string) => void;
  onOpenUpload: () => void;
}

const CATEGORY_OPTIONS: Array<{ id: RoutineCategory; label: string; colorClass: string }> = [
  { id: 'morning', label: 'Morning', colorClass: 'text-[var(--bp-accent-light)]' },
  { id: 'workout', label: 'Workout', colorClass: 'text-[var(--bp-accent)]' },
  { id: 'work', label: 'Focus', colorClass: 'text-[#C4B5FD]' },
  { id: 'recovery', label: 'Recovery', colorClass: 'text-[#22C55E]' },
  { id: 'evening', label: 'Evening', colorClass: 'text-[#FDE047]' },
];

const STARTER_DAY_TASKS: Array<Omit<DailyRoutineTask, 'id' | 'completed'>> = [
  { time: '07:00', title: 'Wake up, hydrate & light mobility', category: 'morning', durationMin: 15, notes: 'Drink water before caffeine.' },
  { time: '09:00', title: 'Deep focus block', category: 'work', durationMin: 90, notes: 'Single priority task, no distractions.' },
  { time: '12:30', title: 'Balanced meal & walk', category: 'recovery', durationMin: 30, notes: 'Step away from screens.' },
  { time: '17:30', title: 'Training session', category: 'workout', durationMin: 45, notes: 'Warm up 5 minutes first.' },
  { time: '22:00', title: 'Wind down & prepare tomorrow', category: 'evening', durationMin: 20, notes: 'Target 8–10 hours of sleep.' },
];

function formatClockTime(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number.parseInt(hStr ?? '8', 10);
  const m = Number.parseInt(mStr ?? '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function RoutinePage({
  tasks,
  activeWeekLabel,
  customRoutines,
  onSaveTasks,
  onApplyCustom,
  onDeleteCustom,
  onOpenUpload,
}: RoutinePageProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | RoutineCategory>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [time, setTime] = useState('08:00');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RoutineCategory>('morning');
  const [durationMin, setDurationMin] = useState('30');
  const [notes, setNotes] = useState('');

  const sortedTasks = useMemo(() => sortRoutineTasks(tasks), [tasks]);
  const completedCount = sortedTasks.filter((t) => t.completed).length;
  const progressPct = sortedTasks.length > 0 ? Math.round((completedCount / sortedTasks.length) * 100) : 0;

  const filteredTasks = useMemo(() => {
    return sortedTasks.filter((t) => {
      if (statusFilter === 'todo' && t.completed) return false;
      if (statusFilter === 'done' && !t.completed) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      return true;
    });
  }, [sortedTasks, statusFilter, categoryFilter]);

  const nextTask = sortedTasks.find((t) => !t.completed) ?? null;

  const resetForm = () => {
    setEditingId(null);
    setTime('08:00');
    setTitle('');
    setCategory('morning');
    setDurationMin('30');
    setNotes('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim().slice(0, 100);
    if (!cleanTitle) return;
    const cleanTime = /^\d{2}:\d{2}$/.test(time) ? time : '08:00';
    const parsedDur = Number.parseInt(durationMin, 10);
    const safeDur =
      !Number.isNaN(parsedDur) && parsedDur >= 5 && parsedDur <= 600 ? parsedDur : undefined;

    if (editingId) {
      onSaveTasks(
        sortRoutineTasks(
          tasks.map((t) =>
            t.id === editingId
              ? {
                  ...t,
                  time: cleanTime,
                  title: cleanTitle,
                  category,
                  durationMin: safeDur,
                  notes: notes.trim().slice(0, 200),
                }
              : t,
          ),
        ),
      );
    } else {
      const next: DailyRoutineTask = {
        id: createId('tk'),
        time: cleanTime,
        title: cleanTitle,
        category,
        ...(safeDur ? { durationMin: safeDur } : {}),
        notes: notes.trim().slice(0, 200),
        completed: false,
      };
      onSaveTasks(sortRoutineTasks([...tasks, next]));
    }
    resetForm();
  };

  const handleStartEdit = (task: DailyRoutineTask) => {
    setEditingId(task.id);
    setTime(task.time);
    setTitle(task.title);
    setCategory(task.category);
    setDurationMin(task.durationMin ? String(task.durationMin) : '');
    setNotes(task.notes);
  };

  const handleToggleComplete = (taskId: string) => {
    onSaveTasks(tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)));
  };

  const handleDelete = (taskId: string) => {
    onSaveTasks(tasks.filter((t) => t.id !== taskId));
    if (editingId === taskId) resetForm();
  };

  const handleResetChecks = () => {
    onSaveTasks(tasks.map((t) => ({ ...t, completed: false })));
  };

  const handleLoadStarter = () => {
    const generated: DailyRoutineTask[] = STARTER_DAY_TASKS.map((t) => ({
      ...t,
      id: createId('tk'),
      completed: false,
    }));
    onSaveTasks(sortRoutineTasks([...tasks, ...generated]));
  };

  return (
    <div className="bm-animate-grid space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F4F8FF] sm:text-3xl">
            Daily Routine
          </h1>
          <p className="mt-1 text-sm text-[var(--bp-muted)]">
            Plan your daily schedule, check off tasks by time, and manage uploaded workout plans.
          </p>
        </div>
        {sortedTasks.length > 0 && completedCount > 0 && (
          <button
            type="button"
            onClick={handleResetChecks}
            className="bm-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[var(--bp-accent)]" aria-hidden="true" />
            <span>Reset day checks</span>
          </button>
        )}
      </div>

      {/* Progress Banner */}
      <section className="bp-card rounded-2xl border p-5" aria-label="Daily routine progress">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[var(--bp-muted)]">
              {nextTask
                ? `Up next: ${formatClockTime(nextTask.time)} · ${nextTask.title}`
                : sortedTasks.length > 0
                  ? 'Every task on your schedule is complete.'
                  : 'Add your first scheduled task to build your daily flow.'}
            </p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-[#F4F8FF]">
              {completedCount}/{sortedTasks.length} tasks done
            </p>
          </div>
          <span className="text-2xl font-extrabold tabular-nums text-[var(--bp-accent)]">
            {progressPct}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Routine completion"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          className="mt-3 overflow-hidden rounded-full bg-[var(--bp-bg)]"
        >
          <svg
            className="bm-progress-load-reveal block h-2.5 w-full"
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="bp-routine-bar-grad" x1="0" y1="0" x2="100" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="var(--bp-strong)" />
                <stop offset="58%" stopColor="var(--bp-accent)" />
                <stop offset="100%" stopColor="#22C55E" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="10" fill="var(--bp-bg)" />
            <rect
              className="bm-progress-bar-svg"
              x="0"
              y="0"
              width={progressPct}
              height="10"
              fill="url(#bp-routine-bar-grad)"
            />
          </svg>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        {/* Daily Schedule Timeline */}
        <section className="bp-card rounded-2xl border p-5" aria-label="Scheduled daily tasks">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--bp-border)]/60 pb-4">
            <div
              role="group"
              aria-label="Filter routine tasks by status"
              className="inline-flex rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] p-1"
            >
              {(['all', 'todo', 'done'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  aria-pressed={statusFilter === status}
                  className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                    statusFilter === status
                      ? 'bg-[var(--bp-strong)] text-[#F4F8FF]'
                      : 'text-[var(--bp-muted)] hover:text-[#F4F8FF]'
                  }`}
                >
                  {status === 'todo' ? 'To do' : status}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | RoutineCategory)}
              className="min-h-[44px] min-w-[160px] max-w-full cursor-pointer rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-sm font-semibold text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
            >
              <option value="all">All categories</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {sortedTasks.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[var(--bp-border)] bg-[var(--bp-bg)]/60 px-5 py-10 text-center">
              <Clock className="mx-auto h-9 w-9 text-[var(--bp-accent)]/70" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-[#F4F8FF]">
                Your daily schedule is empty
              </h2>
              <p className="mt-1 text-sm text-[var(--bp-muted)]">
                Add tasks with times on the right, or start from a balanced sample day.
              </p>
              <button
                type="button"
                onClick={handleLoadStarter}
                className="bm-btn-secondary mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--bp-accent)]" aria-hidden="true" />
                <span>Add balanced starter schedule</span>
              </button>
            </div>
          ) : filteredTasks.length === 0 ? (
            <p className="mt-5 text-center text-sm text-[var(--bp-muted)]">
              No tasks match the current filters.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--bp-border)]/50">
              {filteredTasks.map((task) => {
                const cat = CATEGORY_OPTIONS.find((c) => c.id === task.category);
                return (
                  <li key={task.id} className="flex items-start gap-3 py-3.5 first:pt-1 last:pb-1">
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(task.id)}
                      aria-label={`Mark ${task.title} ${task.completed ? 'incomplete' : 'complete'}`}
                      aria-pressed={task.completed}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        task.completed
                          ? 'border-[#22C55E] bg-[#22C55E] text-[var(--bp-bg)]'
                          : 'border-[var(--bp-border)] bg-[var(--bp-bg)] hover:border-[var(--bp-accent)]'
                      }`}
                    >
                      {task.completed && <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />}
                    </button>

                    <div className="w-[74px] shrink-0 pt-0.5">
                      <span className="text-xs font-bold tabular-nums text-[var(--bp-accent-light)]">
                        {formatClockTime(task.time)}
                      </span>
                      {task.durationMin && (
                        <span className="block text-[11px] tabular-nums text-[var(--bp-muted)]">
                          {task.durationMin} min
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold ${
                          task.completed ? 'text-[#22C55E] line-through' : 'text-[#F4F8FF]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--bp-muted)]">
                        {cat && <span className={cat.colorClass}>{cat.label}</span>}
                        {task.notes && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{task.notes}</span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(task)}
                        aria-label={`Edit task ${task.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--bp-muted)] hover:bg-[var(--bp-surface-hover)] hover:text-[#F4F8FF]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(task.id)}
                        aria-label={`Delete task ${task.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--bp-muted)] hover:bg-red-500/15 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right Side: Add / Edit Task Form + Saved Workout Plans */}
        <div className="space-y-5">
          <section className="bp-card rounded-2xl border p-5" aria-label="Add or edit routine task">
            <h2 className="text-base font-semibold text-[#F4F8FF]">
              {editingId ? 'Edit task' : 'Add scheduled task'}
            </h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rt-time" className="block text-xs font-semibold text-[#F4F8FF]">
                    Time
                  </label>
                  <input
                    id="rt-time"
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-sm tabular-nums text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="rt-dur" className="block text-xs font-semibold text-[#F4F8FF]">
                    Minutes
                  </label>
                  <input
                    id="rt-dur"
                    type="number"
                    min={5}
                    max={600}
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    placeholder="30"
                    className="mt-1 w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-sm tabular-nums text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rt-title" className="block text-xs font-semibold text-[#F4F8FF]">
                  Task name
                </label>
                <input
                  id="rt-title"
                  type="text"
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Morning run or study session"
                  className="mt-1 w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-sm text-[#F4F8FF] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="rt-cat" className="block text-xs font-semibold text-[#F4F8FF]">
                  Category
                </label>
                <select
                  id="rt-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as RoutineCategory)}
                  className="mt-1 w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-sm text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="rt-notes" className="block text-xs font-semibold text-[#F4F8FF]">
                  Notes (optional)
                </label>
                <input
                  id="rt-notes"
                  type="text"
                  maxLength={200}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Short reminder"
                  className="mt-1 w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-sm text-[#F4F8FF] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={!title.trim()}
                  className="bm-btn-primary inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-semibold disabled:opacity-45"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{editingId ? 'Save task' : 'Add task'}</span>
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="bm-btn-secondary inline-flex min-h-[42px] items-center justify-center rounded-lg px-3 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>

          <RoutinePreview
            activeWeekLabel={activeWeekLabel}
            customRoutines={customRoutines}
            onApplyCustom={onApplyCustom}
            onDeleteCustom={onDeleteCustom}
            onOpenUpload={onOpenUpload}
          />
        </div>
      </div>
    </div>
  );
}
