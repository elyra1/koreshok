import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme';

export function LoadMoreFooter({
  hasMore,
  loadingMore,
  onPress,
}: {
  hasMore: boolean;
  loadingMore: boolean;
  onPress: () => void;
}) {
  if (hasMore) {
    return (
      <View style={styles.footer}>
        <Pressable
          onPress={onPress}
          disabled={loadingMore}
          accessibilityRole="button"
          accessibilityState={{ disabled: loadingMore, busy: loadingMore }}
          style={({ pressed }) => [styles.moreButton, pressed ? styles.pressed : null]}
        >
          <Text style={styles.moreButtonText}>
            {loadingMore ? 'Загружаем…' : 'Показать ещё'}
          </Text>
        </Pressable>
      </View>
    );
  }

  return <Text style={styles.endText}>Вы дошли до конца списка</Text>;
}

const styles = StyleSheet.create({
  footer: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  moreButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
  },
  moreButtonText: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.surface,
  },
  pressed: {
    opacity: 0.72,
  },
  endText: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    fontSize: 11.5,
    lineHeight: 16,
    textAlign: 'center',
    color: colors.muted,
  },
});
