import { useIsFocused } from '@react-navigation/native';
import { Pedometer } from 'expo-sensors';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

const STEPS_PER_ACTIVE_MINUTE = 100;

/**
 * Optional Expo Sensors Pedometer hook.
 * Requests motion/activity permission strictly on user opt-in, stops watching
 * when inactive/backgrounded, degrades gracefully if denied/unavailable,
 * and converts steps into an educational active-minutes estimate compatible
 * with the existing FastAPI exercise_minutes (0..1440 int) field.
 */
export function useStepCounter() {
  const isFocused = useIsFocused();
  const [status, setStatus] = useState('idle'); // 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable' | 'error'
  const [steps, setSteps] = useState(0);
  const [statusNote, setStatusNote] = useState(null);

  const subscriptionRef = useRef(null);
  const baseStepsRef = useRef(0);

  const stopWatching = useCallback(() => {
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
    }
  }, []);

  const startWatching = useCallback(async () => {
    stopWatching();
    setStatus('requesting');
    setStatusNote(null);

    try {
      const available = await Pedometer.isAvailableAsync();
      if (!available) {
        setStatus('unavailable');
        setStatusNote('Step sensor is unavailable on this device. Use the slider above.');
        return false;
      }

      const currentPerm = await Pedometer.getPermissionsAsync();
      let granted = currentPerm.granted;
      if (!granted) {
        const requested = await Pedometer.requestPermissionsAsync();
        granted = requested.granted;
      }

      if (!granted) {
        setStatus('denied');
        setStatusNote('Motion permission denied. Manual Physical Activity entry remains active.');
        return false;
      }

      baseStepsRef.current = 0;

      if (Platform.OS === 'ios') {
        try {
          const end = new Date();
          const start = new Date();
          start.setHours(0, 0, 0, 0);
          const result = await Pedometer.getStepCountAsync(start, end);
          baseStepsRef.current = result?.steps || 0;
          setSteps(baseStepsRef.current);
        } catch {
          baseStepsRef.current = 0;
        }
      }

      subscriptionRef.current = Pedometer.watchStepCount((result) => {
        setSteps(baseStepsRef.current + (result?.steps || 0));
      });

      setStatus('active');
      setStatusNote(
        Platform.OS === 'ios'
          ? 'Tracking today’s steps (educational estimate).'
          : 'Tracking foreground session steps (educational estimate).'
      );
      return true;
    } catch {
      setStatus('error');
      setStatusNote('Unable to access step counter. Use manual Physical Activity entry.');
      return false;
    }
  }, [stopWatching]);

  const disable = useCallback(() => {
    stopWatching();
    setStatus('idle');
    setSteps(0);
    setStatusNote(null);
  }, [stopWatching]);

  // Pause sensor subscription when screen loses focus or app goes to background
  useEffect(() => {
    if (!isFocused && status === 'active') {
      stopWatching();
      setStatus('idle');
    }
  }, [isFocused, status, stopWatching]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        stopWatching();
      }
    });
    return () => {
      sub.remove();
      stopWatching();
    };
  }, [stopWatching]);

  const estimatedMinutes = Math.min(1440, Math.round(steps / STEPS_PER_ACTIVE_MINUTE));

  return {
    status,
    steps,
    estimatedMinutes,
    statusNote,
    enable: startWatching,
    disable,
  };
}
