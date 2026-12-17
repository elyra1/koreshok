import { Ionicons } from '@expo/vector-icons';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { formatAuthors, formatYear, type BookSummary } from '@wger/core';
import { colors, fonts, shadow } from '../theme';
import { BookCover } from './BookCover';

interface BookCardProps {
  book: BookSummary;
  favorite: boolean;
  onPress: () => void;
  onToggleFavorite: () => void;
  style?: StyleProp<ViewStyle>;
}

export function BookCard({
  book,
  favorite,
  onPress,
  onToggleFavorite,
  style,
}: BookCardProps) {
  const authors = formatAuthors(book.authors);

  return (
    <View style={[styles.card, style]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${book.title}. ${authors}`}
        style={styles.main}
      >
        {({ pressed }) => (
          <>
            {/* The shadow lives on the cover only; no card shell, border or elevation. */}
            <View style={styles.coverWrap}>
              <BookCover book={book} variant="card" />
            </View>
            {/* Pressed feedback stays off the elevated cover to avoid Android layer glitches. */}
            <View style={[styles.body, pressed ? styles.bodyPressed : null]}>
              <Text style={styles.title} numberOfLines={2}>
                {book.title}
              </Text>
              <Text style={styles.authors} numberOfLines={2}>
                {authors}
              </Text>
              <Text style={styles.year}>{formatYear(book.year)}</Text>
            </View>
          </>
        )}
      </Pressable>
      <Pressable
        onPress={onToggleFavorite}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={favorite ? 'Убрать из избранного' : 'Добавить в избранное'}
        accessibilityState={{ selected: favorite }}
        style={({ pressed }) => [styles.heart, pressed ? styles.heartPressed : null]}
      >
        <Ionicons
          name={favorite ? 'heart' : 'heart-outline'}
          size={20}
          color={favorite ? colors.coral : colors.ink}
        />
      </Pressable>
    </View>
  );
}

// Keep in sync with BookCardSkeleton and the catalog grid spacing.
export const BOOK_CARD_ROW_GAP = 20;

const styles = StyleSheet.create({
  card: {
    position: 'relative',
    minWidth: 0,
    marginBottom: BOOK_CARD_ROW_GAP,
  },
  main: {
    width: '100%',
  },
  coverWrap: {
    marginBottom: 12,
    borderRadius: 4,
    backgroundColor: colors.paper2,
    ...shadow.card,
  },
  body: {
    gap: 4,
    paddingHorizontal: 2,
  },
  bodyPressed: {
    opacity: 0.7,
  },
  title: {
    minHeight: 40,
    fontFamily: fonts.display,
    fontSize: 17,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.ink,
  },
  authors: {
    minHeight: 34,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.muted,
  },
  year: {
    marginTop: 4,
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  heart: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 2,
    elevation: 4,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  heartPressed: {
    backgroundColor: colors.paper2,
  },
});
