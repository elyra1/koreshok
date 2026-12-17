import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';
import type { BookGenre } from '@wger/core';
import { colors, fonts, spacing } from '../theme';

const STICKY_HEADER_HEIGHT = 54;
const REVEAL_DISTANCE = 28;
const REVEAL_OFFSET = -8;

interface GenreStickyHeaderProps {
  genre: BookGenre;
  /** Zero-based position of the active genre in BOOK_GENRES. */
  index: number;
  scrollY: SharedValue<number>;
  threshold: SharedValue<number>;
  onPress: () => void;
}

export function GenreStickyHeader({
  genre,
  index,
  scrollY,
  threshold,
  onPress,
}: GenreStickyHeaderProps) {
  const reducedMotion = useReducedMotion();
  const [shown, setShown] = useState(false);

  useAnimatedReaction(
    () => scrollY.value > threshold.value,
    (active, previous) => {
      if (active !== previous) {
        runOnJS(setShown)(active);
      }
    },
    [scrollY, threshold],
  );

  const containerStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return {
        opacity: scrollY.value > threshold.value ? 1 : 0,
        transform: [{ translateY: 0 }],
      };
    }

    const appear = interpolate(
      scrollY.value,
      [threshold.value, threshold.value + REVEAL_DISTANCE],
      [0, 1],
      Extrapolation.CLAMP,
    );

    return {
      opacity: appear,
      transform: [
        { translateY: interpolate(appear, [0, 1], [REVEAL_OFFSET, 0]) },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents={shown ? 'box-none' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[styles.container, containerStyle]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Наверх к выбору жанра"
        style={({ pressed }) => [styles.button, pressed ? styles.pressed : null]}
      >
        <View style={[styles.badge, { backgroundColor: genre.palette.background }]}>
          <Text
            style={[styles.badgeText, { color: genre.palette.ink }]}
            maxFontSizeMultiplier={1.3}
          >
            {String(index + 1).padStart(2, '0')}
          </Text>
        </View>
        <View style={styles.titles}>
          <Text style={styles.eyebrow} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            Жанр
          </Text>
          <Text style={styles.title} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {genre.label}
          </Text>
        </View>
        <Ionicons name="chevron-up" size={17} color={colors.muted} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    height: STICKY_HEADER_HEIGHT,
    backgroundColor: colors.paper,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.lg,
  },
  pressed: {
    opacity: 0.7,
  },
  badge: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  badgeText: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  titles: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  eyebrow: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.forest,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 18,
    lineHeight: 21,
    fontWeight: '500',
    color: colors.ink,
  },
});
