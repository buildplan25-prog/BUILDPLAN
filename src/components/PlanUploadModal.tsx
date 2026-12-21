import { useRef, useState } from 'react';
import { X, Upload, Download, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { CustomRoutine, WorkoutEntry } from '../types/workout';
import {
  buildSamplePlanJson,
  exportEntriesAsJson,
  parsedPlanToCustomRoutine,
  parseUploadedPlanFile,
  validatePlanFileMeta,
  type ParsedPlanResult,
} from '../utils/planParser';

interface PlanUploadModalProps {
  activeWeekLabel: string;
  currentEntries: WorkoutEntry[];
  onClose: () => void;
  onImportPlan: (
    plan: ParsedPlanResult,
    savedRoutine: CustomRoutine | null,
    mode: 'replace' | 'merge' | 'save-only',
  ) => void;
}

function triggerDownload(content: string, fileName: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function PlanUploadModal({
  activeWeekLabel,
  currentEntries,
  onClose,
  onImportPlan,
}: PlanUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [parsed, setParsed] = useState<ParsedPlanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [planNameOverride, setPlanNameOverride] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setParsed(null);

    const validationError = validatePlanFileMeta(file.name, file.size);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      const text = await file.text();
      const result = parseUploadedPlanFile(file.name, text);
      setParsed(result);
      setPlanNameOverride(result.name);
      if (result.days.length === 0 && result.datedEntries.length === 0) {
        setError(result.warnings[0] || 'No workouts could be extracted from this file.');
      }
    } catch {
      setError('Could not read the selected file.');
    }
  };

  const handleImport = (mode: 'replace' | 'merge' | 'save-only') => {
    if (!parsed) return;
    const namedPlan: ParsedPlanResult = {
      ...parsed,
      name: planNameOverride.trim().slice(0, 100) || parsed.name,
    };
    const savedRoutine = parsedPlanToCustomRoutine(namedPlan);
    onImportPlan(namedPlan, savedRoutine, mode);
    onClose();
  };

  const hasParsedContent =
    parsed !== null && (parsed.days.length > 0 || parsed.datedEntries.length > 0);

  return (
    <div
      className="bm-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-plan-title"
      onClick={onClose}
    >
      <div
        className="bm-drawer-panel flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-[var(--bp-border-soft)] bg-[var(--bp-surface)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--bp-border-soft)] px-6 py-5">
          <div>
            <h2 id="upload-plan-title" className="text-lg font-bold text-[#F2F6FA]">
              Upload a workout plan
            </h2>
            <p className="mt-1 text-xs text-[var(--bp-muted)]">
              Import a planned routine from a coach, friend, or your own notes (.json, .csv, .txt, .md · max 256 KB).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--bp-muted)] hover:bg-[#1A2330] hover:text-[#F2F6FA]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* File Drop / Pick Area */}
          <div className="rounded-xl border border-dashed border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/70 p-6 text-center">
            <Upload className="mx-auto h-7 w-7 text-[var(--bp-accent)]" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-[#F2F6FA]">
              Select a workout plan file from your PC or phone
            </p>
            <p className="mt-1 text-xs text-[var(--bp-muted)]">
              Supports weekly schedules (Monday–Sunday) or dated entries (YYYY-MM-DD).
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,.txt,.md,application/json,text/csv,text/plain"
              onChange={handleFileChange}
              aria-label="Choose workout plan file"
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bm-btn-primary mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-semibold"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Choose file
            </button>
          </div>

          {/* Template & Export helpers */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => triggerDownload(buildSamplePlanJson(), 'buildplan-sample-plan.json')}
              className="inline-flex items-center gap-1.5 font-medium text-[var(--bp-accent)] hover:underline"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download sample template (.json)
            </button>
            {currentEntries.length > 0 && (
              <button
                type="button"
                onClick={() => triggerDownload(exportEntriesAsJson(currentEntries, 'BUILDPLAN Export'), 'buildplan-export.json')}
                className="inline-flex items-center gap-1.5 font-medium text-[#22C55E] hover:underline"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export my current calendar (.json)
              </button>
            )}
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-400/35 bg-red-950/30 p-3 text-xs text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {hasParsedContent && parsed && (
            <div className="space-y-3 rounded-xl border border-[#2ECC71]/40 bg-[#1B8A4E]/10 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#2ECC71]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Ready to import{' '}
                  {parsed.days.length > 0
                    ? `${parsed.days.length} weekly day${parsed.days.length === 1 ? '' : 's'}`
                    : `${parsed.datedEntries.length} scheduled workout${parsed.datedEntries.length === 1 ? '' : 's'}`}
                </span>
              </div>

              {parsed.days.length > 0 && (
                <div>
                  <label htmlFor="plan-name-input" className="block text-xs font-medium text-[var(--bp-muted)]">
                    Plan name
                  </label>
                  <input
                    id="plan-name-input"
                    type="text"
                    maxLength={100}
                    value={planNameOverride}
                    onChange={(e) => setPlanNameOverride(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-bg)] px-3 py-2 text-sm text-[#F2F6FA] focus:border-[var(--bp-accent)] focus:outline-none"
                  />
                </div>
              )}

              <ul className="max-h-44 space-y-2 overflow-y-auto pr-1 text-xs">
                {parsed.days.map((day) => (
                  <li key={day.weekdayIndex} className="rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/70 px-3 py-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-[var(--bp-accent)]">{day.dayName}</span>
                      <span className="font-medium text-[#F2F6FA]">{day.title}</span>
                    </div>
                    {day.exercises.length > 0 && (
                      <p className="mt-1 text-[var(--bp-muted)]">
                        {day.exercises.map((ex) => `${ex.name}${ex.setsReps ? ` ${ex.setsReps}` : ''}`).join(' · ')}
                      </p>
                    )}
                  </li>
                ))}
                {parsed.datedEntries.slice(0, 10).map((entry, idx) => (
                  <li key={`${entry.date}-${idx}`} className="rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-bg)]/70 px-3 py-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold tabular-nums text-[var(--bp-accent)]">{entry.date}</span>
                      <span className="font-medium text-[#F2F6FA]">{entry.title}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--bp-border-soft)] px-6 py-4">
          {hasParsedContent ? (
            <>
              <button
                type="button"
                onClick={() => handleImport('replace')}
                className="bm-btn-primary inline-flex min-h-[42px] flex-1 items-center justify-center rounded-lg px-4 text-sm font-semibold"
              >
                {parsed?.datedEntries.length ? 'Add to calendar' : `Apply to ${activeWeekLabel}`}
              </button>
              {parsed && parsed.days.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleImport('save-only')}
                  className="bm-btn-secondary inline-flex min-h-[42px] items-center justify-center rounded-lg px-3.5 text-xs font-semibold"
                >
                  Save only
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="bm-btn-secondary ml-auto inline-flex min-h-[42px] items-center justify-center rounded-lg px-5 text-sm font-medium"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
