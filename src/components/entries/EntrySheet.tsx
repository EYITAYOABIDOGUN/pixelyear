import { useRef, useState } from 'react';
import type { Entry, EntryValue, Level, Log, Photo } from '../../types/models';
import { deleteEntry, restoreEntry, upsertEntry } from '../../db/entries.repo';
import { useUndo } from '../../hooks/useUndo';
import { cn } from '../../utils/cn';
import { formatLongDate, todayKey } from '../../utils/dates';
import { compressPhoto, MAX_PHOTOS_PER_ENTRY } from '../../utils/images';
import { readableInk } from '../../utils/palette';
import { Button } from '../ui/Button';
import { Field, inputClass, textareaClass } from '../ui/Field';
import { Icon } from '../ui/Icon';
import { Sheet } from '../ui/Sheet';
import { PhotoThumb, PhotoViewer } from './PhotoField';

interface EntrySheetProps {
  log: Log;
  dateKey: string;
  entry?: Entry;
  onClose: () => void;
  /** Quick-add saves as soon as a level is tapped. */
  quick?: boolean;
}

function initialValue(log: Log, entry?: Entry): EntryValue | null {
  if (entry) return entry.value;
  if (log.type === 'multi_choice') return [];
  if (log.type === 'rating' || log.type === 'mood' || log.type === 'yes_no') return null;
  return '';
}

function hasValue(value: EntryValue | null): boolean {
  if (value === null) return false;
  if (Array.isArray(value)) return value.length > 0;
  return String(value).trim() !== '';
}

