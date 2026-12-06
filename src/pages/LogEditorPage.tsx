import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';
import { db } from '../db/db';
import { createLog, updateLog } from '../db/logs.repo';
import { updateSettings } from '../db/settings.repo';
import { LOG_ICON_NAMES, type IconName } from '../types/icons';
import type { Level, LogType } from '../types/models';
import { LOG_TYPE_LABELS } from '../types/models';
import { cn } from '../utils/cn';
import { rememberLastLog } from '../utils/lastLog';
import { levelsForLabels, PALETTES, paletteById } from '../utils/palette';

const LEVEL_TYPES = ['rating', 'mood', 'yes_no'] as const;
type LevelType = (typeof LEVEL_TYPES)[number];

const DEFAULT_LABELS: Record<LevelType, string[]> = {
  rating: ['1', '2', '3', '4', '5'],
  mood: ['Awful', 'Low', 'Okay', 'Good', 'Great'],
  yes_no: ['Yes', 'No'],
};

const DEFAULT_ICONS: Record<LogType, IconName> = {
  rating: 'star',
  mood: 'smile',
  number: 'target',
  yes_no: 'check',
  text: 'pencil',
  multi_choice: 'tag',
};

const TYPE_OPTIONS: Array<{ value: LogType; label: string; hint: string }> = [
  { value: 'rating', label: 'Scale', hint: '1–5 levels' },
  { value: 'mood', label: 'Mood', hint: 'Feelings' },
  { value: 'number', label: 'Number', hint: 'Hours, steps, money' },
  { value: 'yes_no', label: 'Yes / no', hint: 'Two states' },
  { value: 'text', label: 'Text', hint: 'Notes and dreams' },
  { value: 'multi_choice', label: 'Choices', hint: 'Pick several' },
];

function isLevelType(type: LogType): type is LevelType {
  return (LEVEL_TYPES as readonly string[]).includes(type);
}

function defaultLabelsFor(type: LogType): string[] {
  return isLevelType(type) ? [...DEFAULT_LABELS[type]] : [];
}

function paletteForType(type: LogType): string {
  return type === 'mood' ? 'mood' : 'iris';
}

function yesNoLevels(labels: string[], colors?: string[]): Level[] {
  return [
    { label: labels[0]?.trim() || 'Yes', value: 1, color: colors?.[0] ?? '#58B98A' },
    { label: labels[1]?.trim() || 'No', value: 0, color: colors?.[1] ?? '#B9BDCC' },
  ];
}

function previewLevels(type: LogType, labels: string[], choices: string, colors: string[]): Level[] {
  if (type === 'yes_no') return yesNoLevels(labels, colors);
  if (type === 'rating' || type === 'mood') {
    return levelsForLabels(
      labels.map((label, index) => label.trim() || String(index + 1)),
      type,
      paletteForType(type),
    ).map((level, index) => ({ ...level, color: colors[index] ?? level.color }));
  }
  if (type === 'multi_choice') {
    return choices
      .split(',')
      .map((choice) => choice.trim())
      .filter(Boolean)
      .slice(0, 8)
      .map((label, index) => ({ label, value: label, color: colors[index] ?? paletteById('iris').colors[Math.min(index, 4)] ?? '#8B84FF' }));
  }
  return [];
}

const inputClass =
  'h-12 w-full rounded-2xl bg-raised px-3.5 text-base font-semibold text-ink outline-none ring-accent placeholder:text-muted/70 focus:ring-2';

