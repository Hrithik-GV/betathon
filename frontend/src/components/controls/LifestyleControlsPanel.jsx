import { useSimulation } from '../../hooks/useSimulation';
import {
  EXPOSURE_OPTIONS,
  HABIT_CONTROLS,
  HABIT_PRESETS,
} from '../../utilities/habitPresets';
import { HabitSlider } from './HabitSlider';

export function LifestyleControlsPanel() {
  const { habits, activePresetId, updateHabit, applyPreset } = useSimulation();

  const currentExposure =
    EXPOSURE_OPTIONS.find((opt) => opt.value === habits.exposureLevel) ||
    EXPOSURE_OPTIONS[0];

  return (
    <aside
      aria-label="Lifestyle Parameters"
      className="flex flex-col border border-[#202420]/15 bg-[#F5F3ED]"
    >
      {/* Panel Header */}
      <div className="border-b border-[#202420]/15 px-4 py-3">
        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
          01 / Habit Parameters
        </div>
        <h2 className="mt-1 font-serif text-xl font-normal text-[#202420]">
          Daily Lifestyle Inputs
        </h2>
      </div>

      {/* Presets Grid */}
      <div className="border-b border-[#202420]/15 bg-[#E7E5DF]/50 px-4 py-3">
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
          Reference Profiles
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {HABIT_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`border px-2.5 py-2 text-left transition-colors ${
                  isActive
                    ? 'border-[#202420] bg-[#202420] text-[#F5F3ED]'
                    : 'border-[#202420]/15 bg-[#F5F3ED] text-[#202420] hover:border-[#202420]/45'
                }`}
              >
                <div
                  className={`font-mono text-[9px] uppercase tracking-wider ${
                    isActive ? 'text-[#E7E5DF]/75' : 'text-[#7E827D]'
                  }`}
                >
                  {preset.code}
                </div>
                <div className="mt-0.5 text-[11px] font-medium leading-tight">
                  {preset.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sliders */}
      <div className="px-4 py-1">
        {HABIT_CONTROLS.map((control) => (
          <HabitSlider
            key={control.key}
            control={control}
            value={habits[control.key]}
            onChange={updateHabit}
          />
        ))}

        {/* Exposure Segmented Control */}
        <div className="py-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="flex items-baseline gap-2 text-xs font-medium text-[#202420]">
              <span className="font-mono text-[10px] text-[#7E827D]">06</span>
              <span>Alcohol / Smoke Exposure</span>
            </span>
            <span
              className={`text-xs font-semibold ${
                habits.exposureLevel === 0 ? 'text-[#48634D]' : 'text-[#B84F38]'
              }`}
            >
              {currentExposure.label}
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-3 border border-[#202420]/20">
            {EXPOSURE_OPTIONS.map((option, idx) => {
              const selected = habits.exposureLevel === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateHabit('exposureLevel', option.value)}
                  className={`py-1.5 text-[11px] font-medium transition-colors ${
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

          <p className="mt-1.5 text-[11px] leading-snug text-[#595E59]">
            {currentExposure.note}
          </p>
        </div>
      </div>
    </aside>
  );
}
