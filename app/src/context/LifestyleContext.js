import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { LifestyleContext } from '../hooks/useLifestyle';
import { useNutrition } from '../hooks/useNutrition';
import {
  checkBackendHealth,
  fetchBackendLifestyleAnalysis,
} from '../services/analysisService';
import { runMockLifestyleAnalysis } from '../services/mockAnalysisService';
import { DEFAULT_LIFESTYLE_INPUTS, HABIT_PRESETS } from '../utils/habitPresets';
import {
  LIFESTYLE_BOUNDS,
  validateLifestyleInputs,
} from '../utils/lifestyleValidation';

export function LifestyleProvider({ children }) {
  const { selectedDate, nutritionRevision } = useNutrition();
  const [habits, setHabits] = useState(DEFAULT_LIFESTYLE_INPUTS);
  const [draftNumbers, setDraftNumbers] = useState({});
  const [activePresetId, setActivePresetId] = useState('baseline');

  const [selectedOrganId, setSelectedOrganId] = useState(null);
  const [cameraView, setCameraView] = useState('anterior');
  const [visualizationMode, setVisualizationMode] = useState('impact');

  const [analysis, setAnalysis] = useState(null);
  const [dataMode, setDataMode] = useState('demo');
  const [backendConnected, setBackendConnected] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [hasPendingChanges, setHasPendingChanges] = useState(false);

  const requestSeqRef = useRef(0);
  const activeControllerRef = useRef(null);
  const isAnalyzingRef = useRef(false);
  const lastSubmittedSignatureRef = useRef(null);
  const lastSyncedNutritionRef = useRef({ date: selectedDate, revision: nutritionRevision });

  const validation = useMemo(
    () => validateLifestyleInputs(habits, draftNumbers),
    [habits, draftNumbers]
  );

  const executeDemoAnalysis = useCallback(async (targetHabits, { immediate = false } = {}) => {
    const reqId = ++requestSeqRef.current;
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;

    if (!immediate) {
      isAnalyzingRef.current = true;
      setIsAnalyzing(true);
    }
    setAnalysisError(null);

    try {
      const demoResult = await runMockLifestyleAnalysis(targetHabits, {
        signal: controller.signal,
        immediate,
      });

      if (reqId !== requestSeqRef.current || controller.signal.aborted) {
        return false;
      }

      setAnalysis(demoResult);
      setDataMode('demo');
      setHasPendingChanges(false);
      return true;
    } catch (err) {
      if (err?.name === 'AbortError') return false;
      if (reqId === requestSeqRef.current) {
        setAnalysisError('Unable to run local demo simulation.');
      }
      return false;
    } finally {
      if (reqId === requestSeqRef.current && !immediate) {
        isAnalyzingRef.current = false;
        setIsAnalyzing(false);
      }
    }
  }, []);

  const executeBackendAnalysis = useCallback(
    async (targetHabits, { force = false } = {}) => {
      const check = validateLifestyleInputs(targetHabits, {});
      if (!check.isValid) {
        setAnalysisError('Resolve highlighted input validation errors before analyzing.');
        return false;
      }

      const signature = JSON.stringify({
        ...targetHabits,
        selectedDate,
        nutritionRevision,
      });

      if (isAnalyzingRef.current && lastSubmittedSignatureRef.current === signature && !force) {
        return false;
      }

      if (
        !force &&
        !isAnalyzingRef.current &&
        dataMode === 'backend' &&
        !hasPendingChanges &&
        !analysisError &&
        lastSubmittedSignatureRef.current === signature
      ) {
        return false;
      }

      const reqId = ++requestSeqRef.current;
      activeControllerRef.current?.abort();
      const controller = new AbortController();
      activeControllerRef.current = controller;

      lastSubmittedSignatureRef.current = signature;
      isAnalyzingRef.current = true;
      setIsAnalyzing(true);
      setAnalysisError(null);

      try {
        const result = await fetchBackendLifestyleAnalysis(targetHabits, {
          nutritionDate: selectedDate,
          signal: controller.signal,
        });

        if (reqId !== requestSeqRef.current || controller.signal.aborted) {
          return false;
        }

        setBackendConnected(true);
        setAnalysis(result);
        setDataMode('backend');
        setHasPendingChanges(false);
        return true;
      } catch (error) {
        if (error?.isAborted || reqId !== requestSeqRef.current) {
          return false;
        }

        if (error?.code === 'NETWORK_ERROR' || error?.code === 'TIMEOUT') {
          setBackendConnected(false);
        }
        setAnalysisError(error?.message || 'Backend analysis request failed.');
        return false;
      } finally {
        if (reqId === requestSeqRef.current) {
          isAnalyzingRef.current = false;
          setIsAnalyzing(false);
        }
      }
    },
    [analysisError, dataMode, hasPendingChanges, nutritionRevision, selectedDate]
  );

  // Initial health check & startup analysis
  useEffect(() => {
    let mounted = true;
    const healthController = new AbortController();

    async function initialize() {
      const healthy = await checkBackendHealth(healthController.signal);
      if (!mounted) return;

      setBackendConnected(healthy);

      if (healthy) {
        const ok = await executeBackendAnalysis(DEFAULT_LIFESTYLE_INPUTS, { force: true });
        if (!ok && mounted) {
          await executeDemoAnalysis(DEFAULT_LIFESTYLE_INPUTS, { immediate: true });
        }
      } else {
        await executeDemoAnalysis(DEFAULT_LIFESTYLE_INPUTS, { immediate: true });
      }
    }

    initialize();

    return () => {
      mounted = false;
      healthController.abort();
      activeControllerRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Automatically re-run digital twin simulation when confirmed nutrition changes or log date switches
  useEffect(() => {
    const prev = lastSyncedNutritionRef.current;
    if (prev.date === selectedDate && prev.revision === nutritionRevision) {
      return;
    }
    lastSyncedNutritionRef.current = { date: selectedDate, revision: nutritionRevision };

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (backendConnected && validation.isValid) {
        executeBackendAnalysis(habits, { force: true });
      } else {
        setHasPendingChanges(true);
      }
    });

    return () => {
      active = false;
    };
  }, [backendConnected, executeBackendAnalysis, habits, nutritionRevision, selectedDate, validation.isValid]);

  // Re-probe backend health when returning app to foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkBackendHealth()
          .then((healthy) => setBackendConnected(healthy))
          .catch(() => {});
      }
    });
    return () => sub.remove();
  }, []);

  const probeBackend = useCallback(async () => {
    const healthy = await checkBackendHealth();
    setBackendConnected(healthy);
    if (healthy) {
      await executeBackendAnalysis(habits, { force: true });
    } else {
      setAnalysisError(
        'FastAPI backend is not reachable. Start the backend server or continue in Demo Mode.'
      );
    }
    return healthy;
  }, [executeBackendAnalysis, habits]);

  const analyzeLifestyle = useCallback(
    async ({ forceBackendRetry = false } = {}) => {
      if (isAnalyzingRef.current) return false;

      const check = validateLifestyleInputs(habits, draftNumbers);
      if (!check.isValid) {
        setAnalysisError('Resolve highlighted input validation errors before analyzing.');
        return false;
      }

      if (backendConnected || forceBackendRetry) {
        return executeBackendAnalysis(habits, { force: forceBackendRetry });
      }

      const healthy = await checkBackendHealth();
      setBackendConnected(healthy);

      if (healthy) {
        return executeBackendAnalysis(habits, { force: true });
      }

      return executeDemoAnalysis(habits, { immediate: false });
    },
    [backendConnected, draftNumbers, executeBackendAnalysis, executeDemoAnalysis, habits]
  );

  const switchToDemoMode = useCallback(() => {
    setAnalysisError(null);
    return executeDemoAnalysis(habits, { immediate: false });
  }, [executeDemoAnalysis, habits]);

  const updateHabit = useCallback((key, value) => {
    setActivePresetId(null);
    setAnalysisError(null);
    setDraftNumbers((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, key)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setHabits((prev) => ({
      ...prev,
      [key]: value,
    }));
    setHasPendingChanges(true);
  }, []);

  const updateNumericDraft = useCallback((key, rawString) => {
    setActivePresetId(null);
    setAnalysisError(null);
    setDraftNumbers((prev) => ({
      ...prev,
      [key]: rawString,
    }));

    const parsed = Number(rawString);
    const rule = LIFESTYLE_BOUNDS[key];
    if (
      rawString !== '' &&
      Number.isFinite(parsed) &&
      rule &&
      (!rule.isInteger || Number.isInteger(parsed)) &&
      parsed >= rule.min &&
      parsed <= rule.max
    ) {
      setHabits((prev) => ({
        ...prev,
        [key]: parsed,
      }));
    }
    setHasPendingChanges(true);
  }, []);

  const commitNumericDraft = useCallback((key) => {
    setDraftNumbers((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, key)) return prev;
      const raw = prev[key];
      const parsed = Number(raw);
      const rule = LIFESTYLE_BOUNDS[key];
      if (
        raw !== '' &&
        Number.isFinite(parsed) &&
        rule &&
        (!rule.isInteger || Number.isInteger(parsed)) &&
        parsed >= rule.min &&
        parsed <= rule.max
      ) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return prev;
    });
  }, []);

  const applyPreset = useCallback((presetId) => {
    const preset = HABIT_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setDraftNumbers({});
    setAnalysisError(null);
    setHabits({ ...preset.habits });
    setHasPendingChanges(true);
  }, []);

  const resetLifestyle = useCallback(() => {
    activeControllerRef.current?.abort();
    isAnalyzingRef.current = false;
    lastSubmittedSignatureRef.current = null;
    const defaults = { ...DEFAULT_LIFESTYLE_INPUTS };
    setActivePresetId('baseline');
    setDraftNumbers({});
    setHabits(defaults);
    setAnalysisError(null);
    setIsAnalyzing(false);
    setHasPendingChanges(false);

    if (backendConnected) {
      executeBackendAnalysis(defaults, { force: true });
    } else {
      executeDemoAnalysis(defaults, { immediate: true });
    }
  }, [backendConnected, executeBackendAnalysis, executeDemoAnalysis]);

  const clearAnalysisError = useCallback(() => {
    setAnalysisError(null);
  }, []);

  const selectOrgan = useCallback((organId, focusCamera = false) => {
    setSelectedOrganId(organId);
    if (organId && focusCamera) {
      setCameraView('focused');
    } else if (!organId) {
      setCameraView('anterior');
    }
  }, []);

  const clearSelectedOrgan = useCallback(() => {
    setSelectedOrganId(null);
    setCameraView('anterior');
  }, []);

  const selectedOrgan =
    selectedOrganId && analysis?.organs ? analysis.organs[selectedOrganId] || null : null;

  const value = useMemo(
    () => ({
      habits,
      draftNumbers,
      validation,
      activePresetId,
      selectedOrganId,
      selectedOrgan,
      analysis,
      dataMode,
      backendConnected,
      isAnalyzing,
      analysisError,
      hasPendingChanges,
      cameraView,
      visualizationMode,
      setCameraView,
      setVisualizationMode,
      setSelectedOrganId: selectOrgan,
      clearSelectedOrgan,
      updateHabit,
      updateNumericDraft,
      commitNumericDraft,
      applyPreset,
      resetLifestyle,
      analyzeLifestyle,
      retryBackendAnalysis: () => analyzeLifestyle({ forceBackendRetry: true }),
      switchToDemoMode,
      clearAnalysisError,
      probeBackend,
    }),
    [
      habits,
      draftNumbers,
      validation,
      activePresetId,
      selectedOrganId,
      selectedOrgan,
      analysis,
      dataMode,
      backendConnected,
      isAnalyzing,
      analysisError,
      hasPendingChanges,
      cameraView,
      visualizationMode,
      selectOrgan,
      clearSelectedOrgan,
      updateHabit,
      updateNumericDraft,
      commitNumericDraft,
      applyPreset,
      resetLifestyle,
      analyzeLifestyle,
      switchToDemoMode,
      clearAnalysisError,
      probeBackend,
    ]
  );

  return <LifestyleContext.Provider value={value}>{children}</LifestyleContext.Provider>;
}