export function LogEditorPage() {
  const { logId } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(logId);

  const data = useLiveQuery(async () => {
    if (!logId) return { log: undefined };
    return { log: await db.logs.get(logId) };
  }, [logId]);

  const [initialised, setInitialised] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<LogType>('rating');
  const [icon, setIcon] = useState<IconName>('star');
  const [labels, setLabels] = useState<string[]>(DEFAULT_LABELS.rating);
  const [colors, setColors] = useState<string[]>(paletteById('iris').colors);
  const [choices, setChoices] = useState('');
  const [unit, setUnit] = useState('');
  const [goal, setGoal] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const editingLog = data?.log;

  useEffect(() => {
    if (initialised || !data) return;
    const log = data.log;
    if (log) {
      setName(log.name);
      setType(log.type);
      setIcon(log.icon);
      setUnit(log.unit ?? '');
      setGoal(log.goal ? String(log.goal) : '');
      setLabels(log.levels.map((level) => level.label));
      setColors(log.levels.length > 0 ? log.levels.map((level) => level.color) : paletteById(log.paletteId ?? paletteForType(log.type)).colors);
      setChoices(log.levels.map((level) => level.label).join(', '));
    }
    setInitialised(true);
  }, [data, initialised]);

  function chooseType(next: LogType) {
    setType(next);
    setIcon(DEFAULT_ICONS[next]);
    setLabels(defaultLabelsFor(next));
    setColors(paletteById(paletteForType(next)).colors);
    setChoices('');
    setError(null);
  }

  function choosePalette(paletteId: string) {
    setColors(paletteById(paletteId).colors);
  }

  function updateLabel(index: number, value: string) {
    setLabels((current) => current.map((label, position) => (position === index ? value : label)));
  }

  function updateColor(index: number, color: string) {
    setColors((current) => current.map((item, position) => (position === index ? color : item)));
  }

  async function save() {
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Give your log a name.');
      return;
    }
    if (isEdit && !editingLog) return;

    let goalValue: number | undefined;
    if (type === 'number' && goal.trim()) {
      const parsed = Number(goal);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        setError('Target must be a positive number.');
        return;
      }
      goalValue = parsed;
    }

    setSaving(true);
    setError(null);

    try {
      if (isEdit && editingLog) {
        const nextLevels = editingLog.levels.map((level, index) => {
          if (!isLevelType(editingLog.type)) return level;
          const nextLabel = labels[index]?.trim();
          const nextColor = colors[index];
          return {
            ...level,
            ...(nextLabel ? { label: nextLabel } : {}),
            ...(nextColor ? { color: nextColor } : {}),
          };
        });
        await updateLog(editingLog.id, {
          name: cleanName,
          icon,
          levels: nextLevels,
          unit: editingLog.type === 'number' ? unit.trim() || undefined : undefined,
          goal: editingLog.type === 'number' ? goalValue : undefined,
        });
        navigate('/logs');
        return;
      }

      let levels: Level[] = [];
      if (type === 'rating' || type === 'mood') {
        levels = previewLevels(type, labels, '', colors);
      } else if (type === 'yes_no') {
        levels = yesNoLevels(labels, colors);
      } else if (type === 'multi_choice') {
        const parsed = Array.from(
          new Set(
            choices
              .split(',')
              .map((choice) => choice.trim())
              .filter(Boolean),
          ),
        );
        if (parsed.length === 0) {
          setError('Add at least one choice, separated by commas.');
          setSaving(false);
          return;
        }
        levels = parsed.map((label, index) => ({
          label,
          value: label,
          color: colors[index] ?? paletteById('iris').colors[Math.min(index, 4)] ?? '#8B84FF',
        }));
      }

      const created = await createLog({
        name: cleanName,
        type,
        icon,
        levels,
        unit: type === 'number' ? unit.trim() || undefined : undefined,
        goal: type === 'number' ? goalValue : undefined,
        paletteId: paletteForType(type),
      });
      rememberLastLog(created.id);
      await updateSettings({ defaultLogId: created.id });
      navigate('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this log. Please try again.');
      setSaving(false);
    }
  }

  if (logId && !data) {
    return (
      <div>
        <PageHeader title="Edit log" backTo="/logs" />
        <div className="h-40 animate-pulse rounded-3xl bg-surface ring-1 ring-line/60" />
      </div>
    );
  }

  if (isEdit && data && !data.log) {
    return (
      <div>
        <PageHeader title="Edit log" backTo="/logs" />
        <EmptyState icon="search" title="This log is gone" description="It may have been deleted on another tab. Head back to your log list to pick another.">
          <Button fullWidth onClick={() => navigate('/logs')}>
            Back to logs
          </Button>
        </EmptyState>
      </div>
    );
  }

  const levels = previewLevels(type, labels, choices, colors);
  const showLabels = isLevelType(type);
  const multiEdit = isEdit && type === 'multi_choice';

  return (
    <div>
      <PageHeader
        title={isEdit ? 'Edit log' : 'New log'}
        subtitle={isEdit ? 'Rename it, restyle it, keep the history.' : 'One question you can answer in a tap.'}
        backTo="/logs"
      />

      <div className="space-y-4">
        <Card title="Name & icon">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wide text-muted">Name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={40}
              placeholder="e.g. Morning walk"
              className={inputClass}
            />
          </label>

          <div className="mt-4">
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-muted">Icon</p>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
              {LOG_ICON_NAMES.map((option) => {
                const active = option === icon;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-label={option}
                    aria-pressed={active}
                    onClick={() => setIcon(option)}
                    className={cn(
                      'flex h-11 items-center justify-center rounded-xl transition',
                      active ? 'bg-accent/10 text-accent' : 'text-muted hover:bg-raised hover:text-ink',
                    )}
                    style={active ? { outline: '2px solid rgb(var(--accent))', outlineOffset: '-2px' } : undefined}
                  >
                    <Icon name={option} size={19} />
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        <Card title="Type" description={isEdit ? 'The type stays fixed so old entries keep their meaning.' : 'Pick the shape of the answer.'}>
          {isEdit ? (
            <span className="inline-flex min-h-10 items-center rounded-xl bg-raised px-3 text-sm font-bold">{LOG_TYPE_LABELS[type]}</span>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TYPE_OPTIONS.map((option) => {
                const active = option.value === type;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => chooseType(option.value)}
                    className={cn(
                      'rounded-2xl border px-3 py-2.5 text-left transition',
                      active ? 'border-accent/40 bg-accent/10' : 'border-line bg-surface hover:border-line/80 hover:bg-raised/60',
                    )}
                  >
                    <span className="block text-sm font-extrabold">{option.label}</span>
                    <span className="mt-0.5 block text-[11px] text-muted">{option.hint}</span>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {showLabels && (
          <Card title="Level labels & colours" description="Short words read best in the grid legend. Tap a swatch to pick an exact colour.">
            <div className="mb-4">
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-muted">Preset palettes</p>
              <div className="flex flex-wrap gap-2">
                {PALETTES.map((palette) => {
                  const active = palette.colors.every((color, index) => colors[index]?.toLowerCase() === color.toLowerCase());
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      aria-label={`${palette.name} palette`}
                      aria-pressed={active}
                      onClick={() => choosePalette(palette.id)}
                      className={cn(
                        'rounded-2xl border px-2 py-1.5 transition',
                        active ? 'border-accent/50 bg-accent/10' : 'border-line hover:border-line/80',
                      )}
                    >
                      <span className="flex gap-0.5">
                        {palette.colors.map((color) => (
                          <span key={color} className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
                        ))}
                      </span>
                      <span className="mt-1 block text-[9px] font-bold text-muted">{palette.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              {labels.map((label, index) => (
                <div key={index} className="flex items-center gap-2.5">
                  <label
                    className="relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-xl ring-1 ring-line/60"
                    style={{ backgroundColor: colors[index] ?? levels[index]?.color ?? '#C7C2FF' }}
                    title="Choose colour"
                  >
                    <input
                      type="color"
                      value={colors[index] ?? '#C7C2FF'}
                      onChange={(event) => updateColor(index, event.target.value)}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      aria-label={`Level ${index + 1} colour`}
                    />
                  </label>
                  <input
                    value={label}
                    onChange={(event) => updateLabel(index, event.target.value)}
                    maxLength={24}
                    aria-label={`Level ${index + 1} label`}
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
            {isEdit && (
              <p className="mt-3 text-[11px] leading-relaxed text-muted">
                Renaming or recolouring a level keeps every day already logged — the stored value stays the same.
              </p>
            )}
          </Card>
        )}

        {type === 'multi_choice' && (
          <Card title="Choices" description={multiEdit ? 'Existing choices stay fixed so old entries keep their meaning.' : 'Separate choices with commas.'}>
            {multiEdit ? (
              <div className="flex flex-wrap gap-2">
                {editingLog?.levels.map((level) => (
                  <span
                    key={String(level.value)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold"
                    style={{ backgroundColor: level.color, color: '#171821' }}
                  >
                    {level.label}
                  </span>
                ))}
              </div>
            ) : (
              <textarea
                value={choices}
                onChange={(event) => setChoices(event.target.value)}
                rows={2}
                maxLength={200}
                placeholder="Home, Work, Out, Travel"
                className="w-full resize-none rounded-2xl bg-raised px-3.5 py-3 text-base font-semibold text-ink outline-none ring-accent placeholder:text-muted/70 focus:ring-2"
              />
            )}
            {levels.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {levels.map((level) => (
                  <span
                    key={level.value}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold"
                    style={{ backgroundColor: level.color, color: '#171821' }}
                  >
                    {level.label}
                  </span>
                ))}
              </div>
            )}
          </Card>
        )}

        {type === 'number' && (
          <Card title="Units & target" description="Optional, but it makes the grid and stats more useful.">
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wide text-muted">Unit</span>
                <input value={unit} onChange={(event) => setUnit(event.target.value)} maxLength={12} placeholder="h, steps, $" className={inputClass} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wide text-muted">Daily target</span>
                <input
                  value={goal}
                  onChange={(event) => setGoal(event.target.value)}
                  inputMode="decimal"
                  placeholder="8"
                  className={inputClass}
                />
              </label>
            </div>
          </Card>
        )}

        {error && (
          <p role="alert" className="rounded-2xl bg-bad/10 px-4 py-3 text-sm font-semibold text-bad">
            {error}
          </p>
        )}

        <Button fullWidth size="lg" onClick={() => void save()} disabled={saving || (isEdit && !editingLog)}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create log'}
        </Button>

        {!isEdit && (
          <p className="px-2 text-center text-[11px] leading-relaxed text-muted">
            You can rename, recolour and archive this log at any time. Nothing is locked.
          </p>
        )}
      </div>
    </div>
  );
}
