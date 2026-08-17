import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Switch,
  Modal,
  FlatList,
} from 'react-native';
import { useBoxingTimer, PRESET_ROUTINES, PresetRoutine, WorkoutLog } from '../context/BoxingTimerContext';
import { soundService } from '../utils/audio';
import { hapticsService } from '../utils/haptics';
import { styles } from './SetupPage.styles';

interface SetupPageProps {
  onNavigateToTimer: () => void;
}

export const SetupPage: React.FC<SetupPageProps> = ({ onNavigateToTimer }) => {
  const { settings, updateSettings, applyPreset, workoutHistory, clearHistory } = useBoxingTimer();

  const [rounds, setRounds] = useState(settings.rounds);
  const [roundDuration, setRoundDuration] = useState(settings.roundDuration);
  const [restDuration, setRestDuration] = useState(settings.restDuration);
  const [prepareDuration, setPrepareDuration] = useState(settings.prepareDuration);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled);
  const [hapticsEnabled, setHapticsEnabled] = useState(settings.hapticsEnabled);

  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [now, setNow] = useState(new Date());

  // Keep settings state in sync with context
  useEffect(() => {
    setRounds(settings.rounds);
    setRoundDuration(settings.roundDuration);
    setRestDuration(settings.restDuration);
    setPrepareDuration(settings.prepareDuration);
    setSoundEnabled(settings.soundEnabled);
    setHapticsEnabled(settings.hapticsEnabled);
  }, [settings]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const totalWorkoutSeconds =
    prepareDuration +
    rounds * roundDuration +
    Math.max(0, rounds - 1) * restDuration;

  const projectedFinish = new Date(now.getTime() + totalWorkoutSeconds * 1000);
  const projectedStr = projectedFinish.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  const handleStartTimer = () => {
    updateSettings({
      rounds: Math.max(1, rounds),
      roundDuration: Math.max(5, roundDuration),
      restDuration: Math.max(0, restDuration),
      prepareDuration: Math.max(0, prepareDuration),
      soundEnabled,
      hapticsEnabled,
    });
    if (soundEnabled) {
      soundService.playBeepHigh().catch(() => { });
    }
    onNavigateToTimer();
  };

  const handleApplyPreset = (preset: PresetRoutine) => {
    applyPreset(preset);
    if (soundEnabled) soundService.playBeepLow();
    if (hapticsEnabled) hapticsService.triggerBeep();
  };

  const formatMinSec = (totalSeconds: number): string => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    if (mins === 0) return `${secs}s`;
    if (secs === 0) return `${mins}m`;
    return `${mins}m ${secs}s`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.logoTitle}>Round 12</Text>
          <TouchableOpacity
            style={styles.historyButton}
            onPress={() => setShowHistoryModal(true)}
          >
            <Text style={styles.historyButtonText}>📜 History ({workoutHistory.length})</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Preset Routines */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>QUICK PRESETS</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetsScrollView}>
            {PRESET_ROUTINES.map((preset) => {
              const isSelected =
                rounds === preset.settings.rounds &&
                roundDuration === preset.settings.roundDuration &&
                restDuration === preset.settings.restDuration;

              return (
                <TouchableOpacity
                  key={preset.id}
                  style={[styles.presetCard, isSelected && styles.presetCardSelected]}
                  onPress={() => handleApplyPreset(preset)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.presetName, isSelected && styles.presetNameSelected]}>
                    {preset.name}
                  </Text>
                  <Text style={styles.presetDesc}>{preset.description}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Configuration Controls */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>WORKOUT CONFIGURATION</Text>

          {/* Rounds Stepper */}
          <View style={styles.controlRow}>
            <View>
              <Text style={styles.controlLabel}>Rounds</Text>
              <Text style={styles.controlValueDetail}>{rounds} Total Rounds</Text>
            </View>
            <View style={styles.stepperContainer}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setRounds(Math.max(1, rounds - 1))}
              >
                <Text style={styles.stepperBtnText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.stepperValue}>{rounds}</Text>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setRounds(Math.min(50, rounds + 1))}
              >
                <Text style={styles.stepperBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Round Duration Stepper */}
          <View style={styles.controlRow}>
            <View>
              <Text style={styles.controlLabel}>Round Duration</Text>
              <Text style={styles.controlValueDetail}>{formatMinSec(roundDuration)} per round</Text>
            </View>
            <View style={styles.stepperContainer}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setRoundDuration(Math.max(5, roundDuration - 15))}
              >
                <Text style={styles.stepperBtnText}>-15s</Text>
              </TouchableOpacity>
              <Text style={styles.stepperValue}>{formatMinSec(roundDuration)}</Text>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setRoundDuration(roundDuration + 15)}
              >
                <Text style={styles.stepperBtnText}>+15s</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Rest Duration Stepper */}
          <View style={styles.controlRow}>
            <View>
              <Text style={styles.controlLabel}>Rest Duration</Text>
              <Text style={styles.controlValueDetail}>{formatMinSec(restDuration)} rest break</Text>
            </View>
            <View style={styles.stepperContainer}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setRestDuration(Math.max(0, restDuration - 5))}
              >
                <Text style={styles.stepperBtnText}>-5s</Text>
              </TouchableOpacity>
              <Text style={styles.stepperValue}>{formatMinSec(restDuration)}</Text>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setRestDuration(restDuration + 5)}
              >
                <Text style={styles.stepperBtnText}>+5s</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Prepare Duration Stepper */}
          <View style={styles.controlRow}>
            <View>
              <Text style={styles.controlLabel}>Prepare Countdown</Text>
              <Text style={styles.controlValueDetail}>{prepareDuration}s warmup</Text>
            </View>
            <View style={styles.stepperContainer}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setPrepareDuration(Math.max(0, prepareDuration - 5))}
              >
                <Text style={styles.stepperBtnText}>-5s</Text>
              </TouchableOpacity>
              <Text style={styles.stepperValue}>{prepareDuration}s</Text>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setPrepareDuration(prepareDuration + 5)}
              >
                <Text style={styles.stepperBtnText}>+5s</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Audio & Haptic Options */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>SETTINGS & SOUNDS</Text>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>🔔 Sound Effects</Text>
            <Switch
              value={soundEnabled}
              onValueChange={setSoundEnabled}
              trackColor={{ false: '#333', true: '#e94560' }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>📳 Haptic Vibration</Text>
            <Switch
              value={hapticsEnabled}
              onValueChange={setHapticsEnabled}
              trackColor={{ false: '#333', true: '#e94560' }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Workout Time</Text>
            <Text style={styles.summaryTimeText}>{formatMinSec(totalWorkoutSeconds)}</Text>
          </View>
          <Text style={styles.summaryProjected}>Projected Finish: {projectedStr}</Text>
        </View>

        {/* Start Training Button */}
        <TouchableOpacity style={styles.startButton} onPress={handleStartTimer} activeOpacity={0.85}>
          <Text style={styles.startButtonText}>START TRAINING</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* History Modal */}
      <Modal visible={showHistoryModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Workout History 📜</Text>
              <TouchableOpacity onPress={() => setShowHistoryModal(false)}>
                <Text style={styles.modalCloseText}>✕ Close</Text>
              </TouchableOpacity>
            </View>

            {workoutHistory.length === 0 ? (
              <View style={styles.emptyHistory}>
                <Text style={styles.emptyHistoryText}>No completed workouts recorded yet.</Text>
                <Text style={styles.emptyHistorySub}>Finish a training session to log your history!</Text>
              </View>
            ) : (
              <FlatList
                data={workoutHistory}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <View style={styles.historyCard}>
                    <View>
                      <Text style={styles.historyDate}>
                        {new Date(item.timestamp).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </Text>
                      <Text style={styles.historyRounds}>
                        {item.roundsCompleted} of {item.totalRounds} Rounds
                      </Text>
                    </View>
                    <Text style={styles.historyTime}>{formatMinSec(item.totalDurationSeconds)}</Text>
                  </View>
                )}
              />
            )}

            {workoutHistory.length > 0 && (
              <TouchableOpacity style={styles.clearButton} onPress={clearHistory}>
                <Text style={styles.clearButtonText}>Clear History</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};
