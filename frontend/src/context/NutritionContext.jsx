import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NutritionContext } from '../hooks/useNutrition';
import {
  MOCK_PREVIOUS_DAY_LOG,
  MOCK_SAMPLE_DAY_LOG,
} from '../services/mockNutritionService';
import {
  analyzeMealPhotograph,
  analyzePackagedLabelPhotograph,
} from '../services/nutritionService';
import { validateImageFileSync } from '../utilities/imageValidation';
import {
  computeMacroDistribution,
  computeNutritionTotals,
  deriveApiDietTierFromNutrition,
  getCurrentTimeHHMM,
  getTodayDateKey,
  groupEntriesByMeal,
  shiftDateKey,
} from '../utilities/nutritionModel';

export function NutritionProvider({ children }) {
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateKey());
  // Per-date intake records; starts empty until user logs or explicitly loads mock samples
  const [entriesByDate, setEntriesByDate] = useState({});

  const [activeScanMode, setActiveScanMode] = useState(null); // null | 'meal' | 'packaged' | 'manual'
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState(null);
  const [scanPreview, setScanPreview] = useState(null);

  const scanControllerRef = useRef(null);
  const scanSeqRef = useRef(0);
  const lastConfirmRef = useRef({ signature: null, timestamp: 0 });

  useEffect(() => {
    return () => {
      scanControllerRef.current?.abort();
    };
  }, []);

  const entries = useMemo(
    () => entriesByDate[selectedDate] || [],
    [entriesByDate, selectedDate]
  );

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

  const isDuplicateGuardHit = useCallback((signature) => {
    const now = Date.now();
    if (
      lastConfirmRef.current.signature === signature &&
      now - lastConfirmRef.current.timestamp < 900
    ) {
      return true;
    }
    lastConfirmRef.current = { signature, timestamp: now };
    return false;
  }, []);

  const appendEntriesForDate = useCallback((dateKey, newEntries) => {
    setEntriesByDate((prev) => ({
      ...prev,
      [dateKey]: [...(prev[dateKey] || []), ...newEntries],
    }));
  }, []);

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

  const confirmMealItems = useCallback(
    (editedItems, mealCategory, mealTime = getCurrentTimeHHMM()) => {
      if (!Array.isArray(editedItems) || editedItems.length === 0) return false;

      const sig = JSON.stringify({
        type: 'meal_scan',
        selectedDate,
        mealCategory,
        names: editedItems.map((i) => `${i.name}:${i.calories}`),
      });
      if (isDuplicateGuardHit(sig)) return false;

      const timestamp = new Date().toISOString();
      const newEntries = editedItems.map((item, idx) => ({
        ...item,
        entryId: `entry-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        mealCategory: mealCategory || 'lunch',
        mealTime: mealTime || getCurrentTimeHHMM(),
        sourceType: 'meal_scan',
        servings: 1,
        loggedAt: timestamp,
      }));

      appendEntriesForDate(selectedDate, newEntries);
      setScanPreview(null);
      setScanError(null);
      setActiveScanMode(null);
      return true;
    },
    [appendEntriesForDate, isDuplicateGuardHit, selectedDate]
  );

  const confirmPackagedEntry = useCallback(
    ({
      labelData,
      consumedQuantity,
      consumedUnit,
      calculatedNutrients,
      mealCategory,
      mealTime = getCurrentTimeHHMM(),
      isMockData,
    }) => {
      if (!labelData || !calculatedNutrients) return false;

      const sig = JSON.stringify({
        type: 'packaged_scan',
        selectedDate,
        mealCategory,
        name: labelData.product_name,
        qty: consumedQuantity,
        unit: consumedUnit,
      });
      if (isDuplicateGuardHit(sig)) return false;

      const newEntry = {
        entryId: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: labelData.product_name,
        servingLabel: `${consumedQuantity} ${consumedUnit}`,
        mealCategory: mealCategory || labelData.suggestedMeal || 'snacks',
        mealTime: mealTime || getCurrentTimeHHMM(),
        sourceType: 'packaged_scan',
        isMockData: Boolean(isMockData),
        servings: 1,
        calories: calculatedNutrients.calories,
        protein_g: calculatedNutrients.protein_g,
        carbs_g: calculatedNutrients.carbs_g,
        fats_g: calculatedNutrients.fats_g,
        fibre_g: calculatedNutrients.fibre_g,
        sugar_g: calculatedNutrients.sugar_g,
        sodium_mg: calculatedNutrients.sodium_mg,
        loggedAt: new Date().toISOString(),
      };

      appendEntriesForDate(selectedDate, [newEntry]);
      setScanPreview(null);
      setScanError(null);
      setActiveScanMode(null);
      return true;
    },
    [appendEntriesForDate, isDuplicateGuardHit, selectedDate]
  );

  const addManualEntry = useCallback(
    (manualItem) => {
      if (!manualItem || !manualItem.name) return false;

      const sig = JSON.stringify({
        type: 'manual',
        selectedDate,
        mealCategory: manualItem.mealCategory,
        name: manualItem.name,
        calories: manualItem.calories,
      });
      if (isDuplicateGuardHit(sig)) return false;

      const newEntry = {
        ...manualItem,
        entryId: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sourceType: 'manual',
        isMockData: false,
        servings: 1,
        mealTime: manualItem.mealTime || getCurrentTimeHHMM(),
        loggedAt: new Date().toISOString(),
      };

      appendEntriesForDate(selectedDate, [newEntry]);
      setActiveScanMode(null);
      return true;
    },
    [appendEntriesForDate, isDuplicateGuardHit, selectedDate]
  );

  const updateEntry = useCallback(
    (entryId, updatedFields) => {
      setEntriesByDate((prev) => ({
        ...prev,
        [selectedDate]: (prev[selectedDate] || []).map((item) =>
          item.entryId === entryId
            ? {
                ...item,
                ...updatedFields,
                updatedAt: new Date().toISOString(),
              }
            : item
        ),
      }));
    },
    [selectedDate]
  );

  const removeEntry = useCallback(
    (entryId) => {
      setEntriesByDate((prev) => ({
        ...prev,
        [selectedDate]: (prev[selectedDate] || []).filter(
          (item) => item.entryId !== entryId
        ),
      }));
    },
    [selectedDate]
  );

  const clearLog = useCallback(() => {
    setEntriesByDate((prev) => ({
      ...prev,
      [selectedDate]: [],
    }));
  }, [selectedDate]);

  const loadSampleMockLog = useCallback(() => {
    const todayKey = getTodayDateKey();
    const yesterdayKey = shiftDateKey(todayKey, -1);
    setEntriesByDate((prev) => ({
      ...prev,
      [todayKey]: MOCK_SAMPLE_DAY_LOG.map((item) => ({ ...item })),
      [yesterdayKey]:
        prev[yesterdayKey] && prev[yesterdayKey].length > 0
          ? prev[yesterdayKey]
          : MOCK_PREVIOUS_DAY_LOG.map((item) => ({ ...item })),
    }));
    setSelectedDate(todayKey);
  }, []);

  const value = useMemo(
    () => ({
      selectedDate,
      setSelectedDate,
      entriesByDate,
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
      addManualEntry,
      updateEntry,
      removeEntry,
      clearLog,
      loadSampleMockLog,
    }),
    [
      selectedDate,
      entriesByDate,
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
      addManualEntry,
      updateEntry,
      removeEntry,
      clearLog,
      loadSampleMockLog,
    ]
  );

  return <NutritionContext.Provider value={value}>{children}</NutritionContext.Provider>;
}
