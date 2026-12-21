import { useRef, useState } from 'react';
import { X, Upload, CheckCircle2, Camera, Trash2, User as UserIcon } from 'lucide-react';
import type { FitnessGoal, FitnessLevel, UserProfile } from '../types/workout';
import { resizeImageToAvatarDataUrl } from '../utils/avatar';

interface ProfileOnboardingModalProps {
  initialProfile: UserProfile | null;
  defaultName?: string;
  isFirstTime?: boolean;
  onSave: (profile: UserProfile) => void;
  onClose: () => void;
  onOpenPlanUpload?: () => void;
}

const GOAL_OPTIONS: Array<{ id: FitnessGoal; label: string; desc: string }> = [
  { id: 'build_muscle', label: 'Build muscle', desc: 'Strength & size progression' },
  { id: 'lose_fat', label: 'Lose fat', desc: 'High energy & conditioning' },
  { id: 'stay_fit', label: 'Stay fit', desc: 'Balanced daily movement' },
  { id: 'strength', label: 'Gain strength', desc: 'Progressive overload focus' },
  { id: 'custom', label: 'My own goal', desc: 'Follow your uploaded plan' },
];

const WEIGHT_OPTIONS = [
  'Under 50 kg (110 lb)',
  '50–59 kg (110–130 lb)',
  '60–69 kg (132–152 lb)',
  '70–79 kg (154–174 lb)',
  '80–89 kg (176–196 lb)',
  '90–99 kg (198–218 lb)',
  '100+ kg (220+ lb)',
];

const HEIGHT_OPTIONS = [
  'Under 155 cm (5\'1")',
  '155–164 cm (5\'1"–5\'5")',
  '165–174 cm (5\'5"–5\'9")',
  '175–184 cm (5\'9"–6\'0")',
  '185–194 cm (6\'1"–6\'4")',
  '195+ cm (6\'5"+)',
];

const AGE_OPTIONS = Array.from({ length: 69 }, (_, i) => i + 12); // 12 to 80

const LEVEL_OPTIONS: Array<{ id: FitnessLevel; label: string }> = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
  { id: 'pro', label: 'Pro' },
];

