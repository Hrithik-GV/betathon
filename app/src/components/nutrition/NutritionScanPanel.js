import { AlertCircle, Loader2, PenSquare, RefreshCw, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNutrition } from '../../hooks/useNutrition';
import {
  SCAN_MEAL_ENDPOINT,
  SCAN_PACKAGE_ENDPOINT,
} from '../../services/nutritionService';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import { ImageUploader } from '../common/ImageUploader';
import { SpinningIcon } from '../common/SpinningIcon';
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

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.eyebrow}>
            {isMeal
              ? `AI FOOD SCANNER · POST ${SCAN_MEAL_ENDPOINT}`
              : `PACKAGED LABEL SCANNER · POST ${SCAN_PACKAGE_ENDPOINT}`}
          </Text>
          <Text style={styles.title}>
            {isMeal ? 'Analyze Meal Photograph' : 'Scan Packaged Nutrition Label'}
          </Text>
        </View>

        <Pressable
          disabled={isSavingEntry}
          onPress={closeScanPanel}
          style={styles.closeBtn}
          accessibilityLabel="Close scanner"
        >
          <X size={16} color={COLORS.inkMuted} />
        </Pressable>
      </View>

      <View style={styles.section}>
        <ImageUploader
          label={isMeal ? 'Meal Photograph' : 'Printed Nutrition Label Photograph'}
          helperText={
            isMeal
              ? 'Capture or pick a clear, well-lit photo of your meal (JPEG, PNG, WebP up to 10 MB).'
              : 'Capture or pick a sharp, glare-free photo of the printed nutrition facts table.'
          }
          file={selectedFile}
          disabled={isScanning || isSavingEntry}
          onFileChange={handleFileChange}
          onValidationError={setUploadError}
        />

        <View style={styles.actionRow}>
          <Pressable
            disabled={isScanning || isSavingEntry || !selectedFile || Boolean(uploadError)}
            onPress={triggerScan}
            style={({ pressed }) => [
              styles.analyzeBtn,
              pressed && styles.analyzeBtnPressed,
              (isScanning || isSavingEntry || !selectedFile || Boolean(uploadError)) &&
                styles.disabledBtn,
            ]}
          >
            {isScanning ? (
              <SpinningIcon active>
                <Loader2 size={13} color={COLORS.ivory} />
              </SpinningIcon>
            ) : null}
            <Text style={styles.analyzeBtnText}>
              {isScanning
                ? isMeal
                  ? 'Analyzing Meal…'
                  : 'Extracting Label…'
                : isMeal
                  ? 'Analyze Meal'
                  : 'Analyze Nutrition Label'}
            </Text>
          </Pressable>

          <Pressable
            disabled={isScanning || isSavingEntry}
            onPress={closeScanPanel}
            style={styles.cancelBtn}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>
        </View>

        {scanError ? (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <AlertCircle size={14} color={COLORS.rust} style={{ marginTop: 2 }} />
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={styles.errorMsg}>{scanError.message}</Text>
              <View style={styles.errorActions}>
                {selectedFile && !uploadError && scanError.retryable !== false ? (
                  <Pressable
                    disabled={isScanning}
                    onPress={triggerScan}
                    style={styles.retryBtn}
                  >
                    <RefreshCw size={11} color={COLORS.rust} />
                    <Text style={styles.retryBtnText}>RETRY ANALYSIS</Text>
                  </Pressable>
                ) : null}
                {scanError.manualEntryAvailable !== false ? (
                  <Pressable
                    disabled={isScanning}
                    onPress={() => openScanPanel('manual')}
                    style={styles.manualFallbackBtn}
                  >
                    <PenSquare size={11} color={COLORS.ink} />
                    <Text style={styles.manualFallbackText}>ENTER MANUALLY</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.reviewSection}>
        {isScanning ? (
          <View style={styles.scanningStatus}>
            <SpinningIcon active>
              <Loader2 size={15} color={COLORS.forest} />
            </SpinningIcon>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.scanningTitle}>
                {isMeal
                  ? 'Processing meal photograph via FastAPI & Gemini Vision…'
                  : 'Extracting printed nutritional label via FastAPI…'}
              </Text>
              <Text style={styles.scanningSub}>
                {isMeal
                  ? 'Identifying food items, estimating portions, and preserving unknown nutrients as Not Available.'
                  : 'Reading printed energy, macronutrients, fibre, sugars, sodium, and serving size.'}
              </Text>
            </View>
          </View>
        ) : !scanPreview ? (
          <View style={styles.awaitingBox}>
            <Text style={styles.awaitingLabel}>
              {isMeal ? 'AWAITING MEAL PHOTOGRAPH' : 'AWAITING NUTRITION LABEL PHOTOGRAPH'}
            </Text>
            <Text style={styles.awaitingText}>
              {isMeal
                ? 'Capture or pick a meal photo above, then tap Analyze Meal. You will review and edit every item before saving.'
                : 'Capture or pick a nutrition facts label above. Review columns, scale by consumed quantity, and confirm before saving.'}
            </Text>
          </View>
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
      </View>
    </View>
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

const styles = StyleSheet.create({
  panel: {
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    backgroundColor: COLORS.ivory,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    backgroundColor: COLORS.stoneBanner,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  headerTextWrap: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    letterSpacing: 1.0,
    color: COLORS.inkMuted,
  },
  title: {
    fontFamily: FONTS.serifRegular,
    fontSize: 20,
    color: COLORS.ink,
    marginTop: 2,
  },
  closeBtn: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    padding: 6,
  },
  section: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    padding: SPACING.lg,
    gap: 12,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  analyzeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  analyzeBtnPressed: {
    borderColor: COLORS.forest,
    backgroundColor: COLORS.forest,
  },
  disabledBtn: {
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.disabledBg,
  },
  analyzeBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ivory,
  },
  cancelBtn: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  cancelBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.rustBorder,
    backgroundColor: COLORS.rustSoft,
    padding: 10,
  },
  errorMsg: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.rust,
  },
  errorActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.rust,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  retryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.rust,
  },
  manualFallbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  manualFallbackText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.ink,
  },
  reviewSection: {
    padding: SPACING.lg,
  },
  scanningStatus: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 14,
  },
  scanningTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.forest,
  },
  scanningSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.inkMuted,
  },
  awaitingBox: {
    paddingVertical: 10,
    gap: 4,
  },
  awaitingLabel: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    letterSpacing: 0.9,
    color: COLORS.inkFaint,
  },
  awaitingText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.inkMuted,
  },
});