export function EntrySheet({ log, dateKey, entry, onClose, quick = false }: EntrySheetProps) {
  const undo = useUndo();
  const [value, setValue] = useState<EntryValue | null>(() => initialValue(log, entry));
  const [note, setNote] = useState(entry?.note ?? '');
  const [tags, setTags] = useState<string[]>(entry?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');
  const [photos, setPhotos] = useState<Photo[]>(entry?.photos ?? []);
  const [viewing, setViewing] = useState<Photo | null>(null);
  const [saving, setSaving] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const isLevelBased = log.type === 'rating' || log.type === 'mood' || log.type === 'yes_no';
  const selectedValues = Array.isArray(value) ? value : [];
  const isFuture = dateKey > todayKey();

  async function commit(next: EntryValue) {
    setSaving(true);
    setError(null);
    try {
      await upsertEntry({
        logId: log.id,
        date: dateKey,
        value: next,
        note,
        tags,
        photos,
      });
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this entry. Please try again.');
      setSaving(false);
    }
  }

  function pickLevel(level: Level) {
    if (quick) {
      void commit(level.value);
      return;
    }
    setValue(level.value);
  }

  function save() {
    if (!hasValue(value)) {
      setError('Choose a value first, or clear the day.');
      return;
    }
    if (log.type === 'number') {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) {
        setError('Enter a valid number.');
        return;
      }
      void commit(numeric);
      return;
    }
    if (log.type === 'text') {
      const text = typeof value === 'string' ? value.trim() : '';
      if (!text) {
        setError('Write something first, or clear the day.');
        return;
      }
      void commit(text);
      return;
    }
    void commit(value as EntryValue);
  }

  function toggleChoice(choice: string) {
    setValue(selectedValues.includes(choice) ? selectedValues.filter((item) => item !== choice) : [...selectedValues, choice]);
  }

  function addTag(raw: string) {
    const clean = raw.trim().replace(/^#/, '').slice(0, 24);
    if (!clean) return;
    setTags((current) => {
      if (current.length >= 12) return current;
      if (current.some((tag) => tag.toLowerCase() === clean.toLowerCase())) return current;
      return [...current, clean];
    });
    setTagDraft('');
  }

  async function addPhotos(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setCompressing(true);
    const remaining = MAX_PHOTOS_PER_ENTRY - photos.length;
    const selected = Array.from(files).slice(0, Math.max(0, remaining));
    try {
      const compressed: Photo[] = [];
      for (const file of selected) compressed.push(await compressPhoto(file));
      setPhotos((current) => [...current, ...compressed].slice(0, MAX_PHOTOS_PER_ENTRY));
      if (selected.length < files.length) {
        setError(`You can keep ${MAX_PHOTOS_PER_ENTRY} photos per day. Extra photos were skipped.`);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That photo could not be added.');
    } finally {
      setCompressing(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  async function clearDay() {
    if (!entry) return;
    const removed = await deleteEntry(entry.id);
    onClose();
    if (removed) {
      undo.show(`Cleared ${log.name} · ${formatLongDate(dateKey)}`, () => restoreEntry(removed));
    }
  }

  const selectedLevel = isLevelBased
    ? log.levels.find((level) => String(level.value) === String(value))
    : undefined;

  return (
    <Sheet
      title={log.name}
      subtitle={`${formatLongDate(dateKey)}${dateKey === todayKey() ? ' · Today' : ''}`}
      onClose={onClose}
    >
      {isFuture && (
        <p className="mb-3 rounded-2xl bg-warn/10 px-3 py-2 text-xs font-semibold text-warn">
          This day is in the future. Choose today or a past day to log it.
        </p>
      )}

      {isLevelBased && (
        <div>
          <div className="grid grid-cols-2 gap-2">
            {log.levels.map((level, index) => {
              const selected = String(value) === String(level.value);
              const isLastOdd = index === log.levels.length - 1 && log.levels.length % 2 === 1;
              return (
                <button
                  key={String(level.value)}
                  type="button"
                  disabled={saving || isFuture}
                  aria-pressed={selected}
                  onClick={() => pickLevel(level)}
                  className={cn(
                    'flex min-h-14 items-center justify-between gap-2 rounded-2xl px-3.5 text-left text-sm font-bold transition active:scale-[0.98] disabled:opacity-60',
                    isLastOdd && 'col-span-2',
                    selected && 'ring-2 ring-ink ring-offset-2 ring-offset-surface',
                  )}
                  style={{
                    backgroundColor: level.color,
                    color: readableInk(level.color),
                  }}
                >
                  <span className="truncate">{level.label}</span>
                  {selected && (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/30">
                      <Icon name="check" size={14} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-center text-[11px] text-muted">
            {quick ? 'Tap a level to save instantly.' : selectedLevel ? `Selected: ${selectedLevel.label}` : 'Pick the level that fits.'}
          </p>
        </div>
      )}

      {log.type === 'number' && (
        <Field label={`Value${log.unit ? ` (${log.unit})` : ''}`} htmlFor="entry-number">
          <div className="flex items-center gap-2">
            <input
              id="entry-number"
              data-autofocus
              type="number"
              inputMode="decimal"
              step="any"
              value={typeof value === 'string' || typeof value === 'number' ? value : ''}
              onChange={(event) => setValue(event.target.value)}
              disabled={isFuture}
              placeholder="0"
              className="h-14 w-full rounded-2xl bg-raised px-4 text-2xl font-extrabold tabular-nums text-ink outline-none ring-accent focus:ring-2"
            />
            {log.unit && <span className="shrink-0 text-sm font-bold text-muted">{log.unit}</span>}
          </div>
          {log.goal ? (
            <p className="mt-1.5 text-xs text-muted">
              Daily target: {log.goal}
              {log.unit ? ` ${log.unit}` : ''}
            </p>
          ) : null}
        </Field>
      )}

      {log.type === 'text' && (
        <Field label="Entry" htmlFor="entry-text">
          <textarea
            id="entry-text"
            data-autofocus
            value={typeof value === 'string' ? value : ''}
            onChange={(event) => setValue(event.target.value)}
            rows={5}
            maxLength={4000}
            disabled={isFuture}
            placeholder="A line, a memory, a small win…"
            className={textareaClass}
          />
        </Field>
      )}

      {log.type === 'multi_choice' && (
        <div>
          <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-muted">Choose any that apply</p>
          <div className="flex flex-wrap gap-2">
            {log.levels.map((level) => {
              const choice = String(level.value);
              const selected = selectedValues.includes(choice);
              return (
                <button
                  key={choice}
                  type="button"
                  aria-pressed={selected}
                  disabled={isFuture}
                  onClick={() => toggleChoice(choice)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl border px-3.5 text-sm font-bold transition disabled:opacity-60"
                  style={
                    selected
                      ? { backgroundColor: level.color, borderColor: level.color, color: readableInk(level.color) }
                      : { backgroundColor: 'transparent', borderColor: 'rgb(var(--line))', color: 'rgb(var(--ink))' }
                  }
                >
                  {selected && <Icon name="check" size={14} />}
                  {level.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-5 space-y-4 border-t border-line/60 pt-4">
        <Field label="Note" hint={`${note.length}/4000`}>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            maxLength={4000}
            placeholder="What was this day like?"
            className={textareaClass}
          />
        </Field>

        <div>
          <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-muted">Tags</p>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span key={tag} className="inline-flex min-h-8 items-center gap-1 rounded-xl bg-accent/10 px-2.5 text-xs font-bold text-accent">
                #{tag}
                <button
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => setTags((current) => current.filter((item) => item !== tag))}
                  className="flex h-6 w-5 items-center justify-center rounded-lg hover:bg-accent/15"
                >
                  <Icon name="close" size={11} />
                </button>
              </span>
            ))}
          </div>
          <input
            value={tagDraft}
            onChange={(event) => setTagDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ',') {
                event.preventDefault();
                addTag(tagDraft);
              }
              if (event.key === 'Backspace' && !tagDraft && tags.length > 0) {
                setTags((current) => current.slice(0, -1));
              }
            }}
            onBlur={() => addTag(tagDraft)}
            maxLength={24}
            placeholder="Add a tag and press Enter"
            className={inputClass}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-muted">Photos</p>
            <span className="text-[11px] text-muted">
              {photos.length}/{MAX_PHOTOS_PER_ENTRY}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {photos.map((photo) => (
              <PhotoThumb
                key={photo.id}
                photo={photo}
                onOpen={() => setViewing(photo)}
                onRemove={() => setPhotos((current) => current.filter((item) => item.id !== photo.id))}
              />
            ))}
            {photos.length < MAX_PHOTOS_PER_ENTRY && (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={compressing}
                className="flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line text-muted transition hover:border-accent/50 hover:text-accent disabled:opacity-50"
              >
                <Icon name="camera" size={19} />
                <span className="text-[10px] font-bold">{compressing ? 'Working…' : 'Add'}</span>
              </button>
            )}
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => void addPhotos(event.target.files)}
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">Photos are compressed before saving. They stay on this device.</p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-bad/10 px-3 py-2.5 text-sm font-semibold text-bad">
          {error}
        </p>
      )}

      {!quick && (
        <Button fullWidth size="lg" className="mt-5" disabled={saving || compressing || isFuture} onClick={save}>
          {saving ? 'Saving…' : entry ? 'Save changes' : 'Save this day'}
        </Button>
      )}

      {quick && isLevelBased && (
        <p className="mt-4 text-center text-[11px] leading-relaxed text-muted">
          Tap a level to save instantly. Any note, tag or photo you add here is saved with it.
        </p>
      )}

      {entry && (
        <button
          type="button"
          onClick={() => void clearDay()}
          className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold text-bad transition hover:bg-bad/10"
        >
          <Icon name="trash" size={16} />
          Clear this day
        </button>
      )}

      {viewing && <PhotoViewer photo={viewing} onClose={() => setViewing(null)} />}
    </Sheet>
  );
}
