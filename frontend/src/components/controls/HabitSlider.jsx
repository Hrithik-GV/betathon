export function HabitSlider({
  control,
  value,
  draftValue,
  error,
  disabled,
  baseline,
  onSliderChange,
  onNumericInput,
  onNumericBlur,
}) {
  const {
    key,
    label,
    unit,
    min,
    max,
    sliderMin,
    sliderMax,
    step,
    optimalRange,
    caption,
  } = control;

  const trackMin = sliderMin ?? min;
  const trackMax = sliderMax ?? max;
  const sliderId = `habit-${key}`;
  const numberId = `habit-${key}-num`;
  const descId = `habit-${key}-desc`;
  const errorId = `habit-${key}-err`;

  const displayValue =
    draftValue !== undefined
      ? draftValue
      : step < 1
        ? Number(value).toFixed(1)
        : String(value);

  const numericForState = draftValue !== undefined ? Number(draftValue) : value;
  const isOptimal =
    !error &&
    Number.isFinite(numericForState) &&
    numericForState >= optimalRange[0] &&
    numericForState <= optimalRange[1];

  const clampedSliderVal = Math.max(trackMin, Math.min(trackMax, value));
  const optStartPct = Math.max(
    0,
    ((optimalRange[0] - trackMin) / (trackMax - trackMin)) * 100
  );
  const optWidthPct = Math.min(
    100 - optStartPct,
    ((optimalRange[1] - optimalRange[0]) / (trackMax - trackMin)) * 100
  );

  return (
    <div className="border-b border-[#202420]/10 py-3.5 last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={sliderId}
          className="flex items-baseline gap-2 text-xs font-medium text-[#202420]"
        >

          <span>{label}</span>
        </label>

        <div className="flex items-baseline gap-1">
          <label htmlFor={numberId} className="sr-only">
            {label} numeric value in {unit}
          </label>
          <input
            id={numberId}
            type="number"
            min={min}
            max={max}
            step={step}
            value={displayValue}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${descId} ${errorId}` : descId}
            onChange={(e) => onNumericInput(key, e.target.value)}
            onBlur={() => onNumericBlur(key)}
            className={`bv-number-input w-14 border-b bg-transparent px-1 py-0.5 text-right tabular-nums text-sm font-semibold transition-colors focus:outline-none disabled:opacity-50 ${
              error
                ? 'border-[#B84F38] text-[#B84F38]'
                : isOptimal
                  ? 'border-[#202420]/20 text-[#48634D] focus:border-[#48634D]'
                  : 'border-[#202420]/20 text-[#B84F38] focus:border-[#202420]'
            }`}
          />
          <span className="text-[11px] text-[#595E59]">{unit}</span>
        </div>
      </div>

      <div className="relative mt-2">
        <div
          className="pointer-events-none absolute top-1/2 h-[3px] -translate-y-1/2 bg-[#48634D]/25"
          style={{ left: `${optStartPct}%`, width: `${optWidthPct}%` }}
          aria-hidden="true"
        />
        <input
          id={sliderId}
          type="range"
          min={trackMin}
          max={trackMax}
          step={step}
          value={clampedSliderVal}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${descId} ${errorId}` : descId}
          onChange={(e) => onSliderChange(key, Number(e.target.value))}
          className="bv-slider relative z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#202420] disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>

      {baseline !== undefined && (
        <p className="mt-1 text-[11px] text-[#595E59]">Current: <span className="font-medium text-[#202420]">{baseline}</span></p>
      )}
      <details className="bv-field-help">
        <summary>About {label}</summary>
      <p id={descId} className="mt-1 text-[11px] leading-snug text-[#595E59]">
        {caption}
      </p>
      </details>

      {error && (
        <p id={errorId} role="alert" className="mt-1 text-[11px] font-medium text-[#B84F38]">
          {error}
        </p>
      )}
    </div>
  );
}
