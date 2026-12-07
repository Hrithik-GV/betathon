import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NutritionContext } from '../hooks/useNutrition';
import {
  MOCK_SAMPLE_DAY_LOG,
  simulateMockMealScan,
  simulateMockPackagedScan,
} from '../services/mockNutritionService';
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
    setActiveScanMode(mode);
    setScanError(null);
    setScanPreview(null);
    setIsScanning(false);
  }, []);

  const closeScanPanel = useCallback(() => {
    scanControllerRef.current?.abort();
    setActiveScanMode(null);
    setScanError(null);
    setScanPreview(null);
    setIsScanning(false);
  }, []);

  const runMealScan = useCallback(async ({ presetId, fileName } = {}) => {
    scanControllerRef.current?.abort();
    const controller = new AbortController();
    scanControllerRef.current = controller;

    setIsScanning(true);
    setScanError(null);
    setScanPreview(null);

    try {
      const result = await simulateMockMealScan({
        presetId,
        fileName,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setScanPreview(result);
      }
    } catch (err) {
      if (err?.name !== 'AbortError' && !controller.signal.aborted) {
        setScanError('Unable to complete meal scan preview. Please try again.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsScanning(false);
      }
    }
  }, []);

  const runPackagedScan = useCallback(async ({ presetId, barcode, fileName } = {}) => {
    scanControllerRef.current?.abort();
    const controller = new AbortController();
    scanControllerRef.current = controller;

    setIsScanning(true);
    setScanError(null);
    setScanPreview(null);

    try {
      const result = await simulateMockPackagedScan({
        presetId,
        barcode,
        fileName,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setScanPreview(result);
      }
    } catch (err) {
      if (err?.name !== 'AbortError' && !controller.signal.aborted) {
        setScanError('Unable to complete packaged food scan preview. Please try again.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsScanning(false);
      }
    }
  }, []);

  const confirmScanEntry = useCallback(
    (mealCategory, servings = 1) => {
      if (!scanPreview) return;
      const safeServings = Number(servings) > 0 ? Number(servings) : 1;
      const newEntry = {
        ...scanPreview,
        entryId: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mealCategory: mealCategory || scanPreview.suggestedMeal || 'snacks',
        servings: safeServings,
        loggedAt: new Date().toISOString(),
      };
      setEntries((prev) => [...prev, newEntry]);
      setScanPreview(null);
      setActiveScanMode(null);
    },
    [scanPreview]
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
      runMealScan,
      runPackagedScan,
      confirmScanEntry,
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
      runMealScan,
      runPackagedScan,
      confirmScanEntry,
      removeEntry,
      clearLog,
      loadSampleMockLog,
    ]
  );

  return <NutritionContext.Provider value={value}>{children}</NutritionContext.Provider>;
}
