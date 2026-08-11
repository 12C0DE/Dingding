import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { useBoxingTimer } from '../context/BoxingTimerContext';
import { soundService } from '../utils/audio';
import { hapticsService } from '../utils/haptics';
import { SummaryModal } from '../components/SummaryModal';

interface TimerPageProps {
  onNavigateToSetup: () => void;
}

type Phase = 'PREPARE' | 'ROUND' | 'REST';

export const TimerPage: React.FC<TimerPageProps> = ({ onNavigateToSetup }) => {
  // Prevent screen dimming while in timer screen
  useKeepAwake();

  const { settings, saveWorkoutLog } = useBoxingTimer();

  const [currentRound, setCurrentRound] = useState(1);
  const [phase, setPhase] = useState<Phase>(settings.prepareDuration > 0 ? 'PREPARE' : 'ROUND');
  const [timeLeft, setTimeLeft] = useState(
    settings.prepareDuration > 0 ? settings.prepareDuration : settings.roundDuration
  );
  const [isRunning, setIsRunning] = useState(false);

  // Audio / Haptics state local override options
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled);
  const [hapticsEnabled, setHapticsEnabled] = useState(settings.hapticsEnabled);

  // Completed workout state for summary modal
  const [showSummary, setShowSummary] = useState(false);
  const [totalElapsedTime, setTotalElapsedTime] = useState(0);

  // Ref tracking for precision timestamp countdown
  const phaseEndTimeRef = useRef<number | null>(null);
  const warningFiredRef = useRef<boolean>(false);
  const prepareBeepRef = useRef<number | null>(null);

  // Reset timer state when entering or when settings change
  useEffect(() => {
    const initialPhase: Phase = settings.prepareDuration > 0 ? 'PREPARE' : 'ROUND';
    setPhase(initialPhase);
    setCurrentRound(1);
    setTimeLeft(initialPhase === 'PREPARE' ? settings.prepareDuration : settings.roundDuration);
    setIsRunning(false);
    setShowSummary(false);
    setTotalElapsedTime(0);
    warningFiredRef.current = false;
  }, [settings]);

  // Main Timer Loop using Date.now() for zero-drift accuracy
  useEffect(() => {
    if (!isRunning) {
      phaseEndTimeRef.current = null;
      return;
    }

    if (!phaseEndTimeRef.current) {
      phaseEndTimeRef.current = Date.now() + timeLeft * 1000;
    }

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((phaseEndTimeRef.current! - Date.now()) / 1000));
      setTimeLeft(remaining);
      setTotalElapsedTime((prev) => prev + 1);

      // Preparation Beeps (3, 2, 1)
      if (phase === 'PREPARE' && remaining <= 3 && remaining > 0 && prepareBeepRef.current !== remaining) {
        prepareBeepRef.current = remaining;
        if (soundEnabled) soundService.playBeepLow();
        if (hapticsEnabled) hapticsService.triggerBeep();
      }

      // 10-Second Warning Alert
      if (
        (phase === 'ROUND' || phase === 'REST') &&
        remaining <= settings.warningDuration &&
        remaining > 0 &&
        !warningFiredRef.current
      ) {
        warningFiredRef.current = true;
        if (soundEnabled) soundService.playWarningClack();
        if (hapticsEnabled) hapticsService.triggerWarning();
      }

      // Phase Complete
      if (remaining <= 0) {
        handlePhaseTransition();
      }
    }, 250);

    return () => clearInterval(interval);
  }, [isRunning, phase, currentRound, settings]);

  const handlePhaseTransition = () => {
    warningFiredRef.current = false;
    prepareBeepRef.current = null;

    if (phase === 'PREPARE') {
      // Transition to Round 1
      setPhase('ROUND');
      setTimeLeft(settings.roundDuration);
      phaseEndTimeRef.current = Date.now() + settings.roundDuration * 1000;

      if (soundEnabled) soundService.playDoubleBell();
      if (hapticsEnabled) hapticsService.triggerRoundStart();
    } else if (phase === 'ROUND') {
      if (currentRound >= settings.rounds) {
        // Workout Finished!
        setIsRunning(false);
        if (soundEnabled) soundService.playDoubleBell();
        if (hapticsEnabled) hapticsService.triggerComplete();

        saveWorkoutLog({
          roundsCompleted: settings.rounds,
          totalRounds: settings.rounds,
          totalDurationSeconds: totalElapsedTime + settings.roundDuration,
        });

        setShowSummary(true);
      } else {
        // Transition to Rest
        setPhase('REST');
        setTimeLeft(settings.restDuration);
        phaseEndTimeRef.current = Date.now() + settings.restDuration * 1000;

        if (soundEnabled) soundService.playBell();
        if (hapticsEnabled) hapticsService.triggerRestStart();
      }
    } else if (phase === 'REST') {
      // Transition to Next Round
      const nextRound = currentRound + 1;
      setCurrentRound(nextRound);
      setPhase('ROUND');
      setTimeLeft(settings.roundDuration);
      phaseEndTimeRef.current = Date.now() + settings.roundDuration * 1000;

      if (soundEnabled) soundService.playDoubleBell();
      if (hapticsEnabled) hapticsService.triggerRoundStart();
    }
  };

  const handleTogglePlayPause = () => {
    if (!isRunning) {
      phaseEndTimeRef.current = Date.now() + timeLeft * 1000;
      if (phase === 'ROUND' && soundEnabled) {
        soundService.playBell();
      }
    } else {
      phaseEndTimeRef.current = null;
    }
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    setIsRunning(false);
    warningFiredRef.current = false;
    prepareBeepRef.current = null;
    phaseEndTimeRef.current = null;
    const initialPhase: Phase = settings.prepareDuration > 0 ? 'PREPARE' : 'ROUND';
    setPhase(initialPhase);
    setCurrentRound(1);
    setTimeLeft(initialPhase === 'PREPARE' ? settings.prepareDuration : settings.roundDuration);
  };

  const handleSkipPhase = () => {
    warningFiredRef.current = false;
    handlePhaseTransition();
  };

  const handleBackToSetup = () => {
    if (isRunning) {
      Alert.alert('Pause & Exit Training?', 'Are you sure you want to stop your session?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Exit Workout',
          style: 'destructive',
          onPress: () => {
            setIsRunning(false);
            onNavigateToSetup();
          },
        },
      ]);
    } else {
      onNavigateToSetup();
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Determine current theme colors
  const isWarningActive =
    (phase === 'ROUND' || phase === 'REST') && timeLeft <= settings.warningDuration && timeLeft > 0;

  let themeBg = '#16162a';
  let cardBg = '#1a1a36';
  let accentColor = '#0984e3';
  let phaseLabel = 'GET READY';

  if (phase === 'PREPARE') {
    themeBg = '#0c2461';
    cardBg = '#1e3799';
    accentColor = '#48dbfb';
    phaseLabel = 'GET READY';
  } else if (isWarningActive) {
    themeBg = '#7f8c8d';
    cardBg = '#d35400';
    accentColor = '#f1c40f';
    phaseLabel = '⚠️ 10 SECONDS!';
  } else if (phase === 'ROUND') {
    themeBg = '#2c0b0e';
    cardBg = '#d63031';
    accentColor = '#ff7675';
    phaseLabel = `🥊 ROUND ${currentRound}`;
  } else if (phase === 'REST') {
    themeBg = '#062c24';
    cardBg = '#00b894';
    accentColor = '#55efc4';
    phaseLabel = '⏸️ REST BREAK';
  }

  // Calculate Progress Percentage
  const maxDuration =
    phase === 'PREPARE'
      ? settings.prepareDuration
      : phase === 'ROUND'
      ? settings.roundDuration
      : settings.restDuration;

  const progressPercentage = Math.min(100, Math.max(0, ((maxDuration - timeLeft) / maxDuration) * 100));

  return (
    <View style={[styles.container, { backgroundColor: themeBg }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBackToSetup}>
          <Text style={styles.backButtonText}>← Setup</Text>
        </TouchableOpacity>

        <View style={styles.headerRightControls}>
          <TouchableOpacity
            style={[styles.iconToggle, soundEnabled && styles.iconToggleActive]}
            onPress={() => setSoundEnabled(!soundEnabled)}
          >
            <Text style={styles.iconToggleText}>{soundEnabled ? '🔔' : '🔕'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconToggle, hapticsEnabled && styles.iconToggleActive]}
            onPress={() => setHapticsEnabled(!hapticsEnabled)}
          >
            <Text style={styles.iconToggleText}>{hapticsEnabled ? '📳' : '📴'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Round & Phase Information */}
      <View style={styles.phaseInfoContainer}>
        <Text style={styles.roundTrackerText}>
          Round {currentRound} of {settings.rounds}
        </Text>
        <Text style={[styles.phaseTitleText, { color: isWarningActive ? '#f1c40f' : '#fff' }]}>
          {phaseLabel}
        </Text>
      </View>

      {/* Giant Clock Circle */}
      <View style={styles.timerCenterSection}>
        <View style={[styles.timerCircle, { backgroundColor: cardBg }]}>
          <Text style={styles.clockText}>{formatTime(timeLeft)}</Text>
          {isWarningActive && <Text style={styles.warningSubText}>10s WARNING</Text>}
        </View>
      </View>

      {/* Phase Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBarBg}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${progressPercentage}%`,
                backgroundColor: accentColor,
              },
            ]}
          />
        </View>
      </View>

      {/* Main Control Action Bar */}
      <View style={styles.controlsBar}>
        <TouchableOpacity
          style={[styles.controlBtn, styles.resetBtn]}
          onPress={handleReset}
          activeOpacity={0.8}
        >
          <Text style={styles.controlBtnText}>↻ Reset</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlBtn, styles.mainPlayBtn, { backgroundColor: isRunning ? '#d63031' : '#00b894' }]}
          onPress={handleTogglePlayPause}
          activeOpacity={0.85}
        >
          <Text style={styles.mainPlayBtnText}>{isRunning ? '⏸ PAUSE' : '▶ START'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlBtn, styles.skipBtn]}
          onPress={handleSkipPhase}
          activeOpacity={0.8}
        >
          <Text style={styles.controlBtnText}>Skip ⏭</Text>
        </TouchableOpacity>
      </View>

      {/* Workout Complete Summary Modal */}
      <SummaryModal
        visible={showSummary}
        roundsCompleted={currentRound}
        totalRounds={settings.rounds}
        totalDurationSeconds={totalElapsedTime}
        onClose={() => {
          setShowSummary(false);
          onNavigateToSetup();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 50,
    paddingHorizontal: 20,
  },
  header: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  headerRightControls: {
    flexDirection: 'row',
    gap: 8,
  },
  iconToggle: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  iconToggleActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  iconToggleText: {
    fontSize: 18,
  },
  phaseInfoContainer: {
    alignItems: 'center',
    marginTop: 10,
  },
  roundTrackerText: {
    fontSize: 16,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  phaseTitleText: {
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 1,
  },
  timerCenterSection: {
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 10,
  },
  timerCircle: {
    width: 290,
    height: 290,
    borderRadius: 145,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 12,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  clockText: {
    fontSize: 82,
    fontWeight: '900',
    color: '#fff',
    fontVariant: ['tabular-nums'],
    letterSpacing: -2,
  },
  warningSubText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#f1c40f',
    marginTop: 4,
    letterSpacing: 1.5,
  },
  progressContainer: {
    width: '90%',
    marginVertical: 10,
  },
  progressBarBg: {
    height: 10,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  controlsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 10,
  },
  controlBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 16,
    minWidth: 85,
    alignItems: 'center',
  },
  controlBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  mainPlayBtn: {
    paddingVertical: 18,
    paddingHorizontal: 36,
    borderRadius: 20,
    minWidth: 150,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  mainPlayBtnText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1,
  },
  resetBtn: {},
  skipBtn: {},
});
