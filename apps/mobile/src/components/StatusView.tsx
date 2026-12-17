import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing } from '../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface StatusViewProps {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  icon: IconName;
}

export function StatusView({
  title,
  message,
  actionLabel,
  onAction,
  icon,
}: StatusViewProps) {
  return (
    <View style={styles.card}>
      <View style={styles.iconRing}>
        <Ionicons name={icon} size={26} color={colors.forest} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed ? styles.pressed : null]}
        >
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CFC6B4',
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  iconRing: {
    width: 56,
    height: 56,
    marginBottom: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    backgroundColor: colors.paper,
  },
  title: {
    marginBottom: 6,
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 26,
    textAlign: 'center',
    color: colors.ink,
  },
  message: {
    maxWidth: 320,
    marginBottom: 4,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.muted,
  },
  button: {
    marginTop: spacing.sm,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
  },
  buttonText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.surface,
  },
  pressed: {
    opacity: 0.72,
  },
});
