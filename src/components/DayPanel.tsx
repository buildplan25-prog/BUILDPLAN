import { useEffect, useMemo, useState } from 'react';
import {
  X,
  Plus,
  Pencil,
  Trash2,
  Timer,
  Search,
  Check,
  Dumbbell,
} from 'lucide-react';
import {
  ALL_EXERCISES,
  DEFAULT_SETS_REPS_BY_LEVEL,
  EQUIPMENT_FILTERS,
  EXERCISE_CATALOG,
  filterExercises,
  FITNESS_LEVEL_OPTIONS,
  formatLevelLabel,
  getSuggestedSetsReps,
  SETS_REPS_PRESETS,
  type ExerciseEquipment,
  type FlattenedExercise,
} from '../data/exerciseOptions';
import type { Exercise, FitnessLevel, WorkoutEntry } from '../types/workout';
import {
  createId,
  formatDayHeading,
  MAX_EXERCISES_PER_ENTRY,
  MAX_TEXT_LENGTH,
  MAX_TITLE_LENGTH,
} from '../utils/calendar';

interface DayPanelProps {
  dateKey: string;
  entries: WorkoutEntry[];
  defaultLevel: FitnessLevel;
  onClose: () => void;
  onAddEntry: (entry: Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateEntry: (entryId: string, patch: Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onDeleteEntry: (entryId: string) => void;
  onToggleComplete: (entryId: string, dateKey: string) => void;
  onStartTimer: (seconds: number) => void;
}

interface FormExercise {
  id: string;
  name: string;
  setsReps: string;
  level: FitnessLevel;
  customSetsReps: boolean;
}

export function DayPanel({
  dateKey,
  entries,
  defaultLevel,
  onClose,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onToggleComplete,
  onStartTimer,
}: DayPanelProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [completed, setCompleted] = useState(false);
  const [isRestDay, setIsRestDay] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState<FitnessLevel>(defaultLevel);
  const [exercises, setExercises] = useState<FormExercise[]>([]);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showLibrary, setShowLibrary] = useState(true);
  const [libCategory, setLibCategory] = useState<string>('all');
  const [libEquipment, setLibEquipment] = useState<'All' | ExerciseEquipment>('All');
  const [libQuery, setLibQuery] = useState('');

  const filteredLibrary = useMemo(
    () =>
      filterExercises({
        categoryId: libCategory,
        equipment: libEquipment,
        query: libQuery,
      }),
    [libCategory, libEquipment, libQuery],
  );

  const selectedNamesSet = useMemo(
    () => new Set(exercises.map((ex) => ex.name.trim().toLowerCase()).filter(Boolean)),
    [exercises],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    setIsFormOpen(false);
    setEditingId(null);
    setConfirmDeleteId(null);
    setError('');
  }, [dateKey]);

  const createBlankExercise = (lvl: FitnessLevel): FormExercise => {
    const preset = DEFAULT_SETS_REPS_BY_LEVEL[lvl];
    return {
      id: createId('ex'),
      name: '',
      setsReps: preset,
      level: lvl,
      customSetsReps: !SETS_REPS_PRESETS.includes(preset),
    };
  };

  const openAddForm = () => {
    setEditingId(null);
    setTitle('');
    setNotes('');
    setCompleted(false);
    setIsRestDay(false);
    setSelectedLevel(defaultLevel);
    setExercises([createBlankExercise(defaultLevel)]);
    setError('');
    setIsFormOpen(true);
  };

  const openEditForm = (entry: WorkoutEntry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setNotes(entry.notes);
    setCompleted(entry.completed);
    setIsRestDay(Boolean(entry.isRestDay));
    const inferredLevel = entry.exercises[0]?.level ?? defaultLevel;
    setSelectedLevel(inferredLevel);
    setExercises(
      entry.exercises.length > 0
        ? entry.exercises.map((ex) => {
            const sr = ex.setsReps || DEFAULT_SETS_REPS_BY_LEVEL[ex.level ?? inferredLevel];
            return {
              id: ex.id,
              name: ex.name,
              setsReps: sr,
              level: ex.level ?? inferredLevel,
              customSetsReps: Boolean(sr && !SETS_REPS_PRESETS.includes(sr)),
            };
          })
        : [createBlankExercise(inferredLevel)],
    );
    setError('');
    setIsFormOpen(true);
  };