export function ProfileOnboardingModal({
  initialProfile,
  defaultName = '',
  isFirstTime = false,
  onSave,
  onClose,
  onOpenPlanUpload,
}: ProfileOnboardingModalProps) {
  const initialWeight = initialProfile?.bodyWeight ?? '';
  const initialHeight = initialProfile?.bodyHeight ?? '';
  const initialGoals: FitnessGoal[] =
    initialProfile?.goals && initialProfile.goals.length > 0
      ? initialProfile.goals
      : initialProfile?.goal
        ? [initialProfile.goal]
        : ['build_muscle'];

  const [name, setName] = useState(initialProfile?.name ?? defaultName);
  const [age, setAge] = useState(initialProfile?.age ? String(initialProfile.age) : '');
  const [bodyWeight, setBodyWeight] = useState(initialWeight);
  const [customWeightMode, setCustomWeightMode] = useState(
    Boolean(initialWeight && !WEIGHT_OPTIONS.includes(initialWeight)),
  );
  const [bodyHeight, setBodyHeight] = useState(initialHeight);
  const [customHeightMode, setCustomHeightMode] = useState(
    Boolean(initialHeight && !HEIGHT_OPTIONS.includes(initialHeight)),
  );
  const [bodyType, setBodyType] = useState(initialProfile?.bodyType ?? '');
  const [avatarDataUrl, setAvatarDataUrl] = useState<string>(initialProfile?.avatarDataUrl ?? '');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [goals, setGoals] = useState<FitnessGoal[]>(initialGoals);
  const [goalNote, setGoalNote] = useState(initialProfile?.goalNote ?? '');
  const [fitnessLevel, setFitnessLevel] = useState<FitnessLevel>(
    initialProfile?.fitnessLevel ?? 'beginner',
  );
  const [daysPerWeek, setDaysPerWeek] = useState<number>(initialProfile?.daysPerWeek ?? 5);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const toggleGoal = (goalId: FitnessGoal) => {
    setGoals((prev) => {
      if (prev.includes(goalId)) {
        if (prev.length === 1) return prev;
        return prev.filter((g) => g !== goalId);
      }
      return [...prev, goalId];
    });
    if (error) setError('');
  };

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarBusy(true);
    setAvatarError('');
    try {
      const dataUrl = await resizeImageToAvatarDataUrl(file);
      setAvatarDataUrl(dataUrl);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Could not load photo.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().slice(0, 80);
    if (!cleanName) {
      setError('Please enter your name.');
      return;
    }
    if (goals.length === 0) {
      setError('Please choose at least one goal.');
      return;
    }

    let parsedAge: number | undefined;
    if (age.trim()) {
      const n = Number.parseInt(age.trim(), 10);
      if (!Number.isNaN(n) && n >= 10 && n <= 110) {
        parsedAge = n;
      }
    }

    onSave({
      name: cleanName,
      age: parsedAge,
      bodyWeight: bodyWeight.trim().slice(0, 32) || undefined,
      bodyHeight: bodyHeight.trim().slice(0, 32) || undefined,
      bodyType: bodyType.trim().slice(0, 40) || undefined,
      avatarDataUrl: avatarDataUrl || '',
      goal: goals[0],
      goals,
      goalNote: goalNote.trim().slice(0, 300) || undefined,
      fitnessLevel,
      daysPerWeek: Math.max(1, Math.min(7, daysPerWeek)),
      onboardingCompleted: true,
      defaultTimerSeconds: initialProfile?.defaultTimerSeconds ?? 60,
    });
  };

  return (
    <div
      className="bm-backdrop bp-scroll-touch fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      onClick={onClose}
    >
      <div
        className="bp-modal-panel bp-card bp-modal-shell my-auto flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--bp-border)]/60 px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <h2 id="onboarding-title" className="text-lg font-bold text-[#F4F8FF]">
              {isFirstTime ? 'Welcome to BUILDPLAN!' : 'Edit profile & goals'}
            </h2>
            <p className="mt-1 text-xs text-[var(--bp-muted)]">
              Update your photo, details, and goals anytime. Earn points weekly from Bronze to Champion.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--bp-muted)] hover:bg-[var(--bp-surface-hover)] hover:text-[#F4F8FF]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form
          id="profile-onboarding-form"
          onSubmit={handleSubmit}
          className="bp-scroll-touch min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5"
        >
          {/* Profile picture editor */}
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--bp-border)]/60 bg-[var(--bp-bg)]/70 p-3.5">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-[var(--bp-accent)]/65 bg-[var(--bp-surface)] shadow-[0_0_16px_rgba(0,136,255,0.3)]">
              {avatarDataUrl ? (
                <img
                  src={avatarDataUrl}
                  alt={name ? `${name}'s profile picture` : 'Profile picture preview'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[var(--bp-accent)]">
                  <UserIcon className="h-7 w-7" aria-hidden="true" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#F4F8FF]">Profile picture</p>
              <p className="mt-0.5 text-[11px] text-[var(--bp-muted)]">
                PNG, JPG, or WebP. Resized securely on your device.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarSelected}
                  aria-label="Upload profile picture"
                  className="sr-only"
                />
                <button
                  type="button"
                  disabled={avatarBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="bm-btn-secondary inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold disabled:opacity-50"
                >
                  <Camera className="h-3.5 w-3.5 text-[var(--bp-accent)]" aria-hidden="true" />
                  <span>{avatarBusy ? 'Processing…' : avatarDataUrl ? 'Change photo' : 'Upload photo'}</span>
                </button>
                {avatarDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarDataUrl('');
                      setAvatarError('');
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--bp-border)]/70 px-2.5 text-xs font-medium text-[var(--bp-muted)] transition-colors hover:border-red-400/50 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              {avatarError && (
                <p role="alert" className="mt-1.5 text-[11px] text-red-300">
                  {avatarError}
                </p>
              )}
            </div>
          </div>

          {/* Name & Age Dropdown */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-name" className="block text-xs font-semibold text-[#F4F8FF]">
                Name
              </label>
              <input
                id="pf-name"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Your name"
                className="mt-1.5 w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3.5 py-2.5 text-sm text-[#F4F8FF] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pf-age" className="block text-xs font-semibold text-[#F4F8FF]">
                Age
              </label>
              <select
                id="pf-age"
                value={age}
                onChange={(e) => {
                  setAge(e.target.value);
                  if (error) setError('');
                }}
                className="mt-1.5 w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3.5 py-2.5 text-sm tabular-nums text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
              >
                <option value="">Prefer not to say</option>
                {AGE_OPTIONS.map((yr) => (
                  <option key={yr} value={String(yr)}>
                    {yr} years old
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Weight, Height & Body Type Dropdowns */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pf-weight" className="block text-xs font-semibold text-[#F4F8FF]">
                Weight
              </label>
              <select
                id="pf-weight"
                value={customWeightMode ? '__custom__' : bodyWeight}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setCustomWeightMode(true);
                  } else {
                    setCustomWeightMode(false);
                    setBodyWeight(e.target.value);
                  }
                }}
                className="mt-1.5 w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-sm text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
              >
                <option value="">Prefer not to say</option>
                {WEIGHT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
                <option value="__custom__">Custom…</option>
              </select>
              {customWeightMode && (
                <input
                  type="text"
                  aria-label="Custom weight"
                  maxLength={32}
                  value={bodyWeight}
                  onChange={(e) => setBodyWeight(e.target.value)}
                  placeholder="e.g. 68 kg"
                  className="mt-2 w-full rounded-lg border border-[var(--bp-accent)]/60 bg-[var(--bp-bg)] px-3 py-2 text-xs text-[#F4F8FF] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
                />
              )}
            </div>

            <div>
              <label htmlFor="pf-height" className="block text-xs font-semibold text-[#F4F8FF]">
                Height
              </label>
              <select
                id="pf-height"
                value={customHeightMode ? '__custom__' : bodyHeight}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setCustomHeightMode(true);
                  } else {
                    setCustomHeightMode(false);
                    setBodyHeight(e.target.value);
                  }
                }}
                className="mt-1.5 w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-sm text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
              >
                <option value="">Prefer not to say</option>
                {HEIGHT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
                <option value="__custom__">Custom…</option>
              </select>
              {customHeightMode && (
                <input
                  type="text"
                  aria-label="Custom height"
                  maxLength={32}
                  value={bodyHeight}
                  onChange={(e) => setBodyHeight(e.target.value)}
                  placeholder="e.g. 174 cm"
                  className="mt-2 w-full rounded-lg border border-[var(--bp-accent)]/60 bg-[var(--bp-bg)] px-3 py-2 text-xs text-[#F4F8FF] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
                />
              )}
            </div>

            <div>
              <label htmlFor="pf-body" className="block text-xs font-semibold text-[#F4F8FF]">
                Body type
              </label>
              <select
                id="pf-body"
                value={bodyType}
                onChange={(e) => setBodyType(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-sm text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
              >
                <option value="">Prefer not to say</option>
                <option value="Lean">Lean</option>
                <option value="Average">Average</option>
                <option value="Athletic">Athletic</option>
                <option value="Broad">Broad</option>
                <option value="Muscular">Muscular</option>
                <option value="Curvy">Curvy</option>
              </select>
            </div>
          </div>

          {/* Multi-Select Goals */}
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[#F4F8FF]">
                What do you want to achieve?
              </span>
              <span className="text-[11px] font-medium text-[var(--bp-accent)]">
                Select multiple ({goals.length} chosen)
              </span>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {GOAL_OPTIONS.map((opt) => {
                const selected = goals.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleGoal(opt.id)}
                    aria-pressed={selected}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                      selected
                        ? 'border-[var(--bp-accent)] bg-[var(--bp-strong)]/20 shadow-[0_0_16px_rgba(0,136,255,0.22)]'
                        : 'border-[var(--bp-border)]/70 bg-[var(--bp-bg)]/80 hover:border-[var(--bp-accent)]/60'
                    }`}
                  >
                    <CheckCircle2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        selected ? 'text-[var(--bp-accent)]' : 'text-[var(--bp-border)]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#F4F8FF]">{opt.label}</span>
                      <span className="block text-xs text-[var(--bp-muted)]">{opt.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Experience Level */}
          <div>
            <span className="block text-xs font-semibold text-[#F4F8FF]">Experience level</span>
            <div
              className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"
              role="group"
              aria-label="Experience level"
            >
              {LEVEL_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFitnessLevel(opt.id)}
                  aria-pressed={fitnessLevel === opt.id}
                  className={`min-h-[40px] whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-all sm:text-sm ${
                    fitnessLevel === opt.id
                      ? 'border-[var(--bp-accent)] bg-[var(--bp-strong)]/30 text-[#F4F8FF] shadow-[0_0_14px_rgba(0,136,255,0.25)]'
                      : 'border-[var(--bp-border)]/80 bg-[var(--bp-bg)] text-[var(--bp-muted)] hover:border-[var(--bp-accent)]/50 hover:text-[#F4F8FF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Workouts per week */}
          <div>
            <label htmlFor="pf-days" className="block text-xs font-semibold text-[#F4F8FF]">
              Target workouts per week ({daysPerWeek})
            </label>
            <input
              id="pf-days"
              type="range"
              min={1}
              max={7}
              value={daysPerWeek}
              onChange={(e) => setDaysPerWeek(Number(e.target.value))}
              className="mt-2.5 w-full cursor-pointer accent-[var(--bp-accent)]"
            />
          </div>

          <div>
            <label htmlFor="pf-note" className="block text-xs font-semibold text-[#F4F8FF]">
              Focus note (optional)
            </label>
            <textarea
              id="pf-note"
              rows={2}
              maxLength={300}
              value={goalNote}
              onChange={(e) => setGoalNote(e.target.value)}
              placeholder="e.g. Home workouts, running, or aiming for Master rank every week."
              className="mt-1.5 w-full resize-none rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3.5 py-2 text-sm text-[#F4F8FF] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
            />
          </div>

          {onOpenPlanUpload && (
            <button
              type="button"
              onClick={onOpenPlanUpload}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--bp-border)] bg-[var(--bp-bg)]/60 px-4 text-xs font-semibold text-[var(--bp-accent)] transition-colors hover:border-[var(--bp-accent)]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Already have a workout plan file? Upload it now</span>
            </button>
          )}

          {error && (
            <p role="alert" className="text-xs text-red-300">
              {error}
            </p>
          )}
        </form>

        <div className="flex shrink-0 items-center gap-3 border-t border-[var(--bp-border)]/60 px-5 py-4 sm:px-6">
          <button
            type="submit"
            form="profile-onboarding-form"
            className="bm-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg px-4 text-sm font-semibold"
          >
            {isFirstTime ? 'Start my plan' : 'Save profile'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="bm-btn-secondary inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-sm font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
