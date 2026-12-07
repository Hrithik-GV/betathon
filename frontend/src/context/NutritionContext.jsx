import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NutritionContext } from '../hooks/useNutrition';
import { MOCK_SAMPLE_DAY_LOG } from '../services/mockNutritionService';
import {
  analyzeMealPhotograph,
  analyzePackagedLabelPhotograph,
} from '../services/nutritionService';
import { validateImageFileSync } from '../utilities/imageValidation';
import {
  computeMacroDistribution,
  computeNutritionTotals,
  deriveApiDietTierFromNutrition,
  groupEntriesByMeal,
} from '../utilities/nutritionModel';

export function NutritionProvider({ children }) {
  // Starts empty on load; never fabricates real user nutrition records silently
  const [entries, setEntries] = useState([]);
  const [activeScanMode, setActiveScanMode] = useState(null); // null | 'meal' | 'packaged'
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState(null);
  const [scanPreview, setScanPreview] = useState(null);

  const scanControllerRef = useRef(null);
  const scanSeqRef = useRef(0);

  useEffect(() => {
    return () => {
      scanControllerRef.current?.abort();
    };
  }, []);

  const totals = useMemo(() => computeNutritionTotals(entries), [entries]);
  const entriesByMeal = useMemo(() => groupEntriesByMeal(entries), [entries]);
  const macroDistribution = useMemo(() => computeMacroDistribution(totals), [totals]);
  const derivedDietTier = useMemo(
    () => deriveApiDietTierFromNutrition(totals, entries.length),
    [totals, entries.length]
  );
  const hasMockEntries = useMemo(
    () => entries.some((entry) => entry.isMockData),
    [entries]
  );

  const openScanPanel = useCallback((mode) => {
    scanControllerRef.current?.abort();
    scanSeqRef.current += 1;
    setActiveScanMode(mode);
    setScanError(null);
    setScanPreview(null);
    setIsScanning(false);
  }, []);

  const closeScanPanel = useCallback(() => {
    scanControllerRef.current?.abort();
    scanSeqRef.current += 1;
    setActiveScanMode(null);
    setScanError(null);
    setScanPreview(null);
    setIsScanning(false);
  }, []);

  const clearScanResult = useCallback(() => {
    setScanError(null);
    setScanPreview(null);
  }, []);

  const runMealScan = useCallback(async ({ imageFile, mockPresetId } = {}) => {
    const fileCheck = validateImageFileSync(imageFile);
    if (!fileCheck.valid) {
      setScanError({ code: 'INVALID_IMAGE', message: fileCheck.error });
      return false;
    }

    const reqId = ++scanSeqRef.current;
    scanControllerRef.current?.abort();
    const controller = new AbortController();
    scanControllerRef.current = controller;

    setIsScanning(true);
    setScanError(null);
    setScanPreview(null);

    try {
      const result = await analyzeMealPhotograph(imageFile, {
        mockPresetId,
        signal: controller.signal,
      });

      if (reqId !== scanSeqRef.current || controller.signal.aborted) {
        return false;
      }

      setScanPreview(result);
      return true;
    } catch (err) {
      if (err?.isAborted || reqId !== scanSeqRef.current || controller.signal.aborted) {
        return false;
      }
      setScanError({
        code: err?.code || 'API_ERROR',
        message:
          err?.message || 'Unable to analyze meal photograph. Please try again.',
      });
      return false;
    } finally {
      if (reqId === scanSeqRef.current && !controller.signal.aborted) {
        setIsScanning(false);
      }
    }
  }, []);

  const runPackagedScan = useCallback(async ({ imageFile, mockPresetId } = {}) => {
    const fileCheck = validateImageFileSync(imageFile);
    if (!fileCheck.valid) {
      setScanError({ code: 'INVALID_IMAGE', message: fileCheck.error });
      return false;
    }

    const reqId = ++scanSeqRef.current;
    scanControllerRef.current?.abort();
    const controller = new AbortController();
    scanControllerRef.current = controller;

    setIsScanning(true);
    setScanError(null);
    setScanPreview(null);

    try {
      const result = await analyzePackagedLabelPhotograph(imageFile, {
        mockPresetId,
        signal: controller.signal,
      });

      if (reqId !== scanSeqRef.current || controller.signal.aborted) {
        return false;
      }

      setScanPreview(result);
      return true;
    } catch (err) {
      if (err?.isAborted || reqId !== scanSeqRef.current || controller.signal.aborted) {
        return false;
      }
      setScanError({
        code: err?.code || 'LABEL_SCAN_ERROR',
        message:
          err?.message ||
          'Unable to extract nutritional information from this label photograph. Please try again.',
      });
      return false;
    } finally {
      if (reqId === scanSeqRef.current && !controller.signal.aborted) {
        setIsScanning(false);
      }
    }
  }, []);

  const confirmMealItems = useCallback((editedItems, mealCategory) => {
    if (!Array.isArray(editedItems) || editedItems.length === 0) return;

    const timestamp = new Date().toISOString();
    const newEntries = editedItems.map((item, idx) => ({
      ...item,
      entryId: `entry-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      mealCategory: mealCategory || 'lunch',
      sourceType: 'meal_scan',
      servings: 1,
      loggedAt: timestamp,
    }));

    setEntries((prev) => [...prev, ...newEntries]);
    setScanPreview(null);
    setScanError(null);
    setActiveScanMode(null);
  }, []);

  const confirmPackagedEntry = useCallback(
    ({
      labelData,
      consumedQuantity,
      consumedUnit,
      calculatedNutrients,
      mealCategory,
      isMockData,
    }) => {
      if (!labelData || !calculatedNutrients) return;

      const newEntry = {
        entryId: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: labelData.product_name,
        servingLabel: `${consumedQuantity} ${consumedUnit}`,
        mealCategory: mealCategory || labelData.suggestedMeal || 'snacks',
        sourceType: 'packaged_scan',
        isMockData: Boolean(isMockData),
        servings: 1,
        calories: calculatedNutrients.calories ?? 0,
        protein_g: calculatedNutrients.protein_g ?? 0,
        carbs_g: calculatedNutrients.carbs_g ?? 0,
        fats_g: calculatedNutrients.fats_g ?? 0,
        fibre_g: calculatedNutrients.fibre_g,
        sugar_g: calculatedNutrients.sugar_g,
        sodium_mg: calculatedNutrients.sodium_mg,
        loggedAt: new Date().toISOString(),
      };

      setEntries((prev) => [...prev, newEntry]);
      setScanPreview(null);
      setScanError(null);
      setActiveScanMode(null);
    },
    []
  );

  const removeEntry = useCallback((entryId) => {
    setEntries((prev) => prev.filter((item) => item.entryId !== entryId));
  }, []);

  const clearLog = useCallback(() => {
    setEntries([]);
  }, []);

  const loadSampleMockLog = useCallback(() => {
    setEntries(MOCK_SAMPLE_DAY_LOG.map((item) => ({ ...item })));
  }, []);

  const value = useMemo(
    () => ({
      entries,
      entriesByMeal,
      totals,
      macroDistribution,
      derivedDietTier,
      hasMockEntries,
      activeScanMode,
      isScanning,
      scanError,
      scanPreview,
      openScanPanel,
      closeScanPanel,
      clearScanResult,
      runMealScan,
      runPackagedScan,
      confirmMealItems,
      confirmPackagedEntry,
      removeEntry,
      clearLog,
      loadSampleMockLog,
    }),
    [
      entries,
      entriesByMeal,
      totals,
      macroDistribution,
      derivedDietTier,
      hasMockEntries,
      activeScanMode,
      isScanning,
      scanError,
      scanPreview,
      openScanPanel,
      closeScanPanel,
      clearScanResult,
      runMealScan,
      runPackagedScan,
      confirmMealItems,
      confirmPackagedEntry,
      removeEntry,
      clearLog,
      loadSampleMockLog,
    ]
  );

  return <NutritionContext.Provider value={value}>{children}</NutritionContext.Provider>;
}
