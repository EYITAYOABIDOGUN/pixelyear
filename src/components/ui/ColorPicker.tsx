import { cn } from '../../utils/cn';
import { PALETTES } from '../../utils/palette';

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  label?: string;
  compact?: boolean;
}

/** Swatches from the preset palettes plus a native colour input. */
export function ColorPicker({ value, onChange, label = 'Colour', compact = false }: ColorPickerProps) {
  return (
    <div>
      <div className={cn('flex flex-wrap items-center gap-1.5', compact && 'gap-1')}>
        {PALETTES.flatMap((palette) => palette.colors).map((color, index) => {
          const active = color.toLowerCase() === value.toLowerCase();
          return (
            <button
              key={`${color}-${index}`}
              type="button"
              aria-label={`${label}: ${color}`}
              aria-pressed={active}
              onClick={() => onChange(color)}
              className={cn(
                'rounded-full transition active:scale-90',
                compact ? 'h-6 w-6' : 'h-8 w-8',
                active && 'ring-2 ring-ink ring-offset-2 ring-offset-surface',
              )}
              style={{ backgroundColor: color }}
            />
          );
        })}
        <label
          className={cn(
            'relative inline-flex cursor-pointer items-center justify-center overflow-hidden rounded-full border border-line bg-raised text-[9px] font-extrabold text-muted',
            compact ? 'h-6 w-6' : 'h-8 w-8',
          )}
          title="Custom colour"
        >
          <input
            type="color"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label="Custom colour"
          />
          <span aria-hidden="true">+</span>
        </label>
      </div>
    </div>
  );
}
