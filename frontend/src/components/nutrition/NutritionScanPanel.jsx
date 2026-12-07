import { AlertCircle, Loader2, RefreshCw, X } from 'lucide-react';
import { useState } from 'react';
import { useNutrition } from '../../hooks/useNutrition';
import {
  MOCK_MEAL_SCAN_PRESETS,
  MOCK_PACKAGED_FOOD_PRESETS,
} from '../../services/mockNutritionService';
import { MEAL_CATEGORIES } from '../../utilities/nutritionModel';
import { ImageUploader } from '../common/ImageUploader';
import { MealAnalysisReview } from './MealAnalysisReview';

function NutritionScanPanelInner({ mode }) {
  const {
    isScanning,
    scanError,
    scanPreview,
    closeScanPanel,
    clearScanResult,
    runMealScan,
    runPackagedScan,
    confirmMealItems,
    confirmScanEntry,
  } = useNutrition();

  const isMeal = mode === 'meal';
  const presets = isMeal ? MOCK_MEAL_SCAN_PRESETS : MOCK_PACKAGED_FOOD_PRESETS;

  const [selectedPresetId, setSelectedPresetId] = useState(presets[0].id);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const [customMealCategory, setCustomMealCategory] = useState(null);
  const [servings, setServings] = useState(1);

  const effectiveMealCategory =
    customMealCategory || scanPreview?.suggestedMeal || presets[0].suggestedMeal;

  const handleFileChange = (nextFile) => {
    setSelectedFile(nextFile);
    clearScanResult();
  };

  const handleAnalyzeMeal = (e) => {
    e.preventDefault();
    if (!selectedFile || uploadError || isScanning) return;
    runMealScan({
      imageFile: selectedFile,
      mockPresetId: selectedPresetId,
    });
  };

  const handleRetryMeal = () => {
    if (!selectedFile || uploadError || isScanning) return;
    runMealScan({
      imageFile: selectedFile,
      mockPresetId: selectedPresetId,
    });
  };

  const handlePackagedLookup = (e) => {
    e.preventDefault();
    setCustomMealCategory(null);
    runPackagedScan({
      presetId: selectedPresetId,
      barcode: barcodeInput,
      fileName: selectedFile?.name,
    });
  };

  return (
    <section
      aria-label={isMeal ? 'AI Food Scanner' : 'Packaged Food Scanner'}
      className="border border-[#202420]/25 bg-[#F5F3ED]"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-[#202420]/15 bg-[#E7E5DF]/60 px-5 py-3">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#595E59]">
            {isMeal
              ? 'AI Food Scanner · Backend Gemini Vision (/api/nutrition/analyze-meal)'
              : 'Packaged Food Scanner · Mock Development Lookup'}
          </div>
          <h2 className="mt-0.5 font-serif text-xl font-normal text-[#202420]">
            {isMeal ? 'Analyze Meal Photograph' : 'Scan Packaged Food Label / Barcode'}
          </h2>
        </div>

        <button
          type="button"
          onClick={closeScanPanel}
          className="border border-[#202420]/20 bg-[#F5F3ED] p-1.5 text-[#595E59] hover:border-[#202420] hover:text-[#202420]"
          aria-label="Close scanner"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Reusable Image Uploader & Scan Trigger */}
        <form
          onSubmit={isMeal ? handleAnalyzeMeal : handlePackagedLookup}
          className="space-y-4 border-b border-[#202420]/15 p-5 lg:col-span-5 lg:border-b-0 lg:border-r"
        >
          <ImageUploader
            label={isMeal ? 'Meal Photograph' : 'Nutrition Label Photo (Optional)'}
            helperText={
              isMeal
                ? 'Capture or upload a clear, well-lit photo of your meal (JPEG, PNG, WebP up to 8 MB).'
                : 'Optionally capture or upload a packaged food label alongside a barcode.'
            }
            file={selectedFile}
            disabled={isScanning}
            onFileChange={handleFileChange}
            onValidationError={setUploadError}
          />

          {!isMeal && (
            <div>
              <label
                htmlFor="scan-barcode-input"
                className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
              >
                Barcode / UPC Number (Optional)
              </label>
              <input
                id="scan-barcode-input"
                type="text"
                value={barcodeInput}
                disabled={isScanning}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="e.g. 8901000001012"
                className="mt-1.5 w-full border border-[#202420]/20 bg-[#F5F3ED] px-3 py-2 font-mono text-xs text-[#202420] placeholder:text-[#7E827D] focus:border-[#202420] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="scan-mock-preset"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
            >
              {isMeal ? 'Mock Fallback Sample (If Backend Unavailable)' : 'Development Mock Sample'}
            </label>
            <select
              id="scan-mock-preset"
              value={selectedPresetId}
              disabled={isScanning}
              onChange={(e) => setSelectedPresetId(e.target.value)}
              className="mt-1.5 w-full border border-[#202420]/20 bg-[#F5F3ED] px-3 py-2 text-xs font-medium text-[#202420] focus:border-[#202420] focus:outline-none"
            >
              {presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {isMeal
                    ? preset.label
                    : `${preset.name} — ${preset.calories} kcal (${preset.servingLabel})`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={isScanning || (isMeal && (!selectedFile || Boolean(uploadError)))}
              className="inline-flex items-center gap-2 border border-[#202420] bg-[#202420] px-4 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#48634D] hover:bg-[#48634D] disabled:cursor-not-allowed disabled:border-[#202420]/25 disabled:bg-[#202420]/30"
            >
              {isScanning && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>
                {isScanning
                  ? isMeal
                    ? 'Analyzing Meal…'
                    : 'Looking Up Item…'
                  : isMeal
                    ? 'Analyze Meal'
                    : 'Lookup Packaged Item'}
              </span>
            </button>

            <button
              type="button"
              disabled={isScanning}
              onClick={closeScanPanel}
              className="border border-[#202420]/20 px-3.5 py-2 text-xs font-medium text-[#202420] hover:bg-[#E7E5DF] disabled:opacity-50"
            >
              Cancel
            </button>
          </div>

          {/* Clear Error Message & Retry */}
          {scanError && (
            <div
              role="alert"
              className="border border-[#B84F38]/50 bg-[#B84F38]/8 px-3 py-2.5 text-xs text-[#B84F38]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <div className="flex-1">
                  <p>{scanError.message}</p>
                  {isMeal && selectedFile && !uploadError && (
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={handleRetryMeal}
                      className="mt-2 inline-flex items-center gap-1 border border-[#B84F38] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#B84F38] hover:bg-[#B84F38] hover:text-[#F5F3ED]"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>Retry Analysis</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Right: Loading State / Editable Meal Review / Packaged Preview */}
        <div className="flex flex-col justify-between p-5 lg:col-span-7">
          {isScanning ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-1 flex-col items-start justify-center py-8"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#48634D]">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>
                  {isMeal
                    ? 'Processing meal photograph via FastAPI…'
                    : 'Retrieving packaged food profile…'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#595E59]">
                Identifying food items, estimating portion sizes, and calculating nutritional values.
              </p>
            </div>
          ) : !scanPreview ? (
            <div className="flex flex-1 flex-col justify-center py-6 text-xs text-[#595E59]">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#7E827D]">
                {isMeal ? 'Awaiting Meal Photograph' : 'Awaiting Packaged Item Lookup'}
              </div>
              <p className="mt-1.5 max-w-lg leading-relaxed">
                {isMeal
                  ? 'Upload, drag-and-drop, or capture a meal photograph on the left, then click Analyze Meal. You will be able to review and edit every detected food item, portion size, and nutrient estimate before logging.'
                  : 'Enter a barcode or select a sample packaged food item on the left to inspect its nutritional breakdown before logging.'}
              </p>
            </div>
          ) : isMeal ? (
            <MealAnalysisReview
              key={scanPreview.scanLabel + (scanPreview.detected_items?.[0]?.id || '')}
              analysisResult={scanPreview}
              onConfirmItems={confirmMealItems}
              onCancel={closeScanPanel}
            />
          ) : (
            /* Packaged Food Preview */
            <div className="space-y-4">
              <div className="border-b border-[#202420]/12 pb-3">
                <div className="font-mono text-[9px] uppercase tracking-wider text-[#9A6E1F]">
                  MOCK DATA PREVIEW · {scanPreview.scanLabel}
                </div>
                <h3 className="mt-1 font-serif text-xl text-[#202420]">{scanPreview.name}</h3>
                <div className="text-xs text-[#595E59]">Base serving: {scanPreview.servingLabel}</div>
              </div>

              <div className="grid grid-cols-4 border border-[#202420]/12 text-xs">
                <div className="px-3 py-2">
                  <div className="text-[10px] text-[#595E59]">Calories</div>
                  <div className="tabular-nums font-semibold">
                    {Math.round(scanPreview.calories * servings)} kcal
                  </div>
                </div>
                <div className="border-l border-[#202420]/12 px-3 py-2">
                  <div className="text-[10px] text-[#595E59]">Protein</div>
                  <div className="tabular-nums font-semibold">
                    {(scanPreview.protein_g * servings).toFixed(1)} g
                  </div>
                </div>
                <div className="border-l border-[#202420]/12 px-3 py-2">
                  <div className="text-[10px] text-[#595E59]">Carbs</div>
                  <div className="tabular-nums font-semibold">
                    {(scanPreview.carbs_g * servings).toFixed(1)} g
                  </div>
                </div>
                <div className="border-l border-[#202420]/12 px-3 py-2">
                  <div className="text-[10px] text-[#595E59]">Fats</div>
                  <div className="tabular-nums font-semibold">
                    {(scanPreview.fats_g * servings).toFixed(1)} g
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 border border-[#202420]/12 bg-[#E7E5DF]/35 text-xs">
                <div className="px-3 py-2">
                  <div className="text-[10px] text-[#595E59]">Fibre</div>
                  <div className="tabular-nums font-medium">
                    {(scanPreview.fibre_g * servings).toFixed(1)} g
                  </div>
                </div>
                <div className="border-l border-[#202420]/12 px-3 py-2">
                  <div className="text-[10px] text-[#595E59]">Sugar</div>
                  <div className="tabular-nums font-medium">
                    {(scanPreview.sugar_g * servings).toFixed(1)} g
                  </div>
                </div>
                <div className="border-l border-[#202420]/12 px-3 py-2">
                  <div className="text-[10px] text-[#595E59]">Sodium</div>
                  <div className="tabular-nums font-medium">
                    {Math.round(scanPreview.sodium_mg * servings)} mg
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="log-meal-category"
                    className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
                  >
                    Log Under
                  </label>
                  <select
                    id="log-meal-category"
                    value={effectiveMealCategory}
                    onChange={(e) => setCustomMealCategory(e.target.value)}
                    className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs font-medium text-[#202420]"
                  >
                    {MEAL_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="log-servings"
                    className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
                  >
                    Servings
                  </label>
                  <select
                    id="log-servings"
                    value={servings}
                    onChange={(e) => setServings(Number(e.target.value))}
                    className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs font-medium text-[#202420]"
                  >
                    <option value={0.5}>0.5×</option>
                    <option value={1}>1.0×</option>
                    <option value={1.5}>1.5×</option>
                    <option value={2}>2.0×</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => confirmScanEntry(effectiveMealCategory, servings)}
                className="w-full border border-[#48634D] bg-[#48634D] px-4 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#202420] hover:bg-[#202420]"
              >
                Add to Daily Food Log
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function NutritionScanPanel() {
  const { activeScanMode } = useNutrition();
  if (!activeScanMode) return null;
  return <NutritionScanPanelInner key={activeScanMode} mode={activeScanMode} />;
}
