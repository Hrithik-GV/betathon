import { useIsFocused } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Native Expo Speech narration controller synchronized with BODYVERSE
 * analysis explanations and camera focus.
 */
export function useVoiceNarration({ text, onBeforeSpeak }) {
  const isFocused = useIsFocused();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speechError, setSpeechError] = useState(null);

  const activeSessionRef = useRef(0);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  const stop = useCallback(async () => {
    activeSessionRef.current += 1;
    setIsSpeaking(false);
    try {
      await Speech.stop();
    } catch {
      // Ignore stop errors if TTS engine was already idle
    }
  }, []);

  const speakText = useCallback(
    async (targetText, { ignoreMute = false } = {}) => {
      const cleaned = typeof targetText === 'string' ? targetText.trim() : '';
      if (!cleaned) return;
      if (isMutedRef.current && !ignoreMute) return;

      setSpeechError(null);
      const sessionId = ++activeSessionRef.current;

      try {
        await Speech.stop();
      } catch {
        // Ignore
      }

      if (typeof onBeforeSpeak === 'function') {
        onBeforeSpeak();
      }

      setIsSpeaking(true);
      Speech.speak(cleaned, {
        language: 'en-US',
        pitch: 1.0,
        rate: 0.96,
        volume: isMutedRef.current ? 0.0 : 1.0,
        onStart: () => {
          if (activeSessionRef.current === sessionId) {
            setIsSpeaking(true);
          }
        },
        onDone: () => {
          if (activeSessionRef.current === sessionId) {
            setIsSpeaking(false);
          }
        },
        onStopped: () => {
          if (activeSessionRef.current === sessionId) {
            setIsSpeaking(false);
          }
        },
        onError: () => {
          if (activeSessionRef.current === sessionId) {
            setIsSpeaking(false);
            setSpeechError('Text-to-speech unavailable on this device.');
          }
        },
      });
    },
    [onBeforeSpeak]
  );

  const play = useCallback(() => {
    if (isMutedRef.current) {
      setIsMuted(false);
      isMutedRef.current = false;
    }
    return speakText(text, { ignoreMute: true });
  }, [speakText, text]);

  const replay = useCallback(() => {
    if (isMutedRef.current) {
      setIsMuted(false);
      isMutedRef.current = false;
    }
    return speakText(text, { ignoreMute: true });
  }, [speakText, text]);

  const toggleMute = useCallback(async () => {
    const nextMuted = !isMutedRef.current;
    setIsMuted(nextMuted);
    isMutedRef.current = nextMuted;
    if (nextMuted) {
      await stop();
    }
  }, [stop]);

  // Stop speech when screen loses focus, app backgrounds, or component unmounts
  useEffect(() => {
    if (!isFocused) {
      stop();
    }
  }, [isFocused, stop]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        stop();
      }
    });
    return () => {
      sub.remove();
      stop();
    };
  }, [stop]);

  return {
    isSpeaking,
    isMuted,
    speechError,
    play,
    stop,
    replay,
    toggleMute,
  };
}
