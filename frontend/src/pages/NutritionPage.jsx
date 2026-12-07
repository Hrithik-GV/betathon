import {
  AlertCircle,
  Barcode,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { FoodLogSection } from '../components/nutrition/FoodLogSection';
import { NutritionScanPanel } from '../components/nutrition/NutritionScanPanel';
import { NutritionSummaryGrid } from '../components/nutrition/NutritionSummaryGrid';
import { useNutrition } from '../hooks/useNutrition';
import { fetchEnergyProfile, saveEnergyProfile } from '../services/nutritionService';
import { getTodayDateKey, shiftDateKey } from '../utilities/nutritionModel';

export function NutritionPage() {
  const {
    selectedDate,
    setSelectedDate,
    entries,
    entriesByMeal,
    dailySummary,
    totals,
    macroDistribution,
    isLoadingDaily,
    dailyError,
    updatingEntryId,
    deletingEntryId,
    isUpdatingDayComplete,
    logActionError,
    activeScanMode,
    openScanPanel,
    refreshDayData,
    updateEntry,
    removeEntry,
    clearLog,
    toggleDayComplete,
  } = useNutrition();

  const [confirmClear, setConfirmClear] = useState(false);
  const [energyProfile, setEnergyProfile] = useState(null);
  const todayKey = getTodayDateKey();
  const isToday = selectedDate === todayKey;

  useEffect(() => {
    let active = true;
    fetchEnergyProfile()
      .then((profile) => {
        if (active && profile) setEnergyProfile(profile);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (profile) => {
    const saved = await saveEnergyProfile(profile);
    setEnergyProfile(saved);
    await refreshDayData();
  };

  return (
    <div className="space-y-6">
      {/* Page Masthead & Primary Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#202420]/15 pb-4">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            Daily food log
          </div>
          <h1 className="mt-1 font-serif text-3xl font-normal text-[#202420]">
            Nutrition
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openScanPanel('meal')}
            className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-medium transition-colors ${
              activeScanMode === 'meal'
                ? 'border-[#48634D] bg-[#48634D] text-[#F5F3ED]'
                : 'border-[#202420] bg-[#202420] text-[#F5F3ED] hover:border-[#48634D] hover:bg-[#48634D]'
            }`}
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scan Meal</span>
          </button>

          <button
            type="button"
            onClick={() => openScanPanel('packaged')}
            className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-medium transition-colors ${
              activeScanMode === 'packaged'
                ? 'border-[#202420] bg-[#E7E5DF] text-[#202420]'
                : 'border-[#202420] bg-[#F5F3ED] text-[#202420] hover:bg-[#E7E5DF]'
            }`}
          >
            <Barcode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scan Packaged Food</span>
          </button>

          <button
            type="button"
            onClick={() => openScanPanel('manual')}
            className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-medium transition-colors ${
              activeScanMode === 'manual'
                ? 'border-[#202420] bg-[#E7E5DF] text-[#202420]'
                : 'border-[#202420]/30 bg-[#F5F3ED] text-[#202420] hover:border-[#202420] hover:bg-[#E7E5DF]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Manual Entry</span>
          </button>
        </div>
      </div>

      {/* Date Navigation & Session Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#202420]/15 bg-[#E7E5DF]/45 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            Log Date
          </span>
          <div className="flex items-center border border-[#202420]/20 bg-[#F5F3ED]">
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                setSelectedDate(shiftDateKey(selectedDate, -1));
              }}
              className="border-r border-[#202420]/20 p-1.5 text-[#595E59] hover:bg-[#E7E5DF] hover:text-[#202420]"
              aria-label="Previous day"
              title="Previous day"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <input
              aria-label="Select food log date"
              type="date"
              max={todayKey}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) {
                  setConfirmClear(false);
                  setSelectedDate(e.target.value);
                }
              }}
              className="bg-transparent px-2.5 py-1 font-mono text-xs text-[#202420] focus:outline-none"
            />
            <button
              type="button"
              disabled={isToday}
              onClick={() => {
                setConfirmClear(false);
                setSelectedDate(shiftDateKey(selectedDate, 1));
              }}
              className="border-l border-[#202420]/20 p-1.5 text-[#595E59] hover:bg-[#E7E5DF] hover:text-[#202420] disabled:opacity-35"
              aria-label="Next day"
              title="Next day"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {!isToday && (
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                setSelectedDate(todayKey);
              }}
              className="border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1 text-[11px] font-medium text-[#202420] hover:bg-[#E7E5DF]"
            >
              Today
            </button>
          )}
          {isLoadingDaily && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[#595E59]">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              <span>Syncing…</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isUpdatingDayComplete || isLoadingDaily || Boolean(dailyError)}
            onClick={toggleDayComplete}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] font-medium transition-colors disabled:opacity-40 ${
              dailySummary.dayComplete
                ? 'border-[#48634D] bg-[#48634D] text-[#F5F3ED]'
                : 'border-[#202420]/20 bg-[#F5F3ED] text-[#202420] hover:border-[#202420] hover:bg-[#E7E5DF]'
            }`}
          >
            {isUpdatingDayComplete ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            )}
            <span>
              {dailySummary.dayComplete ? 'Day Marked Complete' : 'Mark Day Complete'}
            </span>
          </button>

          {entries.length > 0 &&
            (confirmClear ? (
              <div className="inline-flex items-center gap-1.5 text-[11px]">
                <span className="text-[#B84F38]">Clear {selectedDate} log?</span>
                <button
                  type="button"
                  disabled={isLoadingDaily}
                  onClick={async () => {
                    await clearLog();
                    setConfirmClear(false);
                  }}
                  className="border border-[#B84F38] bg-[#B84F38] px-2.5 py-1 font-semibold text-[#F5F3ED]"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1 text-[#202420]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isLoadingDaily}
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 border border-[#202420]/20 bg-[#F5F3ED] px-3 py-1.5 text-[11px] font-medium text-[#595E59] transition-colors hover:border-[#B84F38] hover:text-[#B84F38] disabled:opacity-40"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>Clear Day</span>
              </button>
            ))}
        </div>
      </div>

      {/* Backend Error / Action Error Banner (never hides failure with fake data) */}
      {(dailyError || logActionError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border border-[#B84F38]/50 bg-[#B84F38]/8 px-4 py-3 text-xs text-[#B84F38]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{dailyError?.message || logActionError}</span>
          </div>
          {dailyError && (
            <button
              type="button"
              onClick={() => refreshDayData(selectedDate)}
              className="inline-flex items-center gap-1 border border-[#B84F38] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#B84F38] hover:bg-[#B84F38] hover:text-[#F5F3ED]"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Honest Empty State Notice */}
      {!dailyError && !isLoadingDaily && entries.length === 0 && (
        <div className="border border-[#202420]/12 bg-[#E7E5DF]/45 px-4 py-2 text-[11px] text-[#595E59]">
          <strong className="font-semibold text-[#202420]">
            No nutrition records logged for {selectedDate}.
          </strong>{' '}
          Use <strong className="font-medium text-[#202420]">Scan Meal</strong>,{' '}
          <strong className="font-medium text-[#202420]">Scan Packaged Food</strong>, or{' '}
          <strong className="font-medium text-[#202420]">Manual Entry</strong> to record confirmed intake.
        </div>
      )}

      {/* Inline Scanner / Manual Entry Drawer */}
      <NutritionScanPanel />

      {/* Daily Nutrition Summary */}
      <NutritionSummaryGrid
        totals={totals}
        macroDistribution={macroDistribution}
        dailySummary={dailySummary}
        entryCount={entries.length}
        selectedDate={selectedDate}
        energyProfile={energyProfile}
        onSaveProfile={handleSaveProfile}
      />

      {/* Categorized Daily Food Log */}
      <FoodLogSection
        entriesByMeal={entriesByMeal}
        updatingEntryId={updatingEntryId}
        deletingEntryId={deletingEntryId}
        onUpdateEntry={updateEntry}
        onRemoveEntry={removeEntry}
      />

      {/* Educational Nutrient & Body-System Context */}
      <details className="bv-details">
        <summary>Nutrients and body systems</summary>
      <section
        aria-label="Educational Physiological Nutrient Reference"
        className="border border-[#202420]/15 bg-[#F5F3ED]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#202420]/15 px-5 py-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
              Physiological Educational Guide
            </div>
            <h2 className="mt-0.5 font-serif text-xl font-normal text-[#202420]">
              How Daily Nutrients Relate to Body Systems
            </h2>
          </div>
          <span className="text-[11px] text-[#595E59]">
            Educational context only · Whole-day intake
          </span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#202420]/12 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          <div className="p-4">
            <div className="font-mono text-[9px] uppercase tracking-wider text-[#48634D]">
              Digestion
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#202420]/85">
              Dietary fibre from whole grains, vegetables, and legumes supports digestive motility alongside regular water intake.
            </p>
          </div>
          <div className="p-4">
            <div className="font-mono text-[9px] uppercase tracking-wider text-[#48634D]">
              Muscular Recovery
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#202420]/85">
              Dietary protein supplies amino acids used in everyday tissue maintenance and recovery alongside movement and restful sleep.
            </p>
          </div>
          <div className="p-4">
            <div className="font-mono text-[9px] uppercase tracking-wider text-[#48634D]">
              Energy Availability
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#202420]/85">
              Total energy (kcal), carbohydrates, and fats fuel everyday metabolic demand; moderation helps balance daily activity.
            </p>
          </div>
          <div className="p-4">
            <div className="font-mono text-[9px] uppercase tracking-wider text-[#48634D]">
              Cardiovascular Functioning
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#202420]/85">
              Daily sodium, saturated fat, and added sugar intakes relate to fluid balance and routine cardiovascular visualization rules.
            </p>
          </div>
        </div>

        <div className="border-t border-[#202420]/12 bg-[#E7E5DF]/40 px-5 py-2.5 text-[11px] text-[#595E59]">
          A single meal does not determine organ health, nutritional deficiencies, or medical conditions. Completed multi-entry daily logs inform the backend simulation states shown on the 3D Human Twin.
        </div>
      </section>
      </details>
    </div>
  );
}
