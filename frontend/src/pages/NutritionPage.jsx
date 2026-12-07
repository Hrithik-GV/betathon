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
import { useState } from 'react';
import { FoodLogSection } from '../components/nutrition/FoodLogSection';
import { NutritionScanPanel } from '../components/nutrition/NutritionScanPanel';
import { NutritionSummaryGrid } from '../components/nutrition/NutritionSummaryGrid';
import { useNutrition } from '../hooks/useNutrition';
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
  const todayKey = getTodayDateKey();
  const isToday = selectedDate === todayKey;

  return (
    <div className="space-y-6">
      {/* Page Masthead & Primary Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#202420]/15 pb-4">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            02 / Nutrition Tracking Module
          </div>
          <h1 className="mt-1 font-serif text-3xl font-normal text-[#202420]">
            Daily Nutrition Dashboard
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
      />

      {/* Categorized Daily Food Log */}
      <FoodLogSection
        entriesByMeal={entriesByMeal}
        updatingEntryId={updatingEntryId}
        deletingEntryId={deletingEntryId}
        onUpdateEntry={updateEntry}
        onRemoveEntry={removeEntry}
      />
    </div>
  );
}
