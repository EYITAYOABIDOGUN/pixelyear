import type { Log } from '../../types/models';

export function LogLegend({ log }: { log: Log }) {
  if (log.levels.length === 0) {
    const target = log.goal ? ` toward ${log.goal}${log.unit ? ` ${log.unit}` : ''}` : '';
    return (
      <p className="text-[11px] leading-relaxed text-muted">
        {log.type === 'text' ? 'A filled square means something was written that day.' : `Colour deepens as the value grows${target}.`}
      </p>
    );
  }

  return (
    <div className="no-scrollbar flex items-center gap-3 overflow-x-auto">
      {log.levels.map((level) => (
        <span
          key={String(level.value)}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold text-muted"
        >
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: level.color }} aria-hidden="true" />
          {level.label}
        </span>
      ))}
    </div>
  );
}
