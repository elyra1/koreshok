import { StyleSheet, View } from 'react-native';
import { BOOK_CARD_COLUMN_GAP } from '../lib/layout';
import { spacing } from '../theme';
import { BOOK_CARD_ROW_GAP } from './BookCard';
import { Skeleton } from './Skeleton';

interface BookCardSkeletonProps {
  width: number;
}

function BookCardSkeleton({ width }: BookCardSkeletonProps) {
  return (
    <View style={[styles.card, { width }]}>
      <Skeleton style={styles.cover} />
      <View style={styles.body}>
        <Skeleton style={styles.title} />
        <Skeleton style={styles.authors} />
        <Skeleton style={styles.year} />
      </View>
    </View>
  );
}

interface BookGridSkeletonProps {
  cardWidth: number;
  count?: number;
  columnGap?: number;
}

export function BookGridSkeleton({
  cardWidth,
  count = 6,
  columnGap = BOOK_CARD_COLUMN_GAP,
}: BookGridSkeletonProps) {
  return (
    <View
      style={[styles.grid, { columnGap }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: count }).map((_, index) => (
        <BookCardSkeleton key={index} width={cardWidth} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    paddingTop: 2,
  },
  card: {
    minWidth: 0,
    marginBottom: BOOK_CARD_ROW_GAP,
  },
  cover: {
    width: '100%',
    aspectRatio: 2 / 3,
    marginBottom: 12,
    borderRadius: 4,
  },
  body: {
    gap: 4,
    paddingHorizontal: 2,
  },
  title: {
    width: '88%',
    height: 40,
    borderRadius: 8,
  },
  authors: {
    width: '62%',
    height: 34,
    borderRadius: 6,
  },
  year: {
    width: '28%',
    height: 14,
    marginTop: 4,
    borderRadius: 5,
  },
});
