import { AlertCircle, Loader2, PenSquare, RefreshCw, X } from 'lucide-react';
import { useState } from 'react';
import { useNutrition } from '../../hooks/useNutrition';
import {
  SCAN_MEAL_ENDPOINT,
  SCAN_PACKAGE_ENDPOINT,
} from '../../services/nutritionService';
import { ImageUploader } from '../common/ImageUploader';
import { ManualEntryPanel } from './ManualEntryPanel';
import { MealAnalysisReview } from './MealAnalysisReview';
import { PackagedLabelReview } from './PackagedLabelReview';

function NutritionScanPanelInner({ mode }) {
  const {
    isScanning,
    scanError,
    scanPreview,
    isSavingEntry,
    saveError,
    openScanPanel,
    closeScanPanel,
    clearScanResult,
    runMealScan,
    runPackagedScan,
    confirmMealItems,
    confirmPackagedEntry,
  } = useNutrition();

  const isMeal = mode === 'meal';
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  const handleFileChange = (nextFile) => {
    setSelectedFile(nextFile);
    clearScanResult();
  };

  const triggerScan = () => {
    if (!selectedFile || uploadError || isScanning || isSavingEntry) return;
    if (isMeal) {
      runMealScan({ imageFile: selectedFile });
    } else {
      runPackagedScan({ imageFile: selectedFile });
    }
  };

  const handleAnalyzeSubmit = (e) => {
    e.preventDefault();
    triggerScan();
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
              ? `AI Food Scanner · POST ${SCAN_MEAL_ENDPOINT}`
              : `Packaged Food Scanner · POST ${SCAN_PACKAGE_ENDPOINT}`}
          </div>
          <h2 className="mt-0.5 font-serif text-xl font-normal text-[#202420]">
            {isMeal ? 'Analyze Meal Photograph' : 'Scan Packaged Food Nutrition Label'}
          </h2>
        </div>

        <button
          type="button"
          onClick={closeScanPanel}
          disabled={isSavingEntry}
          className="border border-[#202420]/20 bg-[#F5F3ED] p-1.5 text-[#595E59] hover:border-[#202420] hover:text-[#202420] disabled:opacity-40"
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
                ? 'Capture or upload a clear, well-lit photo of your meal (JPEG, PNG, WebP up to 10 MB).'
                : 'Capture or upload a sharp, glare-free photograph of the printed nutrition facts table on the back of the package.'
            }
            file={selectedFile}
            disabled={isScanning || isSavingEntry}
            onFileChange={handleFileChange}
            onValidationError={setUploadError}
          />

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={isScanning || isSavingEntry || !selectedFile || Boolean(uploadError)}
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
              disabled={isScanning || isSavingEntry}
              onClick={closeScanPanel}
              className="border border-[#202420]/20 px-3.5 py-2 text-xs font-medium text-[#202420] hover:bg-[#E7E5DF] disabled:opacity-50"
            >
              Cancel
            </button>
          </div>

          {/* Clear Backend Error Message, Retry & Manual Entry Fallback */}
          {scanError && (
            <div
              role="alert"
              className="border border-[#B84F38]/50 bg-[#B84F38]/8 px-3 py-2.5 text-xs text-[#B84F38]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <div className="flex-1 space-y-2">
                  <p>{scanError.message}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedFile && !uploadError && scanError.retryable !== false && (
                      <button
                        type="button"
                        disabled={isScanning}
                        onClick={triggerScan}
                        className="inline-flex items-center gap-1 border border-[#B84F38] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#B84F38] hover:bg-[#B84F38] hover:text-[#F5F3ED]"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        <span>Retry Analysis</span>
                      </button>
                    )}
                    {scanError.manualEntryAvailable !== false && (
                      <button
                        type="button"
                        disabled={isScanning}
                        onClick={() => openScanPanel('manual')}
                        className="inline-flex items-center gap-1 border border-[#202420]/30 bg-[#F5F3ED] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#202420] hover:border-[#202420] hover:bg-[#E7E5DF]"
                      >
                        <PenSquare className="h-3 w-3" aria-hidden="true" />
                        <span>Enter Manually</span>
                      </button>
                    )}
                  </div>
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
                    ? 'Processing meal photograph via FastAPI & Gemini Vision…'
                    : 'Extracting printed nutritional label via FastAPI…'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#595E59]">
                {isMeal
                  ? 'Identifying food items, estimating portion quantities, and preserving unknown nutrients as Not Available.'
                  : 'Reading printed energy, macronutrients, fibre, sugars, sodium, serving size, and reference basis.'}
              </p>
            </div>
          ) : !scanPreview ? (
            <div className="flex flex-1 flex-col justify-center py-6 text-xs text-[#595E59]">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#7E827D]">
                {isMeal ? 'Awaiting Meal Photograph' : 'Awaiting Nutrition Label Photograph'}
              </div>
              <p className="mt-1.5 max-w-lg leading-relaxed">
                {isMeal
                  ? 'Upload, drag-and-drop, or capture a meal photograph on the left, then click Analyze Meal. You will review and edit every detected item, quantity, and nutrient estimate before saving to the food log.'
                  : 'Upload, drag-and-drop, or capture the printed nutrition facts table on the back of packaged food. Review extracted columns, adjust consumed quantity via backend calculations, and confirm before saving.'}
              </p>
            </div>
          ) : isMeal ? (
            <MealAnalysisReview
              key={scanPreview.scanId}
              analysisResult={scanPreview}
              isSaving={isSavingEntry}
              backendSaveError={saveError}
              onConfirmItems={confirmMealItems}
              onCancel={closeScanPanel}
            />
          ) : (
            <PackagedLabelReview
              key={scanPreview.scanId}
              scanResult={scanPreview}
              isSaving={isSavingEntry}
              backendSaveError={saveError}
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
