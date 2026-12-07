import { useRef } from 'react';

export function SegmentedField({
  id,
  label,
  options,
  value,
  caption,
  error,
  disabled,
  baseline,
  onChange,
}) {
  const buttonRefs = useRef([]);
  const labelId = `${id}-label`;
  const descId = `${id}-desc`;
  const errorId = `${id}-err`;

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  const handleKeyDown = (e, currentIndex) => {
    if (disabled) return;
    let nextIndex = null;

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % options.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + options.length) % options.length;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      onChange(options[nextIndex].value);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className="border-b border-[#202420]/10 py-3.5 last:border-b-0">
      <div className="flex items-baseline justify-between gap-2">
        <span id={labelId} className="flex items-baseline gap-2 text-xs font-medium text-[#202420]">

          <span>{label}</span>
        </span>

      </div>

      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={error ? `${descId} ${errorId}` : descId}
        className="mt-2.5 grid border border-[#202420]/20"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((option, idx) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              ref={(el) => {
                buttonRefs.current[idx] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`truncate px-1 py-1.5 text-[10.5px] font-medium transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#48634D] disabled:cursor-not-allowed disabled:opacity-50 ${
                idx > 0 ? 'border-l border-[#202420]/20' : ''
              } ${
                selected
                  ? 'bg-[#202420] text-[#F5F3ED]'
                  : 'bg-[#F5F3ED] text-[#202420] hover:bg-[#E7E5DF]'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {baseline !== undefined && (
        <p className="mt-1 text-[11px] text-[#595E59]">Current: <span className="font-medium text-[#202420]">{baseline}</span></p>
      )}
      <details className="bv-field-help">
        <summary>About {label}</summary>
      <p id={descId} className="mt-1.5 text-[11px] leading-snug text-[#595E59]">
        {selectedOption.note || caption}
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
