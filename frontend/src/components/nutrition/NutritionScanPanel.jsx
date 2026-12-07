import { AlertCircle, Loader2, RefreshCw, X } from 'lucide-react';
import { useState } from 'react';
import { useNutrition } from '../../hooks/useNutrition';
import {
  MOCK_MEAL_SCAN_PRESETS,
  MOCK_PACKAGED_LABEL_PRESETS,
} from '../../services/mockNutritionService';
import { ImageUploader } from '../common/ImageUploader';
import { ManualEntryPanel } from './ManualEntryPanel';
import { MealAnalysisReview } from './MealAnalysisReview';
import { PackagedLabelReview } from './PackagedLabelReview';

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
    confirmPackagedEntry,
  } = useNutrition();

  const isMeal = mode === 'meal';
  const presets = isMeal ? MOCK_MEAL_SCAN_PRESETS : MOCK_PACKAGED_LABEL_PRESETS;

  const [selectedPresetId, setSelectedPresetId] = useState(presets[0].id);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  const handleFileChange = (nextFile) => {
    setSelectedFile(nextFile);
    clearScanResult();
  };

  const handleAnalyzeSubmit = (e) => {
    e.preventDefault();
    if (!selectedFile || uploadError || isScanning) return;
    if (isMeal) {
      runMealScan({
        imageFile: selectedFile,
        mockPresetId: selectedPresetId,
      });
    } else {
      runPackagedScan({
        imageFile: selectedFile,
        mockPresetId: selectedPresetId,
      });
    }
  };

  const handleRetry = () => {
    if (!selectedFile || uploadError || isScanning) return;
    if (isMeal) {
      runMealScan({
        imageFile: selectedFile,
        mockPresetId: selectedPresetId,
      });
    } else {
      runPackagedScan({
        imageFile: selectedFile,
        mockPresetId: selectedPresetId,
      });
    }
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
              ? 'AI Food Scanner · Backend Endpoint (/api/nutrition/analyze-meal)'
              : 'Packaged Food Scanner · Backside Label OCR (/api/nutrition/analyze-packaged-label)'}
          </div>
          <h2 className="mt-0.5 font-serif text-xl font-normal text-[#202420]">
            {isMeal ? 'Analyze Meal Photograph' : 'Scan Packaged Food Nutrition Label'}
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
          onSubmit={handleAnalyzeSubmit}
          className="space-y-4 border-b border-[#202420]/15 p-5 lg:col-span-5 lg:border-b-0 lg:border-r"
        >
          <ImageUploader
            label={isMeal ? 'Meal Photograph' : 'Printed Nutrition Label Photograph'}
            helperText={
              isMeal
                ? 'Capture or upload a clear, well-lit photo of your meal (JPEG, PNG, WebP up to 8 MB).'
                : 'Capture or upload a sharp, glare-free photograph of the printed nutrition facts table on the back of the package.'
            }
            file={selectedFile}
            disabled={isScanning}
            onFileChange={handleFileChange}
            onValidationError={setUploadError}
          />

          <div>
            <label
              htmlFor="scan-mock-preset"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
            >
              Mock Fallback Sample (If Backend Unavailable)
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
                    : `${preset.product_name} (${preset.reference_basis.replace('_', ' ')})`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={isScanning || !selectedFile || Boolean(uploadError)}
              className="inline-flex items-center gap-2 border border-[#202420] bg-[#202420] px-4 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#48634D] hover:bg-[#48634D] disabled:cursor-not-allowed disabled:border-[#202420]/25 disabled:bg-[#202420]/30"
            >
              {isScanning && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>
                {isScanning
                  ? isMeal
                    ? 'Analyzing Meal…'
                    : 'Extracting Label…'
                  : isMeal
                    ? 'Analyze Meal'
                    : 'Analyze Nutrition Label'}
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
                  {selectedFile && !uploadError && (
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={handleRetry}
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

        {/* Right: Loading State / Editable Review */}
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
                    : 'Extracting printed nutritional label values via FastAPI…'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#595E59]">
                {isMeal
                  ? 'Identifying food items, estimating portion sizes, and calculating nutritional values.'
                  : 'Reading printed energy, macronutrients, fibre, sugar, sodium, serving size, and reference basis.'}
              </p>
            </div>
          ) : !scanPreview ? (
            <div className="flex flex-1 flex-col justify-center py-6 text-xs text-[#595E59]">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#7E827D]">
                {isMeal ? 'Awaiting Meal Photograph' : 'Awaiting Nutrition Label Photograph'}
              </div>
              <p className="mt-1.5 max-w-lg leading-relaxed">
                {isMeal
                  ? 'Upload, drag-and-drop, or capture a meal photograph on the left, then click Analyze Meal. You will be able to review and edit every detected food item, portion size, and nutrient estimate before logging.'
                  : 'Upload, drag-and-drop, or capture the printed nutrition facts table on the back of packaged food. Once extracted, verify any missing ("Not Available") values and select your consumed quantity.'}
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
            <PackagedLabelReview
              key={scanPreview.scanLabel + (scanPreview.labelData?.product_name || '')}
              scanResult={scanPreview}
              onConfirmPackagedEntry={confirmPackagedEntry}
              onCancel={closeScanPanel}
            />
          )}
        </div>
      </div>
    </section>
  );
}

export function NutritionScanPanel() {
  const { activeScanMode } = useNutrition();
  if (!activeScanMode) return null;
  if (activeScanMode === 'manual') {
    return <ManualEntryPanel />;
  }
  return <NutritionScanPanelInner key={activeScanMode} mode={activeScanMode} />;
}
