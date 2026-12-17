import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { BOOK_GENRES, type BookGenre } from '@wger/core';
import { colors, fonts, radius, spacing } from '../theme';

const PRESSED_SCALE = 0.95;
const PRESS_IN_SPRING = { damping: 18, stiffness: 260, mass: 0.5 };
const PRESS_OUT_SPRING = { damping: 16, stiffness: 220, mass: 0.5 };

interface GenreRailProps {
  selectedId: string;
  onSelect: (genreId: string) => void;
}

export function GenreRail({ selectedId, onSelect }: GenreRailProps) {
  const reducedMotion = useReducedMotion();

  return (
    <ScrollView
      horizontal
      decelerationRate="fast"
      showsHorizontalScrollIndicator={false}
      style={styles.rail}
      contentContainerStyle={styles.content}
    >
      {BOOK_GENRES.map((genre, index) => (
        <GenrePill
          key={genre.id}
          genre={genre}
          number={String(index + 1).padStart(2, '0')}
          selected={genre.id === selectedId}
          reducedMotion={reducedMotion}
          onSelect={onSelect}
        />
      ))}
    </ScrollView>
  );
}

interface GenrePillProps {
  genre: BookGenre;
  number: string;
  selected: boolean;
  reducedMotion: boolean;
  onSelect: (genreId: string) => void;
}

function GenrePill({
  genre,
  number,
  selected,
  reducedMotion,
  onSelect,
}: GenrePillProps) {
  const scale = useSharedValue(1);
  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (reducedMotion) return;
    scale.value = withSpring(PRESSED_SCALE, PRESS_IN_SPRING);
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    scale.value = withSpring(1, PRESS_OUT_SPRING);
  };

  const { palette } = genre;
  const backgroundColor = selected ? palette.background : colors.surface;
  const borderColor = selected ? palette.background : colors.line;
  const numberColor = selected ? palette.ink : colors.muted;
  const labelColor = selected ? palette.ink : colors.ink;
  const dotColor = selected ? palette.accent : colors.line;

  return (
    <Animated.View style={scaleStyle}>
      <Pressable
        onPress={() => onSelect(genre.id)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={`Жанр: ${genre.label}`}
        accessibilityState={{ selected }}
        style={({ pressed }) => [
          styles.pill,
          { backgroundColor, borderColor },
          pressed ? styles.pressed : null,
        ]}
      >
        <Text style={[styles.number, { color: numberColor }]}>{number}</Text>
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <Text
          style={[styles.label, { color: labelColor }]}
          numberOfLines={1}
        >
          {genre.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  rail: {
    marginTop: 12,
  },
  content: {
    gap: 8,
    paddingHorizontal: spacing.lg,
  },
  pill: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  pressed: {
    opacity: 0.85,
  },
  number: {
    fontSize: 9.5,
    lineHeight: 12,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  label: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '500',
  },
});