  const handleGlobalLevelChange = (lvl: FitnessLevel) => {
    setSelectedLevel(lvl);
    setExercises((prev) =>
      prev.map((item) => {
        const suggested = item.name.trim()
          ? getSuggestedSetsReps(item.name, lvl)
          : DEFAULT_SETS_REPS_BY_LEVEL[lvl];
        return {
          ...item,
          level: lvl,
          setsReps: item.customSetsReps ? item.setsReps : suggested,
          customSetsReps: item.customSetsReps || !SETS_REPS_PRESETS.includes(suggested),
        };
      }),
    );
  };

  const handlePickPresetExercise = (id: string, value: string) => {
    if (!value) return;
    setExercises((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const suggested = getSuggestedSetsReps(value, item.level);
        return {
          ...item,
          name: value,
          setsReps: suggested,
          customSetsReps: !SETS_REPS_PRESETS.includes(suggested),
        };
      }),
    );
  };

  const handleExerciseChange = (
    id: string,
    field: 'name' | 'setsReps' | 'level',
    value: string,
  ) => {
    setExercises((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === 'level') {
          const nextLvl = value as FitnessLevel;
          const suggested = item.name.trim()
            ? getSuggestedSetsReps(item.name, nextLvl)
            : DEFAULT_SETS_REPS_BY_LEVEL[nextLvl];
          return {
            ...item,
            level: nextLvl,
            setsReps: item.customSetsReps ? item.setsReps : suggested,
            customSetsReps: item.customSetsReps || !SETS_REPS_PRESETS.includes(suggested),
          };
        }
        return { ...item, [field]: value };
      }),
    );
  };

  const handleSetsRepsSelect = (id: string, value: string) => {
    setExercises((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (value === '__custom__') {
          return { ...item, customSetsReps: true };
        }
        return { ...item, setsReps: value, customSetsReps: false };
      }),
    );
  };

  const addExerciseRow = () => {
    if (exercises.length >= MAX_EXERCISES_PER_ENTRY) return;
    setExercises((prev) => [...prev, createBlankExercise(selectedLevel)]);
  };

  const handleToggleLibraryExercise = (item: FlattenedExercise) => {
    const key = item.name.toLowerCase();
    setExercises((prev) => {
      const existingIdx = prev.findIndex((ex) => ex.name.trim().toLowerCase() === key);
      if (existingIdx >= 0) {
        return prev.filter((_, idx) => idx !== existingIdx);
      }
      if (prev.length >= MAX_EXERCISES_PER_ENTRY) return prev;
      const suggested = item.defaults[selectedLevel] || DEFAULT_SETS_REPS_BY_LEVEL[selectedLevel];
      const nextItem: FormExercise = {
        id: createId('ex'),
        name: item.name,
        setsReps: suggested,
        level: selectedLevel,
        customSetsReps: !SETS_REPS_PRESETS.includes(suggested),
      };
      // Replace a single blank starter row cleanly so the list stays tidy.
      if (prev.length === 1 && !prev[0].name.trim()) {
        return [nextItem];
      }
      return [...prev, nextItem];
    });
  };

  const removeExerciseRow = (id: string) => {
    setExercises((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim().slice(0, MAX_TITLE_LENGTH);
    if (!cleanTitle) {
      setError('Please enter a workout title.');
      return;
    }

    const cleanExercises: Exercise[] = exercises
      .map((ex) => ({
        id: ex.id,
        name: ex.name.trim().slice(0, MAX_TITLE_LENGTH),
        setsReps: ex.setsReps.trim().slice(0, 64),
        level: ex.level,
      }))
      .filter((ex) => ex.name.length > 0);

    const payload = {
      date: dateKey,
      title: cleanTitle,
      exercises: cleanExercises,
      notes: notes.trim().slice(0, MAX_TEXT_LENGTH),
      completed,
      isRestDay,
    };

    if (editingId) {
      onUpdateEntry(editingId, payload);
    } else {
      onAddEntry(payload);
    }

    setIsFormOpen(false);
    setEditingId(null);
    setError('');
  };

  return (
    <div
      className="bm-backdrop fixed inset-0 z-50 flex items-end justify-end bg-black/70 backdrop-blur-sm md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-panel-heading"
      onClick={onClose}
    >
      <div
        className="bm-drawer-panel flex max-h-[90vh] w-full flex-col rounded-t-3xl border border-[var(--bp-border-soft)] bg-[var(--bp-surface)] md:max-h-full md:max-w-lg md:rounded-t-none md:rounded-l-2xl md:border-y-0 md:border-r-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet handle */}
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-[var(--bp-border-soft)] md:hidden" aria-hidden="true" />

        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--bp-border-soft)] px-6 py-5">
          <div className="min-w-0">
            <h2 id="day-panel-heading" className="text-lg font-bold text-[#F2F6FA]">
              {formatDayHeading(dateKey)}
            </h2>
            <p className="mt-1 text-xs tabular-nums text-[var(--bp-muted)]">
              {entries.length === 0
                ? 'No workouts planned'
                : `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} scheduled`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close day panel"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--bp-muted)] transition-colors hover:bg-[#1A2330] hover:text-[#F2F6FA]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {!isFormOpen ? (
            <div className="space-y-4">
              {entries.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/60 p-6 text-center">
                  <p className="text-sm font-medium text-[#F2F6FA]">
                    Nothing scheduled for this day yet.
                  </p>
                  <p className="mt-1 text-xs text-[var(--bp-muted)]">
                    Add your own workout and select the exercises, sets × reps, and level you want.
                  </p>
                  <div className="mt-5 flex justify-center">
                    <button
                      type="button"
                      onClick={openAddForm}
                      className="bm-btn-primary inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Add workout
                    </button>
                  </div>
                </div>
              ) : (
                entries.map((entry) => (
                  <article
                    key={entry.id}
                    className={`rounded-xl border p-4 transition-colors ${
                      entry.completed
                        ? 'border-[#2ECC71]/55 bg-[#1B8A4E]/15'
                        : entry.isRestDay
                          ? 'border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/60'
                          : 'border-[var(--bp-strong)]/45 bg-[var(--bp-strong)]/10'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        id={`entry-chk-${entry.id}`}
                        checked={entry.completed}
                        onChange={() => onToggleComplete(entry.id, dateKey)}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#2ECC71]"
                      />
                      <div className="min-w-0 flex-1">
                        <label
                          htmlFor={`entry-chk-${entry.id}`}
                          className={`block cursor-pointer text-base font-semibold leading-snug ${
                            entry.completed ? 'text-[#2ECC71] line-through' : 'text-[#F2F6FA]'
                          }`}
                        >
                          {entry.title}
                        </label>
                        <p className="mt-0.5 text-xs text-[var(--bp-muted)]">
                          {entry.completed
                            ? entry.isRestDay
                              ? 'Recovery completed'
                              : 'Completed'
                            : entry.isRestDay
                              ? 'Rest day'
                              : 'Planned workout'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(entry)}
                          aria-label={`Edit ${entry.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--bp-muted)] transition-colors hover:bg-[#1A2330] hover:text-[#F2F6FA]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.id)}
                          aria-label={`Delete ${entry.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--bp-muted)] transition-colors hover:bg-red-500/15 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {entry.exercises.length > 0 && (
                      <ul className="mt-3.5 space-y-2 border-t border-[var(--bp-border-soft)]/80 pt-3">
                        {entry.exercises.map((ex) => (
                          <li
                            key={ex.id}
                            className="flex items-center justify-between gap-3 text-sm"
                          >
                            <div className="min-w-0">
                              <span className="text-[#F2F6FA]">{ex.name}</span>
                              {ex.level && (
                                <span className="ml-2 text-[11px] font-medium text-[#2ECC71]">
                                  {formatLevelLabel(ex.level)}
                                </span>
                              )}
                            </div>
                            {ex.setsReps && (
                              <span className="shrink-0 text-xs font-medium tabular-nums text-[var(--bp-accent)]">
                                {ex.setsReps}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}

                    {entry.notes && (
                      <p className="mt-3 border-t border-[var(--bp-border-soft)]/80 pt-3 text-xs leading-relaxed text-[var(--bp-muted)]">
                        {entry.notes}
                      </p>
                    )}

                    {!entry.isRestDay && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            onStartTimer(60);
                            onClose();
                          }}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/70 px-2.5 text-xs font-medium text-[var(--bp-accent)] transition-colors hover:border-[var(--bp-accent)]"
                        >
                          <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                          Rest 60s
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onStartTimer(90);
                            onClose();
                          }}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/70 px-2.5 text-xs font-medium text-[var(--bp-accent)] transition-colors hover:border-[var(--bp-accent)]"
                        >
                          <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                          Rest 90s
                        </button>
                      </div>
                    )}

                    {confirmDeleteId === entry.id && (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-red-400/40 bg-red-950/30 p-3">
                        <span className="text-xs text-red-200">Delete this entry?</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--bp-muted)] hover:text-[#F2F6FA]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteEntry(entry.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>
          ) : (
            <form id="workout-entry-form" onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="wo-title" className="block text-xs font-semibold text-[#F2F6FA]">
                  Workout title
                </label>
                <input
                  id="wo-title"
                  type="text"
                  value={title}
                  maxLength={MAX_TITLE_LENGTH}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. Upper Body, Legs, or Cardio"
                  className="mt-1.5 w-full rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-bg)] px-3.5 py-2.5 text-sm text-[#F2F6FA] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
                />
                {error && (
                  <p role="alert" className="mt-1.5 text-xs text-red-300">
                    {error}
                  </p>
                )}
              </div>

              {/* Workout Level Selector */}
              <div>
                <span className="block text-xs font-semibold text-[#F2F6FA]">
                  Workout level
                </span>
                <div
                  role="group"
                  aria-label="Workout level"
                  className="mt-1.5 grid grid-cols-4 gap-1.5"
                >
                  {FITNESS_LEVEL_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleGlobalLevelChange(opt.id)}
                      aria-pressed={selectedLevel === opt.id}
                      title={opt.hint}
                      className={`min-h-[36px] rounded-lg border px-2 text-xs font-semibold transition-colors ${
                        selectedLevel === opt.id
                          ? 'border-[#2ECC71] bg-[#1B8A4E]/25 text-[#F2F6FA]'
                          : 'border-[var(--bp-border-soft)] bg-[var(--bp-bg)] text-[var(--bp-muted)] hover:text-[#F2F6FA]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#F2F6FA]">
                  <input
                    type="checkbox"
                    checked={isRestDay}
                    onChange={(e) => setIsRestDay(e.target.checked)}
                    className="h-4 w-4 accent-[var(--bp-strong)]"
                  />
                  Mark as rest day
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#F2F6FA]">
                  <input
                    type="checkbox"
                    checked={completed}
                    onChange={(e) => setCompleted(e.target.checked)}
                    className="h-4 w-4 accent-[#2ECC71]"
                  />
                  Completed
                </label>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F2F6FA]">
                    Exercises ({exercises.filter((ex) => ex.name.trim()).length})
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowLibrary((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#22C55E] hover:underline"
                    >
                      <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
                      {showLibrary ? 'Hide library' : `Browse library (${ALL_EXERCISES.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={addExerciseRow}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--bp-accent)] hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Custom row
                    </button>
                  </div>
                </div>

                {/* Categorized & Searchable Exercise Library */}
                {showLibrary && (
                  <div className="mt-2.5 rounded-xl border border-[var(--bp-border)] bg-[var(--bp-bg)]/90 p-3">
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--bp-muted)]"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={libQuery}
                        onChange={(e) => setLibQuery(e.target.value)}
                        aria-label="Search exercises"
                        placeholder="Search 150+ exercises (e.g. bench, squat, curl, plank)…"
                        className="w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] py-2 pl-8 pr-3 text-xs text-[#F4F8FF] placeholder:text-[var(--bp-muted)]/70 focus:border-[var(--bp-accent)] focus:outline-none"
                      />
                    </div>

                    {/* Category Tabs */}
                    <div
                      role="tablist"
                      aria-label="Exercise categories"
                      className="mt-2.5 flex flex-wrap gap-1.5"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={libCategory === 'all'}
                        onClick={() => setLibCategory('all')}
                        className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          libCategory === 'all'
                            ? 'border-[var(--bp-accent)] bg-[var(--bp-strong)]/30 text-[#F4F8FF]'
                            : 'border-[var(--bp-border)] bg-[var(--bp-bg)]/80 text-[var(--bp-muted)] hover:text-[#F4F8FF]'
                        }`}
                      >
                        All ({ALL_EXERCISES.length})
                      </button>
                      {EXERCISE_CATALOG.map((group) => (
                        <button
                          key={group.id}
                          type="button"
                          role="tab"
                          aria-selected={libCategory === group.id}
                          onClick={() => setLibCategory(group.id)}
                          className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            libCategory === group.id
                              ? 'border-[var(--bp-accent)] bg-[var(--bp-strong)]/30 text-[#F4F8FF]'
                              : 'border-[var(--bp-border)] bg-[var(--bp-bg)]/80 text-[var(--bp-muted)] hover:text-[#F4F8FF]'
                          }`}
                        >
                          {group.category} ({group.items.length})
                        </button>
                      ))}
                    </div>

                    {/* Equipment Filter Row */}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[var(--bp-border)]/50 pt-2">
                      {EQUIPMENT_FILTERS.map((eq) => (
                        <button
                          key={eq}
                          type="button"
                          aria-pressed={libEquipment === eq}
                          onClick={() => setLibEquipment(eq)}
                          className={`shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                            libEquipment === eq
                              ? 'bg-[#22C55E]/25 text-[#86EFAC]'
                              : 'bg-[var(--bp-surface)]/80 text-[var(--bp-muted)] hover:text-[#F4F8FF]'
                          }`}
                        >
                          {eq}
                        </button>
                      ))}
                    </div>

                    {/* Filtered Results List */}
                    <div className="bp-scroll-touch mt-2 max-h-52 space-y-1 overflow-y-auto pr-1">
                      {filteredLibrary.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[var(--bp-muted)]">
                          No exercises match your filter. You can still type any exercise below.
                        </p>
                      ) : (
                        filteredLibrary.map((item) => {
                          const isAdded = selectedNamesSet.has(item.name.toLowerCase());
                          const suggested = item.defaults[selectedLevel];
                          return (
                            <button
                              key={`${item.categoryId}-${item.name}`}
                              type="button"
                              onClick={() => handleToggleLibraryExercise(item)}
                              aria-pressed={isAdded}
                              className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                                isAdded
                                  ? 'border-[#22C55E]/55 bg-[#15803D]/20'
                                  : 'border-transparent bg-[var(--bp-surface)]/70 hover:border-[var(--bp-accent)]/40 hover:bg-[var(--bp-surface-hover)]'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#F4F8FF]">
                                  {item.name}
                                </p>
                                <p className="truncate text-[10px] text-[var(--bp-muted)]">
                                  {item.category} · {item.equipment} · {suggested}
                                </p>
                              </div>
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold ${
                                  isAdded
                                    ? 'bg-[#22C55E] text-[#03150A]'
                                    : 'bg-[var(--bp-strong)]/25 text-[var(--bp-accent-light)]'
                                }`}
                              >
                                {isAdded ? (
                                  <>
                                    <Check className="h-3 w-3" aria-hidden="true" />
                                    Added
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-3 w-3" aria-hidden="true" />
                                    Add
                                  </>
                                )}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                <div className="mt-2.5 space-y-3">
                  {exercises.map((ex, idx) => (
                    <div
                      key={ex.id}
                      className="rounded-xl border border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/70 p-3 space-y-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Quick select exercise ${idx + 1}`}
                          value=""
                          onChange={(e) => handlePickPresetExercise(ex.id, e.target.value)}
                          className="min-w-0 flex-1 rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-surface)] px-2.5 py-2 text-xs text-[#F2F6FA] focus:border-[var(--bp-accent)] focus:outline-none"
                        >
                          <option value="">Choose an exercise…</option>
                          {EXERCISE_CATALOG.map((group) => (
                            <optgroup key={group.category} label={group.category}>
                              {group.items.map((item) => (
                                <option key={item.name} value={item.name}>
                                  {item.name} ({item.defaults[ex.level]})
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => removeExerciseRow(ex.id)}
                          aria-label={`Remove exercise ${idx + 1}`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--bp-muted)] hover:bg-[#1A2330] hover:text-red-300"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <input
                        type="text"
                        aria-label={`Exercise ${idx + 1} name`}
                        value={ex.name}
                        maxLength={MAX_TITLE_LENGTH}
                        onChange={(e) => handleExerciseChange(ex.id, 'name', e.target.value)}
                        placeholder="Or type any exercise name"
                        className="w-full rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-bg)] px-3 py-2 text-sm text-[#F2F6FA] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor={`ex-sr-sel-${ex.id}`}
                            className="mb-1 block text-[11px] font-medium text-[var(--bp-muted)]"
                          >
                            Sets × reps
                          </label>
                          <select
                            id={`ex-sr-sel-${ex.id}`}
                            aria-label={`Exercise ${idx + 1} sets and reps preset`}
                            value={ex.customSetsReps ? '__custom__' : ex.setsReps}
                            onChange={(e) => handleSetsRepsSelect(ex.id, e.target.value)}
                            className="w-full rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-surface)] px-2.5 py-2 text-xs tabular-nums text-[#F2F6FA] focus:border-[var(--bp-accent)] focus:outline-none"
                          >
                            {SETS_REPS_PRESETS.map((preset) => (
                              <option key={preset} value={preset}>
                                {preset}
                              </option>
                            ))}
                            <option value="__custom__">Custom…</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor={`ex-lvl-sel-${ex.id}`}
                            className="mb-1 block text-[11px] font-medium text-[var(--bp-muted)]"
                          >
                            Level
                          </label>
                          <select
                            id={`ex-lvl-sel-${ex.id}`}
                            aria-label={`Exercise ${idx + 1} level`}
                            value={ex.level}
                            onChange={(e) => handleExerciseChange(ex.id, 'level', e.target.value)}
                            className="w-full rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-surface)] px-2.5 py-2 text-xs text-[#F2F6FA] focus:border-[var(--bp-accent)] focus:outline-none"
                          >
                            {FITNESS_LEVEL_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {ex.customSetsReps && (
                        <input
                          type="text"
                          aria-label={`Exercise ${idx + 1} custom sets and reps`}
                          value={ex.setsReps}
                          maxLength={64}
                          onChange={(e) => handleExerciseChange(ex.id, 'setsReps', e.target.value)}
                          placeholder="e.g. 4×20 or 3×1 min"
                          className="w-full rounded-lg border border-[var(--bp-accent)]/60 bg-[var(--bp-bg)] px-3 py-2 text-xs tabular-nums text-[#F2F6FA] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="wo-notes" className="block text-xs font-semibold text-[#F2F6FA]">
                  Notes
                </label>
                <textarea
                  id="wo-notes"
                  rows={3}
                  value={notes}
                  maxLength={MAX_TEXT_LENGTH}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Form cues, weights, or how the session felt."
                  className="mt-1.5 w-full resize-none rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-bg)] px-3.5 py-2.5 text-sm text-[#F2F6FA] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
                />
              </div>
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="border-t border-[var(--bp-border-soft)] px-6 py-4">
          {!isFormOpen ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={openAddForm}
                className="bm-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add workout
              </button>
              <button
                type="button"
                onClick={onClose}
                className="bm-btn-secondary inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-sm font-medium"
              >
                Done
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button
                type="submit"
                form="workout-entry-form"
                className="bm-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg px-4 text-sm font-semibold"
              >
                {editingId ? 'Save changes' : 'Save workout'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsFormOpen(false);
                  setEditingId(null);
                  setError('');
                }}
                className="bm-btn-secondary inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-sm font-medium"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
