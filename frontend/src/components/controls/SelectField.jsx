import { ChevronDown } from 'lucide-react';

export function SelectField({
  id,
  label,
  options,
  value,
  error,
  disabled,
  baseline,
  onChange,
}) {
  const selectId = `${id}-select`;
  const descId = `${id}-desc`;
  const errorId = `${id}-err`;

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  return (
    <div className="py-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={selectId}
          className="flex items-baseline gap-2 text-xs font-medium text-[#202420]"
        >

          <span>{label}</span>
        </label>
        <span
          className={`text-xs font-semibold ${
            value === 'none' ? 'text-[#48634D]' : 'text-[#B84F38]'
          }`}
        >
          {selectedOption.shortLabel || selectedOption.label}
        </span>
      </div>

      <div className="relative mt-2">
        <select
          id={selectId}
          value={value}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${descId} ${errorId}` : descId}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none border border-[#202420]/20 bg-[#F5F3ED] py-2 pl-3 pr-8 text-xs font-medium text-[#202420] transition-colors hover:border-[#202420]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#202420] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#595E59]"
          aria-hidden="true"
        />
      </div>

      {baseline !== undefined && (
        <p className="mt-1 text-[11px] text-[#595E59]">Current: <span className="font-medium text-[#202420]">{baseline}</span></p>
      )}
      <details className="bv-field-help">
        <summary>About {label}</summary>
      <p id={descId} className="mt-1.5 text-[11px] leading-snug text-[#595E59]">
        {selectedOption.note}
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
