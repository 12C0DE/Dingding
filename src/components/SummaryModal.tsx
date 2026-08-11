import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';

interface SummaryModalProps {
  visible: boolean;
  roundsCompleted: number;
  totalRounds: number;
  totalDurationSeconds: number;
  onClose: () => void;
}

export const SummaryModal: React.FC<SummaryModalProps> = ({
  visible,
  roundsCompleted,
  totalRounds,
  totalDurationSeconds,
  onClose,
}) => {
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  // Rough estimation: ~11 calories per minute of boxing workout
  const estimatedCalories = Math.round((totalDurationSeconds / 60) * 11);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.emoji}>🏆 🥊</Text>
          <Text style={styles.title}>WORKOUT COMPLETE!</Text>
          <Text style={styles.subtitle}>Great effort in the ring today!</Text>

          <View style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{roundsCompleted} / {totalRounds}</Text>
              <Text style={styles.statLabel}>Rounds Completed</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statValue}>{formatTime(totalDurationSeconds)}</Text>
              <Text style={styles.statLabel}>Total Time</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statValue}>~{estimatedCalories} kcal</Text>
              <Text style={styles.statLabel}>Est. Calories</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.button} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.buttonText}>Finish & Return</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#16213e',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e94560',
    shadowColor: '#e94560',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  emoji: {
    fontSize: 54,
    marginBottom: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1.5,
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#a0a5b5',
    marginBottom: 24,
    textAlign: 'center',
  },
  statsContainer: {
    width: '100%',
    marginBottom: 28,
    gap: 12,
  },
  statBox: {
    backgroundColor: '#0f3460',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#e94560',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#c5cae9',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  button: {
    width: '100%',
    backgroundColor: '#e94560',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
