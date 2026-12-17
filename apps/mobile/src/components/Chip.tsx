import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '../theme';

interface ChipProps {
  label: string;
  active?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}

export function Chip({
  label,
  active = false,
  onPress,
  accessibilityLabel,
}: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        active ? styles.chipActive : null,
        pressed ? styles.chipPressed : null,
      ]}
    >
      <Text style={[styles.label, active ? styles.labelActive : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  chipActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipPressed: {
    opacity: 0.72,
  },
  label: {
    fontSize: 12.5,
    color: colors.ink,
  },
  labelActive: {
    color: colors.surface,
  },
});
