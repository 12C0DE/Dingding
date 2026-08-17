import React from 'react';
import { View, Text, Modal, TouchableOpacity } from 'react-native';
import { styles } from './SummaryModal.styles';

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
