import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { SimulationContext } from '../hooks/useSimulation';
import { checkBackendHealth, fetchBackendAnalysis } from '../services/analysisService';
import { DEFAULT_HABITS, HABIT_PRESETS } from '../utilities/habitPresets';
import { evaluateOrganPhysiology } from '../utilities/organModel';

export function SimulationProvider({ children }) {
  const [habits, setHabits] = useState(DEFAULT_HABITS);
  const [activePresetId, setActivePresetId] = useState('baseline');
  const [selectedOrganId, setSelectedOrganId] = useState('heart');
  const [cameraView, setCameraView] = useState('anterior'); // 'anterior' | 'lateral' | 'focused'
  const [backendConnected, setBackendConnected] = useState(false);
  const [backendOverride, setBackendOverride] = useState(null);
  const [analysisSource, setAnalysisSource] = useState('local-engine');
  const [isSyncingBackend, setIsSyncingBackend] = useState(false);

  const debouncedHabits = useDebouncedValue(habits, 320);

  // Instantaneous local physiological computation
  const localAnalysis = useMemo(() => evaluateOrganPhysiology(habits), [habits]);

  // Manual or initial probe for Member 2's FastAPI service
  const probeBackend = useCallback(async () => {
    const online = await checkBackendHealth();
    setBackendConnected(online);
    if (!online) {
      setBackendOverride(null);
      setAnalysisSource('local-engine');
    }
    return online;
  }, []);

  useEffect(() => {
    let active = true;
    checkBackendHealth().then((online) => {
      if (!active) return;
      setBackendConnected(online);
      if (!online) {
        setBackendOverride(null);
        setAnalysisSource('local-engine');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync with FastAPI only when backend is verified reachable
  useEffect(() => {
    if (!backendConnected) return;

    const controller = new AbortController();

    async function syncAnalysis() {
      setIsSyncingBackend(true);
      try {
        const { data, source } = await fetchBackendAnalysis(debouncedHabits, controller.signal);
        if (controller.signal.aborted) return;
        if (source === 'fastapi-ai') {
          setBackendOverride(data);
          setAnalysisSource('fastapi-ai');
        } else {
          setBackendOverride(null);
          setAnalysisSource('local-engine');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSyncingBackend(false);
        }
      }
    }

    syncAnalysis();

    return () => controller.abort();
  }, [backendConnected, debouncedHabits]);

  const analysis = backendOverride || localAnalysis;
  const selectedOrgan = analysis.organs[selectedOrganId] || analysis.organList[0];

  const updateHabit = useCallback((key, value) => {
    setActivePresetId(null);
    setHabits((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const applyPreset = useCallback((presetId) => {
    const preset = HABIT_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setHabits({ ...preset.habits });
  }, []);

  const applyRecommendationPatch = useCallback((patch) => {
    if (!patch) return;
    setActivePresetId(null);
    setHabits((prev) => ({
      ...prev,
      ...patch,
    }));
  }, []);

  const resetHabits = useCallback(() => {
    setActivePresetId('baseline');
    setHabits({ ...DEFAULT_HABITS });
  }, []);

  const selectOrgan = useCallback((organId, focusCamera = false) => {
    setSelectedOrganId(organId);
    if (focusCamera) {
      setCameraView('focused');
    }
  }, []);

  const value = useMemo(
    () => ({
      habits,
      activePresetId,
      selectedOrganId,
      selectedOrgan,
      analysis,
      analysisSource,
      backendConnected,
      isSyncingBackend,
      cameraView,
      setCameraView,
      setSelectedOrganId: selectOrgan,
      updateHabit,
      applyPreset,
      applyRecommendationPatch,
      resetHabits,
      probeBackend,
    }),
    [
      habits,
      activePresetId,
      selectedOrganId,
      selectedOrgan,
      analysis,
      analysisSource,
      backendConnected,
      isSyncingBackend,
      cameraView,
      selectOrgan,
      updateHabit,
      applyPreset,
      applyRecommendationPatch,
      resetHabits,
      probeBackend,
    ]
  );

  return <SimulationContext.Provider value={value}>{children}</SimulationContext.Provider>;
}
