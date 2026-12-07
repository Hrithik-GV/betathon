export function HabitSlider({ control, value, onChange }) {
  const { key, index, label, unit, min, max, step, optimalRange, caption } = control;

  const isOptimal = value >= optimalRange[0] && value <= optimalRange[1];
  const optStartPct = ((optimalRange[0] - min) / (max - min)) * 100;
  const optWidthPct = ((optimalRange[1] - optimalRange[0]) / (max - min)) * 100;

  const formattedValue =
    step < 1 ? Number(value).toFixed(1) : String(value);

  return (
    <div className="border-b border-[#202420]/10 py-3.5 last:border-b-0">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={`habit-${key}`}
          className="flex items-baseline gap-2 text-xs font-medium text-[#202420]"
        >
          <span className="font-mono text-[10px] text-[#7E827D]">{index}</span>
          <span>{label}</span>
        </label>

        <div className="flex items-baseline gap-1 text-right">
          <span
            className={`tabular-nums text-sm font-semibold ${
              isOptimal ? 'text-[#48634D]' : 'text-[#B84F38]'
            }`}
          >
            {formattedValue}
          </span>
          <span className="text-[11px] text-[#595E59]">{unit}</span>
        </div>
      </div>

      {/* Track with optimal band guide */}
      <div className="relative mt-2">
        <div
          className="pointer-events-none absolute top-1/2 h-[3px] -translate-y-1/2 bg-[#48634D]/25"
          style={{ left: `${optStartPct}%`, width: `${optWidthPct}%` }}
          aria-hidden="true"
        />
        <input
          id={`habit-${key}`}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(key, Number(e.target.value))}
          className="bv-slider relative z-10"
        />
      </div>

      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] leading-snug text-[#595E59]">
        <span>{caption}</span>
      </div>
    </div>
  );
}
