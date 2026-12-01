import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SystemId,
  parseViewVoiceCommand,
  parseVoiceCommand,
  shouldAutoRestartRecognition,
} from '../utils/themeState';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

export function useVoiceSystemSwitch(
  onSelectSystem: (systemId: SystemId) => void,
  onSelectViewMode?: (mode: 'chart' | 'focus') => void
) {
  const [isListening, setIsListening] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string>('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const lastErrorRef = useRef<string | null>(null);
  const userPausedRef = useRef<boolean>(false);
  const onSelectSystemRef = useRef(onSelectSystem);
  const onSelectViewModeRef = useRef(onSelectViewMode);

  useEffect(() => {
    onSelectSystemRef.current = onSelectSystem;
  }, [onSelectSystem]);

  useEffect(() => {
    onSelectViewModeRef.current = onSelectViewMode;
  }, [onSelectViewMode]);

  useEffect(() => {
    userPausedRef.current = userPaused;
  }, [userPaused]);

  const clearRestartTimer = () => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  };

  const stopRecognition = useCallback(() => {
    clearRestartTimer();
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      rec.onend = null;
      rec.onerror = null;
      rec.onresult = null;
      try {
        rec.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    }
    setIsListening(false);
  }, []);

  const startRecognition = useCallback(() => {
    if (userPausedRef.current || recognitionRef.current) {
      return;
    }

    const win = window as SpeechRecognitionWindow;
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechCtor) {
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = 'tr-TR';
      recognition.continuous = true;
      recognition.interimResults = true;
      lastErrorRef.current = null;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let combined = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result && result[0]) {
            combined += ` ${result[0].transcript}`;
          }
        }
        const trimmed = combined.trim();
        if (!trimmed) {
          return;
        }
        const detectedSystem = parseVoiceCommand(trimmed);
        if (detectedSystem) {
          onSelectSystemRef.current(detectedSystem);
          setVoiceNote(detectedSystem === '1' ? 'Grafik' : 'Sistem 2');
        }
        const detectedView = parseViewVoiceCommand(trimmed);
        if (detectedView && onSelectViewModeRef.current) {
          onSelectViewModeRef.current(detectedView);
          setVoiceNote(detectedView === 'focus' ? 'Ana Sayfa' : 'Grafik');
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        lastErrorRef.current = event.error;
        const policy = shouldAutoRestartRecognition(
          event.error,
          userPausedRef.current
        );
        if (!policy.shouldRestart) {
          if (policy.statusMessage) {
            setVoiceNote(policy.statusMessage);
          }
          stopRecognition();
        }
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
        const policy = shouldAutoRestartRecognition(
          lastErrorRef.current,
          userPausedRef.current
        );
        if (policy.statusMessage !== null) {
          setVoiceNote(policy.statusMessage);
        }
        if (policy.shouldRestart) {
          clearRestartTimer();
          restartTimerRef.current = window.setTimeout(() => {
            restartTimerRef.current = null;
            startRecognition();
          }, policy.delayMs);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      setVoiceNote('7/24 Dinleniyor');
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
    }
  }, [stopRecognition]);

  useEffect(() => {
    startRecognition();

    const resumeIfNeeded = () => {
      if (!userPausedRef.current && !recognitionRef.current) {
        startRecognition();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        resumeIfNeeded();
      }
    };

    window.addEventListener('pointerdown', resumeIfNeeded, { passive: true });
    window.addEventListener('keydown', resumeIfNeeded, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerdown', resumeIfNeeded);
      window.removeEventListener('keydown', resumeIfNeeded);
      document.removeEventListener('visibilitychange', handleVisibility);
      userPausedRef.current = true;
      stopRecognition();
    };
  }, [startRecognition, stopRecognition]);

  const toggleVoiceRecognition = useCallback(() => {
    const win = window as SpeechRecognitionWindow;
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechCtor) {
      setVoiceNote('Sesli komut desteklenmiyor');
      return;
    }

    if (!userPaused && (isListening || recognitionRef.current)) {
      userPausedRef.current = true;
      setUserPaused(true);
      setVoiceNote('');
      stopRecognition();
    } else {
      userPausedRef.current = false;
      setUserPaused(false);
      lastErrorRef.current = null;
      startRecognition();
    }
  }, [isListening, startRecognition, stopRecognition, userPaused]);

  return {
    isListening,
    userPaused,
    voiceNote,
    toggleVoiceRecognition,
  };
}
