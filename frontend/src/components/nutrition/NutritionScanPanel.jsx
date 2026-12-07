import { Loader2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNutrition } from '../../hooks/useNutrition';
import {
  MOCK_MEAL_SCAN_PRESETS,
  MOCK_PACKAGED_FOOD_PRESETS,
} from '../../services/mockNutritionService';
import { MEAL_CATEGORIES } from '../../utilities/nutritionModel';

function NutritionScanPanelInner({ mode }) {
  const {
    isScanning,
    scanError,
    scanPreview,
    closeScanPanel,
    runMealScan,
    runPackagedScan,
    confirmScanEntry,
  } = useNutrition();

  const isMeal = mode === 'meal';
  const presets = isMeal ? MOCK_MEAL_SCAN_PRESETS : MOCK_PACKAGED_FOOD_PRESETS;

  const [selectedPresetId, setSelectedPresetId] = useState(presets[0].id);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState(null);
  const [customMealCategory, setCustomMealCategory] = useState(null);
  const [servings, setServings] = useState(1);

  const objectUrlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setSelectedFile(file);
    if (file) {
      const nextUrl = URL.createObjectURL(file);
      objectUrlRef.current = nextUrl;
      setPreviewObjectUrl(nextUrl);
    } else {
      setPreviewObjectUrl(null);
    }
  };

  const effectiveMealCategory =
    customMealCategory || scanPreview?.suggestedMeal || presets[0].suggestedMeal;

  const handleRunScan = (e) => {
    e.preventDefault();
    setCustomMealCategory(null);
    if (isMeal) {
      runMealScan({
        presetId: selectedPresetId,
        fileName: selectedFile?.name,
      });
    } else {
      runPackagedScan({
        presetId: selectedPresetId,
        barcode: barcodeInput,
        fileName: selectedFile?.name,
      });
    }
  };

  return (
    <section
      aria-label={isMeal ? 'Scan Meal' : 'Scan Packaged Food'}
      className="border border-[#202420]/25 bg-[#F5F3ED]"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-[#202420]/15 bg-[#E7E5DF]/60 px-5 py-3">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#595E59]">
            Mock Development Scanner · Illustrative Output Only
          </div>
          <h2 className="mt-0.5 font-serif text-xl font-normal text-[#202420]">
            {isMeal ? 'Scan Meal Photograph' : 'Scan Packaged Food Label / Barcode'}
          </h2>
        </div>

        <button
          type="button"
          onClick={closeScanPanel}
          className="border border-[#202420]/20 bg-[#F5F3ED] p-1.5 text-[#595E59] hover:border-[#202420] hover:text-[#202420]"
          aria-label="Close scan panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Capture / Development Input Controls */}
        <form
          onSubmit={handleRunScan}
          className="space-y-4 border-b border-[#202420]/15 p-5 lg:col-span-6 lg:border-b-0 lg:border-r"
        >
          <div>
            <label
              htmlFor="scan-file-input"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
            >
              {isMeal ? 'Meal Image Upload (Local Preview)' : 'Nutrition Label Photo (Optional)'}
            </label>
            <input
              id="scan-file-input"
              type="file"
              accept="image/*"
              disabled={isScanning}
              onChange={handleFileChange}
              className="mt-1.5 block w-full border border-[#202420]/20 bg-[#F5F3ED] px-3 py-2 text-xs text-[#202420] file:mr-3 file:border file:border-[#202420]/25 file:bg-[#E7E5DF] file:px-2.5 file:py-1 file:text-[11px] file:font-medium file:text-[#202420]"
            />
            {previewObjectUrl && (
              <div className="mt-2.5 border border-[#202420]/15 bg-[#E7E5DF]/40 p-2">
                <img
                  src={previewObjectUrl}
                  alt="Selected food preview"
                  className="max-h-36 w-auto object-contain"
                />
              </div>
            )}
          </div>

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
              Development Mock Sample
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
                  {preset.name} — {preset.calories} kcal ({preset.servingLabel})
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-[#595E59]">
              Temporary mock scan output for frontend testing until the backend vision/barcode service is added.
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={isScanning}
              className="inline-flex items-center gap-2 border border-[#202420] bg-[#202420] px-4 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#48634D] hover:bg-[#48634D] disabled:opacity-50"
            >
              {isScanning && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>
                {isScanning
                  ? 'Analyzing Sample…'
                  : isMeal
                    ? 'Generate Mock Meal Scan'
                    : 'Lookup Mock Packaged Item'}
              </span>
            </button>
            <button
              type="button"
              disabled={isScanning}
              onClick={closeScanPanel}
              className="border border-[#202420]/20 px-3.5 py-2 text-xs font-medium text-[#202420] hover:bg-[#E7E5DF]"
            >
              Cancel
            </button>
          </div>

          {scanError && (
            <p role="alert" className="text-xs font-medium text-[#B84F38]">
              {scanError}
            </p>
          )}
        </form>

        {/* Right: Parsed / Mock Preview Confirmation */}
        <div className="flex flex-col justify-between p-5 lg:col-span-6">
          {!scanPreview ? (
            <div className="flex flex-1 flex-col justify-center py-6 text-xs text-[#595E59]">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#7E827D]">
                Awaiting Scan Preview
              </div>
              <p className="mt-1.5 max-w-md leading-relaxed">
                Run the scan preview on the left to inspect calories, macronutrients, fibre, sugar,
                and sodium before choosing a meal slot and adding it to your daily food log.
              </p>
            </div>
          ) : (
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

              {/* Meal Slot & Servings Selection */}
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
