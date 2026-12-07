import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NutritionContext } from '../hooks/useNutrition';
import { ensureNutritionSession } from '../services/apiClient';
import {
  analyzeMealPhotograph,
  analyzePackagedLabelPhotograph,
  createFoodEntry,
  deleteFoodEntry,
  fetchDailyNutritionSummary,
  fetchEnergyProfile,
  fetchFoodEntries,
  saveEnergyProfile,
  updateDayCompletionStatus,
  updateFoodEntry,
} from '../services/nutritionService';
import { validateImageFileSync } from '../utils/imageValidation';
import {
  computeMacroDistribution,
  computeNutritionTotals,
  EMPTY_NUTRITION_TOTALS,
  getTodayDateKey,
  groupEntriesByMeal,
} from '../utils/nutritionModel';

export function NutritionProvider({ children }) {
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateKey());
  const [entries, setEntries] = useState([]);
  const [dailySummary, setDailySummary] = useState({
    totals: EMPTY_NUTRITION_TOTALS,
    entryCount: 0,
    dayComplete: false,
    containsEstimates: false,
    estimatedEntryCount: 0,
    labelDerivedEntryCount: 0,
    estimatedEnergyExpenditureKcal: null,
    estimatedEnergyBalanceKcal: null,
    warnings: [],
    meals: null,
  });
  const [energyProfile, setEnergyProfile] = useState(null);

  const [isLoadingDaily, setIsLoadingDaily] = useState(false);
  const [dailyError, setDailyError] = useState(null);
  const [nutritionRevision, setNutritionRevision] = useState(0);

  const [activeScanMode, setActiveScanMode] = useState(null); // null | 'meal' | 'packaged' | 'manual'
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState(null);
  const [scanPreview, setScanPreview] = useState(null);

  const [isSavingEntry, setIsSavingEntry] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [updatingEntryId, setUpdatingEntryId] = useState(null);
  const [deletingEntryId, setDeletingEntryId] = useState(null);
  const [isUpdatingDayComplete, setIsUpdatingDayComplete] = useState(false);
  const [logActionError, setLogActionError] = useState(null);

  const loadControllerRef = useRef(null);
  const loadSeqRef = useRef(0);
  const scanControllerRef = useRef(null);
  const scanSeqRef = useRef(0);
  const saveLockRef = useRef(false);

  const refreshDayData = useCallback(
    async (targetDate = selectedDate) => {
      const reqId = ++loadSeqRef.current;
      loadControllerRef.current?.abort();
      const controller = new AbortController();
      loadControllerRef.current = controller;

      setIsLoadingDaily(true);
      setDailyError(null);

      try {
        const [fetchedEntries, fetchedSummary] = await Promise.all([
          fetchFoodEntries({ date: targetDate, signal: controller.signal }),
          fetchDailyNutritionSummary(targetDate, { signal: controller.signal }),
        ]);

        if (reqId !== loadSeqRef.current || controller.signal.aborted) {
          return false;
        }

        setEntries(fetchedEntries);
        setDailySummary(fetchedSummary);
        return true;
      } catch (err) {
        if (err?.isAborted || reqId !== loadSeqRef.current || controller.signal.aborted) {
          return false;
        }
        setDailyError({
          code: err?.code || 'LOAD_ERROR',
          message: err?.message || 'Unable to load daily nutrition records from backend.',
          retryable: err?.retryable !== false,
        });
        return false;
      } finally {
        if (reqId === loadSeqRef.current && !controller.signal.aborted) {
          setIsLoadingDaily(false);
        }
      }
    },
    [selectedDate]
  );

  // Load daily entries/summary whenever selectedDate changes, and silently fetch energy profile on mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        refreshDayData(selectedDate);
      }
    });
    return () => {
      active = false;
    };
  }, [refreshDayData, selectedDate]);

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

  useEffect(() => {
    return () => {
      loadControllerRef.current?.abort();
      scanControllerRef.current?.abort();
    };
  }, []);

  const totals = useMemo(() => {
    if (dailySummary?.totals) {
      return dailySummary.totals;
    }
    return computeNutritionTotals(entries);
  }, [dailySummary, entries]);

  const entriesByMeal = useMemo(() => groupEntriesByMeal(entries), [entries]);
  const macroDistribution = useMemo(() => computeMacroDistribution(totals), [totals]);

  const openScanPanel = useCallback((mode) => {
    scanControllerRef.current?.abort();
    scanSeqRef.current += 1;
    setActiveScanMode(mode);
    setScanError(null);
    setScanPreview(null);
    setSaveError(null);
    setIsScanning(false);
    ensureNutritionSession().catch(() => {});
  }, []);

  const closeScanPanel = useCallback(() => {
    scanControllerRef.current?.abort();
    scanSeqRef.current += 1;
    setActiveScanMode(null);
    setScanError(null);
    setScanPreview(null);
    setSaveError(null);
    setIsScanning(false);
  }, []);

  const clearScanResult = useCallback(() => {
    setScanError(null);
    setScanPreview(null);
    setSaveError(null);
  }, []);

  const runMealScan = useCallback(async ({ imageFile } = {}) => {
    const fileCheck = validateImageFileSync(imageFile);
    if (!fileCheck.valid) {
      setScanError({
        code: 'INVALID_IMAGE',
        message: fileCheck.error,
        retryable: false,
        manualEntryAvailable: true,
      });
      return false;
    }

    const reqId = ++scanSeqRef.current;
    scanControllerRef.current?.abort();
    const controller = new AbortController();
    scanControllerRef.current = controller;

    setIsScanning(true);
    setScanError(null);
    setSaveError(null);
    setScanPreview(null);

    try {
      const result = await analyzeMealPhotograph(imageFile, {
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
        code: err?.code || 'SCAN_ERROR',
        message:
          err?.message || 'Unable to analyze meal photograph. Please try again or enter manually.',
        retryable: err?.retryable !== false,
        manualEntryAvailable: err?.manualEntryAvailable !== false,
      });
      return false;
    } finally {
      if (reqId === scanSeqRef.current && !controller.signal.aborted) {
        setIsScanning(false);
      }
    }
  }, []);

  const runPackagedScan = useCallback(async ({ imageFile } = {}) => {
    const fileCheck = validateImageFileSync(imageFile);
    if (!fileCheck.valid) {
      setScanError({
        code: 'INVALID_IMAGE',
        message: fileCheck.error,
        retryable: false,
        manualEntryAvailable: true,
      });
      return false;
    }

    const reqId = ++scanSeqRef.current;
    scanControllerRef.current?.abort();
    const controller = new AbortController();
    scanControllerRef.current = controller;

    setIsScanning(true);
    setScanError(null);
    setSaveError(null);
    setScanPreview(null);

    try {
      const result = await analyzePackagedLabelPhotograph(imageFile, {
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
          'Unable to extract nutritional information from this label photograph. Please try again or enter manually.',
        retryable: err?.retryable !== false,
        manualEntryAvailable: err?.manualEntryAvailable !== false,
      });
      return false;
    } finally {
      if (reqId === scanSeqRef.current && !controller.signal.aborted) {
        setIsScanning(false);
      }
    }
  }, []);

  const confirmMealItems = useCallback(
    async ({ items, scanId, mealCategory, idempotencyKeys = {} }) => {
      if (saveLockRef.current || !Array.isArray(items) || items.length === 0) {
        return { ok: false, confirmedIds: [] };
      }

      saveLockRef.current = true;
      setIsSavingEntry(true);
      setSaveError(null);

      const confirmedIds = [];

      try {
        for (const item of items) {
          if (item.alreadyConfirmed) {
            confirmedIds.push(item.localKey);
            continue;
          }

          await createFoodEntry(
            {
              scanId: item.isManualAdded ? null : scanId,
              sourceItemId: item.isManualAdded ? null : item.item_id,
              foodName: item.name,
              mealCategory: mealCategory || 'lunch',
              consumptionDate: selectedDate,
              consumedQuantity: item.quantity_value,
              consumedUnit: item.quantity_unit,
              nutritionBasis: 'per_portion',
              referenceQuantity: {
                value: Number(item.quantity_value),
                unit: item.quantity_unit,
              },
              referenceNutrients: item.nutrientsPayload,
              source: item.source,
              nutrientProvenance: item.nutrientProvenance,
              acknowledgeMissingNutrients: true,
            },
            { idempotencyKey: idempotencyKeys[item.localKey] }
          );

          confirmedIds.push(item.localKey);
        }

        setNutritionRevision((rev) => rev + 1);
        await refreshDayData(selectedDate);
        setScanPreview(null);
        setScanError(null);
        setActiveScanMode(null);
        return { ok: true, confirmedIds };
      } catch (err) {
        if (confirmedIds.length > 0) {
          setNutritionRevision((rev) => rev + 1);
          refreshDayData(selectedDate).catch(() => {});
        }
        const message = err?.message || 'Unable to save meal items to backend.';
        setSaveError(message);
        return { ok: false, confirmedIds, error: message };
      } finally {
        saveLockRef.current = false;
        setIsSavingEntry(false);
      }
    },
    [refreshDayData, selectedDate]
  );

  const confirmPackagedEntry = useCallback(
    async ({
      scanId,
      sourceItemId,
      productName,
      mealCategory,
      consumedQuantity,
      consumedUnit,
      nutritionBasis,
      referenceQuantity,
      referenceNutrients,
      servingSize,
      source,
      nutrientProvenance,
      idempotencyKey,
    }) => {
      if (saveLockRef.current) return { ok: false };

      saveLockRef.current = true;
      setIsSavingEntry(true);
      setSaveError(null);

      try {
        await createFoodEntry(
          {
            scanId,
            sourceItemId,
            foodName: productName,
            mealCategory: mealCategory || 'snacks',
            consumptionDate: selectedDate,
            consumedQuantity,
            consumedUnit,
            nutritionBasis,
            referenceQuantity,
            referenceNutrients,
            servingSize,
            source,
            nutrientProvenance,
            acknowledgeMissingNutrients: true,
          },
          { idempotencyKey }
        );

        setNutritionRevision((rev) => rev + 1);
        await refreshDayData(selectedDate);
        setScanPreview(null);
        setScanError(null);
        setActiveScanMode(null);
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Unable to save packaged food entry.';
        setSaveError(message);
        return { ok: false, error: message };
      } finally {
        saveLockRef.current = false;
        setIsSavingEntry(false);
      }
    },
    [refreshDayData, selectedDate]
  );

  const addManualEntry = useCallback(
    async ({
      foodName,
      mealCategory,
      consumedQuantity,
      consumedUnit,
      nutrients,
      idempotencyKey,
    }) => {
      if (saveLockRef.current) return { ok: false };

      saveLockRef.current = true;
      setIsSavingEntry(true);
      setSaveError(null);

      try {
        await createFoodEntry(
          {
            scanId: null,
            sourceItemId: null,
            foodName,
            mealCategory: mealCategory || 'lunch',
            consumptionDate: selectedDate,
            consumedQuantity,
            consumedUnit,
            nutritionBasis: 'per_portion',
            referenceQuantity: {
              value: Number(consumedQuantity),
              unit: consumedUnit,
            },
            referenceNutrients: nutrients,
            source: 'user_entered',
            acknowledgeMissingNutrients: true,
          },
          { idempotencyKey }
        );

        setNutritionRevision((rev) => rev + 1);
        await refreshDayData(selectedDate);
        setActiveScanMode(null);
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Unable to save manual food entry.';
        setSaveError(message);
        return { ok: false, error: message };
      } finally {
        saveLockRef.current = false;
        setIsSavingEntry(false);
      }
    },
    [refreshDayData, selectedDate]
  );

  const updateEntry = useCallback(
    async (entryId, patchPayload) => {
      setUpdatingEntryId(entryId);
      setLogActionError(null);

      try {
        await updateFoodEntry(entryId, patchPayload);
        setNutritionRevision((rev) => rev + 1);
        await refreshDayData(selectedDate);
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Unable to update food entry.';
        setLogActionError(message);
        return { ok: false, error: message };
      } finally {
        setUpdatingEntryId(null);
      }
    },
    [refreshDayData, selectedDate]
  );

  const removeEntry = useCallback(
    async (entryId) => {
      setDeletingEntryId(entryId);
      setLogActionError(null);

      try {
        await deleteFoodEntry(entryId);
        setNutritionRevision((rev) => rev + 1);
        await refreshDayData(selectedDate);
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Unable to delete food entry.';
        setLogActionError(message);
        return { ok: false, error: message };
      } finally {
        setDeletingEntryId(null);
      }
    },
    [refreshDayData, selectedDate]
  );

  const clearLog = useCallback(async () => {
    if (entries.length === 0) return true;
    setLogActionError(null);
    setIsLoadingDaily(true);

    try {
      for (const entry of entries) {
        await deleteFoodEntry(entry.entryId);
      }
      setNutritionRevision((rev) => rev + 1);
      await refreshDayData(selectedDate);
      return true;
    } catch (err) {
      setLogActionError(err?.message || 'Unable to clear all entries for this day.');
      await refreshDayData(selectedDate);
      return false;
    } finally {
      setIsLoadingDaily(false);
    }
  }, [entries, refreshDayData, selectedDate]);

  const toggleDayComplete = useCallback(async () => {
    setIsUpdatingDayComplete(true);
    setLogActionError(null);

    try {
      const nextComplete = await updateDayCompletionStatus(
        selectedDate,
        !dailySummary.dayComplete
      );
      setDailySummary((prev) => ({ ...prev, dayComplete: nextComplete }));
      setNutritionRevision((rev) => rev + 1);
      await refreshDayData(selectedDate);
      return true;
    } catch (err) {
      setLogActionError(err?.message || 'Unable to update day completion status.');
      return false;
    } finally {
      setIsUpdatingDayComplete(false);
    }
  }, [dailySummary.dayComplete, refreshDayData, selectedDate]);

  const updateEnergyProfile = useCallback(
    async (profile) => {
      const saved = await saveEnergyProfile(profile);
      setEnergyProfile(saved);
      await refreshDayData(selectedDate);
      return saved;
    },
    [refreshDayData, selectedDate]
  );

  const value = useMemo(
    () => ({
      selectedDate,
      setSelectedDate,
      entries,
      entriesByMeal,
      dailySummary,
      totals,
      macroDistribution,
      energyProfile,
      isLoadingDaily,
      dailyError,
      nutritionRevision,
      activeScanMode,
      isScanning,
      scanError,
      scanPreview,
      isSavingEntry,
      saveError,
      updatingEntryId,
      deletingEntryId,
      isUpdatingDayComplete,
      logActionError,
      openScanPanel,
      closeScanPanel,
      clearScanResult,
      refreshDayData,
      runMealScan,
      runPackagedScan,
      confirmMealItems,
      confirmPackagedEntry,
      addManualEntry,
      updateEntry,
      removeEntry,
      clearLog,
      toggleDayComplete,
      updateEnergyProfile,
    }),
    [
      selectedDate,
      entries,
      entriesByMeal,
      dailySummary,
      totals,
      macroDistribution,
      energyProfile,
      isLoadingDaily,
      dailyError,
      nutritionRevision,
      activeScanMode,
      isScanning,
      scanError,
      scanPreview,
      isSavingEntry,
      saveError,
      updatingEntryId,
      deletingEntryId,
      isUpdatingDayComplete,
      logActionError,
      openScanPanel,
      closeScanPanel,
      clearScanResult,
      refreshDayData,
      runMealScan,
      runPackagedScan,
      confirmMealItems,
      confirmPackagedEntry,
      addManualEntry,
      updateEntry,
      removeEntry,
      clearLog,
      toggleDayComplete,
      updateEnergyProfile,
    ]
  );

  return <NutritionContext.Provider value={value}>{children}</NutritionContext.Provider>;
}
