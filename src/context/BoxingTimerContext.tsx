import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TimerSettings {
  rounds: number;
  roundDuration: number;   // in seconds
  restDuration: number;    // in seconds
  prepareDuration: number; // in seconds (Warmup/Get Ready)
  warningDuration: number; // in seconds (10s Warning)
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

export interface PresetRoutine {
  id: string;
  name: string;
  description: string;
  settings: TimerSettings;
}

export const PRESET_ROUTINES: PresetRoutine[] = [
  {
    id: 'pro_boxing',
    name: 'Pro Boxing',
    description: '12 Rounds × 3 min work, 1 min rest',
    settings: {
      rounds: 12,
      roundDuration: 180,
      restDuration: 60,
      prepareDuration: 10,
      warningDuration: 10,
      soundEnabled: true,
      hapticsEnabled: true,
    },
  },
  {
    id: 'amateur_boxing',
    name: 'Amateur Boxing',
    description: '3 Rounds × 3 min work, 1 min rest',
    settings: {
      rounds: 3,
      roundDuration: 180,
      restDuration: 60,
      prepareDuration: 10,
      warningDuration: 10,
      soundEnabled: true,
      hapticsEnabled: true,
    },
  },
  {
    id: 'youth_women',
    name: 'Sparring / 2-Min',
    description: '10 Rounds × 2 min work, 1 min rest',
    settings: {
      rounds: 10,
      roundDuration: 120,
      restDuration: 60,
      prepareDuration: 10,
      warningDuration: 10,
      soundEnabled: true,
      hapticsEnabled: true,
    },
  },
  {
    id: 'tabata',
    name: 'Tabata / HIIT',
    description: '8 Rounds × 20s work, 10s rest',
    settings: {
      rounds: 8,
      roundDuration: 20,
      restDuration: 10,
      prepareDuration: 5,
      warningDuration: 3,
      soundEnabled: true,
      hapticsEnabled: true,
    },
  },
];

export interface WorkoutLog {
  id: string;
  timestamp: string;
  roundsCompleted: number;
  totalRounds: number;
  totalDurationSeconds: number;
  presetName?: string;
}

interface BoxingTimerContextType {
  settings: TimerSettings;
  updateSettings: (newSettings: Partial<TimerSettings>) => void;
  applyPreset: (preset: PresetRoutine) => void;
  workoutHistory: WorkoutLog[];
  saveWorkoutLog: (log: Omit<WorkoutLog, 'id' | 'timestamp'>) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const SETTINGS_KEY = '@dingding_timer_settings';
const HISTORY_KEY = '@dingding_workout_history';

const DEFAULT_SETTINGS: TimerSettings = {
  rounds: 3,
  roundDuration: 180,
  restDuration: 60,
  prepareDuration: 10,
  warningDuration: 10,
  soundEnabled: true,
  hapticsEnabled: true,
};

const BoxingTimerContext = createContext<BoxingTimerContextType | undefined>(undefined);

export const BoxingTimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettingsState] = useState<TimerSettings>(DEFAULT_SETTINGS);
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutLog[]>([]);

  // Load persisted settings & history on launch
  useEffect(() => {
    (async () => {
      try {
        const savedSettings = await AsyncStorage.getItem(SETTINGS_KEY);
        if (savedSettings) {
          setSettingsState((prev) => ({ ...prev, ...JSON.parse(savedSettings) }));
        }
        const savedHistory = await AsyncStorage.getItem(HISTORY_KEY);
        if (savedHistory) {
          setWorkoutHistory(JSON.parse(savedHistory));
        }
      } catch (err) {
        console.warn('Failed to load persisted data:', err);
      }
    })();
  }, []);

  const updateSettings = useCallback((newSettings: Partial<TimerSettings>) => {
    setSettingsState((prev) => {
      const updated = { ...prev, ...newSettings };
      AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const applyPreset = useCallback((preset: PresetRoutine) => {
    setSettingsState(preset.settings);
    AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(preset.settings)).catch(() => {});
  }, []);

  const saveWorkoutLog = useCallback(async (logData: Omit<WorkoutLog, 'id' | 'timestamp'>) => {
    const newLog: WorkoutLog = {
      ...logData,
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
    };
    setWorkoutHistory((prev) => {
      const updated = [newLog, ...prev].slice(0, 50); // Keep last 50
      AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const clearHistory = useCallback(async () => {
    setWorkoutHistory([]);
    await AsyncStorage.removeItem(HISTORY_KEY).catch(() => {});
  }, []);

  return (
    <BoxingTimerContext.Provider
      value={{
        settings,
        updateSettings,
        applyPreset,
        workoutHistory,
        saveWorkoutLog,
        clearHistory,
      }}
    >
      {children}
    </BoxingTimerContext.Provider>
  );
};

export const useBoxingTimer = () => {
  const context = useContext(BoxingTimerContext);
  if (!context) {
    throw new Error('useBoxingTimer must be used within BoxingTimerProvider');
  }
  return context;
};
