import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import type { BookGenre } from '@wger/core';
import { fonts, radius, spacing } from '../theme';

const HERO_MIN_HEIGHT = 272;
const HERO_PADDING = 22;
const PALETTE_TRANSITION_MS = 300;
const CONTENT_DELAY_MS = 150;
const CONTENT_REVEAL_MS = 200;
const CONTENT_RISE = 8;

interface GenreHeroProps {
  genre: BookGenre;
  /** Zero-based position of the genre in BOOK_GENRES. */
  index: number;
  total: number;
}

interface HeroContentProps {
  genre: BookGenre;
  counter: string;
  totalLabel: string;
  paletteProgress: SharedValue<number>;
  inkFrom: SharedValue<string>;
  inkTo: SharedValue<string>;
}

export function GenreHero({ genre, index, total }: GenreHeroProps) {
  const reducedMotion = useReducedMotion();
  const { palette } = genre;

  const paletteProgress = useSharedValue(1);
  const backgroundFrom = useSharedValue(palette.background);
  const backgroundTo = useSharedValue(palette.background);
  const inkFrom = useSharedValue(palette.ink);
  const inkTo = useSharedValue(palette.ink);
  const accentFrom = useSharedValue(palette.accent);
  const accentTo = useSharedValue(palette.accent);
  const previousPalette = useRef(palette);

  useEffect(() => {
    const from = previousPalette.current;
    if (
      from.background === palette.background &&
      from.ink === palette.ink &&
      from.accent === palette.accent
    ) {
      return;
    }
    previousPalette.current = palette;

    // Rewind first, then swap the color stops. At progress 0 the hero keeps
    // showing the outgoing palette, so the destination never flashes in early.
    paletteProgress.value = 0;
    backgroundFrom.value = from.background;
    backgroundTo.value = palette.background;
    inkFrom.value = from.ink;
    inkTo.value = palette.ink;
    accentFrom.value = from.accent;
    accentTo.value = palette.accent;

    if (reducedMotion) {
      paletteProgress.value = 1;
      return;
    }

    paletteProgress.value = withTiming(1, {
      duration: PALETTE_TRANSITION_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [
    accentFrom,
    accentTo,
    backgroundFrom,
    backgroundTo,
    inkFrom,
    inkTo,
    palette,
    paletteProgress,
    reducedMotion,
  ]);

  const backgroundStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      paletteProgress.value,
      [0, 1],
      [backgroundFrom.value, backgroundTo.value],
    ),
  }));

  const accentFillStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      paletteProgress.value,
      [0, 1],
      [accentFrom.value, accentTo.value],
    ),
  }));

  const accentBorderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      paletteProgress.value,
      [0, 1],
      [accentFrom.value, accentTo.value],
    ),
  }));

  return (
    <Animated.View style={[styles.hero, backgroundStyle]}>
      <Animated.View pointerEvents="none" style={[styles.ring, accentBorderStyle]} />
      <Animated.View pointerEvents="none" style={[styles.dot, accentFillStyle]} />
      <HeroContent
        key={genre.id}
        genre={genre}
        counter={String(index + 1).padStart(2, '0')}
        totalLabel={String(total).padStart(2, '0')}
        paletteProgress={paletteProgress}
        inkFrom={inkFrom}
        inkTo={inkTo}
      />
    </Animated.View>
  );
}

function HeroContent({
  genre,
  counter,
  totalLabel,
  paletteProgress,
  inkFrom,
  inkTo,
}: HeroContentProps) {
  const reducedMotion = useReducedMotion();
  // Starts hidden so the freshly mounted content never flashes on the old
  // palette. The key on HeroContent remounts this state for every genre.
  const reveal = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      reveal.value = 1;
      return;
    }
    reveal.value = 0;
    reveal.value = withDelay(
      CONTENT_DELAY_MS,
      withTiming(1, {
        duration: CONTENT_REVEAL_MS,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [reducedMotion, reveal]);

  const contentStyle = useAnimatedStyle(() => ({
    opacity: reveal.value,
    transform: [
      { translateY: interpolate(reveal.value, [0, 1], [CONTENT_RISE, 0]) },
    ],
  }));

  const inkStyle = useAnimatedStyle(() => ({
    color: interpolateColor(paletteProgress.value, [0, 1], [
      inkFrom.value,
      inkTo.value,
    ]),
  }));

  return (
    <Animated.View style={[styles.content, contentStyle]}>
      <View style={styles.eyebrowRow}>
        <View style={[styles.eyebrowRule, { backgroundColor: genre.palette.accent }]} />
        <Animated.Text style={[styles.eyebrow, inkStyle]} numberOfLines={1}>
          {`Жанр · ${counter} / ${totalLabel}`}
        </Animated.Text>
      </View>
      <View style={styles.titleBlock}>
        <Animated.Text
          style={[styles.title, inkStyle]}
          numberOfLines={2}
          accessibilityRole="header"
        >
          {genre.label}
        </Animated.Text>
        <Animated.Text style={[styles.blurb, inkStyle]} numberOfLines={2}>
          {genre.blurb}
        </Animated.Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hero: {
    minHeight: HERO_MIN_HEIGHT,
    marginHorizontal: spacing.lg,
    paddingHorizontal: HERO_PADDING,
    paddingVertical: HERO_PADDING,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  ring: {
    position: 'absolute',
    top: -98,
    right: -62,
    width: 208,
    height: 208,
    borderRadius: 104,
    borderWidth: 1.5,
    opacity: 0.6,
  },
  dot: {
    position: 'absolute',
    top: 24,
    right: 24,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    opacity: 0.9,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyebrowRule: {
    width: 20,
    height: 2.5,
    borderRadius: 2,
  },
  eyebrow: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  titleBlock: {
    gap: 8,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 41,
    lineHeight: 45,
    fontWeight: '500',
  },
  blurb: {
    maxWidth: 290,
    fontSize: 13.5,
    lineHeight: 19.5,
    opacity: 0.78,
  },
});
