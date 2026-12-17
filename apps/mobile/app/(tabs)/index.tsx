import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  type BookSort,
  filterFavoriteBooks,
  useBookSearch,
  useFavorites,
  useTrendingBooks,
} from '@wger/core';
import { BookCard } from '../../src/components/BookCard';
import { BookGridSkeleton } from '../../src/components/BookCardSkeleton';
import { FadeInView } from '../../src/components/FadeInView';
import { FilterSheet } from '../../src/components/FilterSheet';
import { LoadMoreFooter } from '../../src/components/LoadMoreFooter';
import { StatusView } from '../../src/components/StatusView';
import { errorMessage } from '../../src/lib/errorMessage';
import { BOOK_CARD_COLUMN_GAP, bookCardWidth } from '../../src/lib/layout';
import { mobileStorage } from '../../src/lib/storage';
import { colors, fonts, radius, spacing } from '../../src/theme';

const SEARCH_DEBOUNCE_MS = 400;

export default function CatalogScreen() {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = bookCardWidth(windowWidth);
  const [inputValue, setInputValue] = useState('');
  const [query, setQuery] = useState('');
  const [genreId, setGenreId] = useState<string | null>(null);
  const [yearFrom, setYearFrom] = useState<number | null>(null);
  const [yearTo, setYearTo] = useState<number | null>(null);
  const [sort, setSort] = useState<BookSort>('relevance');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);

  const criteria = Boolean(
    query.trim() || genreId || yearFrom != null || yearTo != null,
  );
  const mode: 'favorites' | 'search' | 'popular' = favoritesOnly
    ? 'favorites'
    : criteria
      ? 'search'
      : 'popular';

  const searchQuery = useBookSearch(
    { query, genreId, yearFrom, yearTo, sort: criteria ? sort : 'relevance' },
    { enabled: !favoritesOnly && criteria },
  );
  const trendingQuery = useTrendingBooks(!favoritesOnly && !criteria);
  const { favorites, favoriteIds, ready: favoritesReady, toggleFavorite } = useFavorites(mobileStorage);

  const hasFavoriteFilters = Boolean(
    query.trim() || yearFrom != null || yearTo != null,
  );
  const visibleFavorites = useMemo(
    () => filterFavoriteBooks(favorites, query, { yearFrom, yearTo }),
    [favorites, query, yearFrom, yearTo],
  );
  const books =
    mode === 'favorites'
      ? visibleFavorites
      : mode === 'search'
        ? searchQuery.items
        : trendingQuery.books;

  const loading =
    mode === 'favorites'
      ? !favoritesReady
      : mode === 'search'
        ? searchQuery.isLoading
        : trendingQuery.isLoading;

  const error =
    mode === 'favorites' ? null : mode === 'search' ? searchQuery.error : trendingQuery.error;

  const hasMore = mode === 'search' && Boolean(searchQuery.hasNextPage);

  // One shared skeleton overlay: it covers the list while loading and fades out
  // after content appears. The list and its cards themselves never animate opacity.
  const [skeletonMounted, setSkeletonMounted] = useState(loading);
  const skeletonOpacity = useRef(new Animated.Value(loading ? 1 : 0)).current;

  useEffect(() => {
    if (loading) {
      skeletonOpacity.stopAnimation();
      skeletonOpacity.setValue(1);
      setSkeletonMounted(true);
      return;
    }
    if (!skeletonMounted) return;

    const animation = Animated.timing(skeletonOpacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: Platform.OS !== 'web',
    });
    let cancelled = false;
    animation.start(({ finished }) => {
      if (finished && !cancelled) setSkeletonMounted(false);
    });
    return () => {
      cancelled = true;
      animation.stop();
    };
  }, [loading, skeletonMounted, skeletonOpacity]);

  const showSkeleton = loading || skeletonMounted;

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelPendingSearch = useCallback(() => {
    if (debounceRef.current != null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
  }, []);

  const commitSearch = useCallback(
    (raw: string) => {
      const next = raw.trim();
      setQuery((current) => (current === next ? current : next));
      if (!next && !genreId && yearFrom == null && yearTo == null) setSort('relevance');
    },
    [genreId, yearFrom, yearTo],
  );

  const applySearch = () => {
    cancelPendingSearch();
    commitSearch(inputValue);
  };

  // Auto-search contract:
  // - empty field resets the query immediately (Popular / Favorites);
  // - one character neither searches nor clears the current results;
  // - two or more characters apply after 400 ms;
  // - Enter applies immediately; pending timers are dropped on reset or unmount.
  const handleChangeText = (value: string) => {
    setInputValue(value);
    const nextInput = value.trim();
    cancelPendingSearch();

    if (nextInput.length === 0) {
      commitSearch('');
      return;
    }

    if (nextInput.length < 2 || nextInput === query) return;

    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      commitSearch(nextInput);
    }, SEARCH_DEBOUNCE_MS);
  };

  useEffect(() => cancelPendingSearch, [cancelPendingSearch]);

  const selectGenre = (id: string) => {
    const next = genreId === id ? null : id;
    setGenreId(next);
    if (!next && !query.trim() && yearFrom == null && yearTo == null) setSort('relevance');
  };

  const changeYears = (from: number | null, to: number | null) => {
    setYearFrom(from);
    setYearTo(to);
    if (from == null && to == null && !query.trim() && !genreId) setSort('relevance');
  };

  const toggleFavoritesOnly = () => {
    if (favoritesOnly) {
      setFavoritesOnly(false);
      return;
    }
    setFavoritesOnly(true);
    setGenreId(null);
    setSort('relevance');
  };

  const clearFilters = () => {
    cancelPendingSearch();
    setInputValue('');
    setQuery('');
    setGenreId(null);
    setYearFrom(null);
    setYearTo(null);
    setSort('relevance');
  };

  const resetFilters = () => {
    clearFilters();
    setFilterVisible(false);
  };

  const resetAll = () => {
    resetFilters();
    setFavoritesOnly(false);
  };

  const filterBadgeCount =
    (genreId ? 1 : 0) +
    (yearFrom != null || yearTo != null ? 1 : 0) +
    (sort !== 'relevance' ? 1 : 0);
  const filterCount = loading
    ? null
    : mode === 'favorites'
      ? visibleFavorites.length
      : mode === 'search'
        ? searchQuery.total
        : trendingQuery.books.length;

  const resultSummary = loading
    ? 'Загружаем книги…'
    : mode === 'favorites'
      ? `В избранном: ${visibleFavorites.length}`
      : mode === 'search'
        ? `Найдено: ${searchQuery.total}`
        : 'Популярное сейчас';

  const emptyTitle =
    favoritesOnly
      ? hasFavoriteFilters
        ? 'Среди избранных ничего не нашлось'
        : 'В избранном пока пусто'
      : mode === 'search'
        ? 'Книги не нашлись'
        : 'Популярное сейчас недоступно';
  const emptyMessage = favoritesOnly
    ? hasFavoriteFilters
      ? 'Среди избранных книг нет совпадений. Очистите фильтры или добавьте книги с сердечком.'
      : 'Нажимайте на сердечко у книги, чтобы собрать личную полку.'
    : mode === 'search'
      ? 'Попробуйте изменить запрос, выбрать другой жанр или убрать часть фильтров.'
      : 'Попробуйте обновить витрину или начните с поиска.';

  const retry = () => {
    if (mode === 'search') void searchQuery.refetch();
    if (mode === 'popular') void trendingQuery.refetch();
  };

  const emptyActionLabel = favoritesOnly
    ? hasFavoriteFilters
      ? 'Очистить фильтры'
      : 'Перейти в каталог'
    : mode === 'search'
      ? 'Сбросить фильтры'
      : 'Обновить';
  const emptyAction = favoritesOnly
    ? hasFavoriteFilters
      ? clearFilters
      : resetAll
    : mode === 'search'
      ? resetFilters
      : retry;

  const top = (
    <View style={styles.top}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Каталог</Text>
      </View>

      <View style={styles.searchField}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          value={inputValue}
          onChangeText={handleChangeText}
          onSubmitEditing={applySearch}
          placeholder="Название книги или автор"
          placeholderTextColor="#9A9B91"
          selectionColor={colors.forest}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={styles.searchInput}
        />
      </View>

      <View style={styles.resultsRow}>
        <Text style={styles.resultsCount}>{resultSummary}</Text>
        <View style={styles.resultsActions}>
          <Pressable
            onPress={toggleFavoritesOnly}
            accessibilityRole="button"
            accessibilityLabel="Только избранное"
            accessibilityState={{ selected: favoritesOnly }}
            style={({ pressed }) => [
              styles.favoritePill,
              favoritesOnly ? styles.favoritePillActive : null,
              pressed ? styles.pressed : null,
            ]}
          >
            <Ionicons
              name={favoritesOnly ? 'heart' : 'heart-outline'}
              size={16}
              color={favoritesOnly ? colors.coral : colors.ink}
            />
            <Text
              style={[
                styles.favoritePillText,
                favoritesOnly ? styles.favoritePillTextActive : null,
              ]}
            >
              {favorites.length}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setFilterVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Открыть фильтры"
            style={({ pressed }) => [
              styles.filterButton,
              pressed ? styles.pressed : null,
            ]}
          >
            <Ionicons name="options-outline" size={15} color={colors.surface} />
            <Text style={styles.filterButtonText}>Фильтры</Text>
            {filterBadgeCount > 0 ? (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{filterBadgeCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>
    </View>
  );

  const listFooter =
    mode !== 'search' ? undefined : (
      <LoadMoreFooter
        hasMore={hasMore}
        loadingMore={searchQuery.isFetchingNextPage}
        onPress={() => void searchQuery.fetchNextPage()}
      />
    );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {top}
      <View style={styles.listArea}>
        {error ? (
          <FadeInView style={styles.emptyWrap}>
            <StatusView
              icon="cloud-offline-outline"
              title="Не удалось загрузить книги"
              message={errorMessage(error)}
              actionLabel="Повторить"
              onAction={retry}
            />
          </FadeInView>
        ) : books.length > 0 ? (
          <FlatList
            data={books}
            numColumns={2}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <BookCard
                book={item}
                favorite={favoriteIds.has(item.id)}
                onPress={() => router.push(`/book/${item.id}`)}
                onToggleFavorite={() => void toggleFavorite(item)}
                style={{ width: cardWidth }}
              />
            )}
            columnWrapperStyle={styles.gridRow}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListFooterComponent={listFooter}
          />
        ) : loading ? null : (
          <FadeInView style={styles.emptyWrap}>
            <StatusView
              icon={
                favoritesOnly
                  ? 'heart-outline'
                  : mode === 'search'
                    ? 'search-outline'
                    : 'book-outline'
              }
              title={emptyTitle}
              message={emptyMessage}
              actionLabel={emptyActionLabel}
              onAction={emptyAction}
            />
          </FadeInView>
        )}

        {showSkeleton ? (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              styles.skeletonOverlay,
              { opacity: loading ? 1 : skeletonOpacity },
            ]}
          >
            <BookGridSkeleton cardWidth={cardWidth} />
          </Animated.View>
        ) : null}
      </View>

      <FilterSheet
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        yearFrom={yearFrom}
        yearTo={yearTo}
        sort={sort}
        canSort={!favoritesOnly && criteria}
        genreId={genreId}
        showGenre={!favoritesOnly}
        onToggleGenre={selectGenre}
        resultCount={filterCount}
        onChangeYears={changeYears}
        onChangeSort={setSort}
        onReset={resetFilters}
      />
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
    position: 'relative',
  },
  top: {
    paddingHorizontal: spacing.lg,
    paddingTop: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
    marginTop: 3,
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 34,
    color: colors.ink,
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingLeft: 14,
    paddingRight: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    height: 44,
    paddingVertical: 0,
    fontSize: 14.5,
    color: colors.ink,
  },
  resultsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 2,
    marginBottom: 8,
  },
  resultsCount: {
    flexShrink: 1,
    fontSize: 12.5,
    color: colors.muted,
  },
  resultsActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  favoritePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  favoritePillActive: {
    borderColor: colors.coral,
  },
  favoritePillText: {
    fontSize: 12,
    color: colors.ink,
  },
  favoritePillTextActive: {
    color: colors.coral,
    fontWeight: '600',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
  },
  filterButtonText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.surface,
  },
  filterBadge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: colors.lime,
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.ink,
  },
  pressed: {
    opacity: 0.7,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 28,
    paddingTop: 2,
  },
  gridRow: {
    columnGap: BOOK_CARD_COLUMN_GAP,
  },
  emptyWrap: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
  },
  skeletonOverlay: {
    zIndex: 1,
    overflow: 'hidden',
    backgroundColor: colors.paper,
  },
});
