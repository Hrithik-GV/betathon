import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LifestyleContext } from '../hooks/useLifestyle';
import { analyzeLifestyleInputs, checkBackendHealth } from '../services/analysisService';
import { DEFAULT_LIFESTYLE_INPUTS, HABIT_PRESETS } from '../utilities/habitPresets';
import { LIFESTYLE_BOUNDS, validateLifestyleInputs } from '../utilities/lifestyleValidation';
import { buildEducationalAnalysis } from '../utilities/organModel';

export function LifestyleProvider({ children }) {
  const [habits, setHabits] = useState(DEFAULT_LIFESTYLE_INPUTS);
  const [draftNumbers, setDraftNumbers] = useState({});
  const [activePresetId, setActivePresetId] = useState('baseline');

  // Overview mode when selectedOrganId is null
  const [selectedOrganId, setSelectedOrganId] = useState(null);
  const [cameraView, setCameraView] = useState('anterior'); // 'anterior' | 'lateral' | 'focused'
  const [visualizationMode, setVisualizationMode] = useState('impact'); // 'impact' | 'anatomical'

  const [analysis, setAnalysis] = useState(() => ({
    ...buildEducationalAnalysis(DEFAULT_LIFESTYLE_INPUTS),
    analyzedAt: new Date().toISOString(),
  }));
  const [analysisSource, setAnalysisSource] = useState('mock-demo');
  const [backendConnected, setBackendConnected] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [hasPendingChanges, setHasPendingChanges] = useState(false);

  const activeRequestRef = useRef(null);

  const validation = useMemo(
    () => validateLifestyleInputs(habits, draftNumbers),
    [habits, draftNumbers]
  );

  const probeBackend = useCallback(async () => {
    const online = await checkBackendHealth();
    setBackendConnected(online);
    return online;
  }, []);

  useEffect(() => {
    let active = true;
    checkBackendHealth().then((online) => {
      if (active) setBackendConnected(online);
    });
    return () => {
      active = false;
      activeRequestRef.current?.abort();
    };
  }, []);

  const runAnalysis = useCallback(
    async (targetHabits = habits, { immediateMock = false } = {}) => {
      const check = validateLifestyleInputs(targetHabits, {});
      if (!check.isValid) {
        setAnalysisError('Resolve highlighted input validation errors before analyzing.');
        return false;
      }

      activeRequestRef.current?.abort();
      const controller = new AbortController();
      activeRequestRef.current = controller;

      setIsAnalyzing(true);
      setAnalysisError(null);

      try {
        const { data, source } = await analyzeLifestyleInputs(targetHabits, {
          preferBackend: backendConnected,
          signal: controller.signal,
          immediateMock,
        });

        if (controller.signal.aborted) return false;

        setAnalysis(data);
        setAnalysisSource(source);
        setHasPendingChanges(false);
        return true;
      } catch (error) {
        if (error?.name === 'AbortError' || error?.code === 'ERR_CANCELED') {
          return false;
        }
        setAnalysisError(
          'Unable to complete lifestyle analysis. Check your inputs or retry.'
        );
        return false;
      } finally {
        if (!controller.signal.aborted) {
          setIsAnalyzing(false);
        }
      }
    },
    [backendConnected, habits]
  );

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
      if (raw !== '' && Number.isFinite(parsed) && rule && parsed >= rule.min && parsed <= rule.max) {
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

  const applyRecommendationPatch = useCallback(
    (patch) => {
      if (!patch) return;
      const nextHabits = { ...habits, ...patch };
      setActivePresetId(null);
      setDraftNumbers({});
      setAnalysisError(null);
      setHabits(nextHabits);
      runAnalysis(nextHabits, { immediateMock: false });
    },
    [habits, runAnalysis]
  );

  const resetLifestyle = useCallback(() => {
    activeRequestRef.current?.abort();
    const defaults = { ...DEFAULT_LIFESTYLE_INPUTS };
    setActivePresetId('baseline');
    setDraftNumbers({});
    setHabits(defaults);
    setAnalysisError(null);
    setIsAnalyzing(false);
    setHasPendingChanges(false);
    setAnalysis({
      ...buildEducationalAnalysis(defaults),
      analyzedAt: new Date().toISOString(),
    });
    setAnalysisSource('mock-demo');
  }, []);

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

  const selectedOrgan = selectedOrganId ? analysis.organs[selectedOrganId] || null : null;

  const value = useMemo(
    () => ({
      habits,
      draftNumbers,
      validation,
      activePresetId,
      selectedOrganId,
      selectedOrgan,
      analysis,
      analysisSource,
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
      applyRecommendationPatch,
      resetLifestyle,
      analyzeLifestyle: () => runAnalysis(habits),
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
      analysisSource,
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
      applyRecommendationPatch,
      resetLifestyle,
      runAnalysis,
      clearAnalysisError,
      probeBackend,
    ]
  );

  return <LifestyleContext.Provider value={value}>{children}</LifestyleContext.Provider>;
}
