import { useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type FlatList,
  type LayoutChangeEvent,
  type ListRenderItemInfo,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import {
  BOOK_GENRES,
  type BookSummary,
  genreById,
  useBookSearch,
  useFavorites,
} from '@wger/core';
import { BookCard } from '../../src/components/BookCard';
import { BookGridSkeleton } from '../../src/components/BookCardSkeleton';
import { FadeInView } from '../../src/components/FadeInView';
import { GenreHero } from '../../src/components/GenreHero';
import { GenreRail } from '../../src/components/GenreRail';
import { GenreStickyHeader } from '../../src/components/GenreStickyHeader';
import { LoadMoreFooter } from '../../src/components/LoadMoreFooter';
import { StatusView } from '../../src/components/StatusView';
import { errorMessage } from '../../src/lib/errorMessage';
import { BOOK_CARD_COLUMN_GAP, bookCardWidth } from '../../src/lib/layout';
import { mobileStorage } from '../../src/lib/storage';
import { colors, fonts, spacing } from '../../src/theme';

// The header is measured before the sticky bar is allowed to appear. Until
// then the threshold sits far below the content so the bar stays hidden.
const STICKY_THRESHOLD_FALLBACK = 4000;
const DEFAULT_GENRE = BOOK_GENRES[0];

const keyExtractor = (item: BookSummary) => item.id;

export default function GenresScreen() {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = bookCardWidth(windowWidth);

  const [selectedId, setSelectedId] = useState(DEFAULT_GENRE.id);
  const selectedGenre = genreById(selectedId) ?? DEFAULT_GENRE;
  const selectedIndex = Math.max(
    0,
    BOOK_GENRES.findIndex((genre) => genre.id === selectedGenre.id),
  );

  const {
    items: books,
    total,
    error,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    refetch,
    fetchNextPage,
  } = useBookSearch({ genreId: selectedGenre.id });
  const { favoriteIds, toggleFavorite } = useFavorites(mobileStorage);

  const listRef = useRef<FlatList<BookSummary>>(null);
  const scrollY = useSharedValue(0);
  const stickyThreshold = useSharedValue(STICKY_THRESHOLD_FALLBACK);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const handleHeaderLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { height } = event.nativeEvent.layout;
      if (height > 0) stickyThreshold.value = height;
    },
    [stickyThreshold],
  );

  const selectGenre = useCallback((genreId: string) => {
    setSelectedId((current) => (current === genreId ? current : genreId));
  }, []);

  const scrollToTop = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  const showCount = !isLoading && !error;

  const header = (
    <View onLayout={handleHeaderLayout}>
      <View style={styles.titleBlock}>
        <Text style={styles.title} accessibilityRole="header">
          Жанры
        </Text>
      </View>
      <GenreHero genre={selectedGenre} index={selectedIndex} total={BOOK_GENRES.length} />
      <GenreRail selectedId={selectedGenre.id} onSelect={selectGenre} />
      <View style={styles.resultsBar}>
        <Text style={styles.resultsEyebrow}>Подборка Open Library</Text>
        {showCount ? (
          <Text style={styles.resultsCount}>{`Найдено ${total}`}</Text>
        ) : null}
      </View>
    </View>
  );

  const emptyState = isLoading ? (
    <BookGridSkeleton cardWidth={cardWidth} />
  ) : error ? (
    <FadeInView style={styles.statusWrap}>
      <StatusView
        icon="cloud-offline-outline"
        title="Не удалось загрузить жанр"
        message={errorMessage(error)}
        actionLabel="Повторить"
        onAction={() => void refetch()}
      />
    </FadeInView>
  ) : (
    <FadeInView style={styles.statusWrap}>
      <StatusView
        icon="book-outline"
        title="В этом жанре пока ничего не нашлось"
        message="Попробуйте выбрать другой жанр."
      />
    </FadeInView>
  );

  const footer =
    books.length === 0 ? undefined : (
      <LoadMoreFooter
        hasMore={hasNextPage}
        loadingMore={isFetchingNextPage}
        onPress={() => void fetchNextPage()}
      />
    );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.listArea}>
        <Animated.FlatList
          ref={listRef}
          data={books}
          numColumns={2}
          keyExtractor={keyExtractor}
          renderItem={({ item }: ListRenderItemInfo<BookSummary>) => (
            <BookCard
              book={item}
              favorite={favoriteIds.has(item.id)}
              onPress={() => router.push(`/book/${item.id}`)}
              onToggleFavorite={() => void toggleFavorite(item)}
              style={{ width: cardWidth }}
            />
          )}
          columnWrapperStyle={styles.gridRow}
          ListHeaderComponent={header}
          ListEmptyComponent={emptyState}
          ListFooterComponent={footer}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onScroll={scrollHandler}
          scrollEventThrottle={16}
        />
        <GenreStickyHeader
          genre={selectedGenre}
          index={selectedIndex}
          scrollY={scrollY}
          threshold={stickyThreshold}
          onPress={scrollToTop}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  listArea: {
    flex: 1,
  },
  content: {
    paddingBottom: spacing.xxl,
  },
  titleBlock: {
    paddingHorizontal: spacing.lg,
    paddingTop: 4,
    paddingBottom: spacing.md,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 34,
    color: colors.ink,
  },
  resultsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  resultsEyebrow: {
    flexShrink: 1,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.forest,
  },
  resultsCount: {
    fontSize: 11.5,
    lineHeight: 15,
    color: colors.muted,
  },
  gridRow: {
    columnGap: BOOK_CARD_COLUMN_GAP,
    paddingHorizontal: spacing.lg,
  },
  statusWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
});
