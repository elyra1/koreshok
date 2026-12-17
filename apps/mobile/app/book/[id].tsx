import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  type BookGenre,
  OpenLibraryApiError,
  formatAuthors,
  genreById,
  isProbablyLong,
  languageLabel,
  useBookDetail,
  useFavorites,
} from '@wger/core';
import { BookCover } from '../../src/components/BookCover';
import { FadeInView } from '../../src/components/FadeInView';
import { Skeleton } from '../../src/components/Skeleton';
import { StatusView } from '../../src/components/StatusView';
import { errorMessage } from '../../src/lib/errorMessage';
import { mobileStorage } from '../../src/lib/storage';
import { colors, fonts, radius, spacing } from '../../src/theme';

export default function BookScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const workId = rawId && /^[A-Za-z0-9]+$/.test(rawId) ? rawId : null;

  const detailQuery = useBookDetail(workId);
  const { favoriteIds, toggleFavorite } = useFavorites(mobileStorage);
  const [expanded, setExpanded] = useState(false);
  const book = detailQuery.data;

  useEffect(() => {
    setExpanded(false);
  }, [workId]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const topBar = (
    <View style={styles.topBar}>
      <Pressable
        onPress={goBack}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Назад"
        style={({ pressed }) => [styles.topBarButton, pressed ? styles.pressed : null]}
      >
        <Ionicons name="arrow-back" size={22} color={colors.ink} />
      </Pressable>
      <Text style={styles.topBarTitle}>Книга</Text>
      {book ? (
        <Pressable
          onPress={() => void toggleFavorite(book)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={
            favoriteIds.has(book.id)
              ? 'Убрать из избранного'
              : 'Добавить в избранное'
          }
          accessibilityState={{ selected: favoriteIds.has(book.id) }}
          style={({ pressed }) => [styles.topBarButton, pressed ? styles.pressed : null]}
        >
          <Ionicons
            name={favoriteIds.has(book.id) ? 'heart' : 'heart-outline'}
            size={22}
            color={favoriteIds.has(book.id) ? colors.coral : colors.ink}
          />
        </Pressable>
      ) : (
        <View style={styles.topBarButton} />
      )}
    </View>
  );

  if (detailQuery.isLoading) {
    const skeletonLines = ['96%', '92%', '88%', '64%'];
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        {topBar}
        <View style={styles.content}>
          <View style={styles.coverWrap}>
            <Skeleton style={styles.coverSkeleton} />
          </View>
          <View style={styles.titleSkeleton}>
            <Skeleton style={styles.titleSkeletonLine} />
            <Skeleton style={[styles.titleSkeletonLine, styles.titleSkeletonLineShort]} />
          </View>
          <Skeleton style={styles.authorsSkeleton} />
          <View style={styles.metaWrap}>
            <Skeleton style={[styles.metaChipSkeleton, { width: 58 }]} />
            <Skeleton style={[styles.metaChipSkeleton, { width: 92 }]} />
            <Skeleton style={[styles.metaChipSkeleton, { width: 78 }]} />
          </View>
          <View style={styles.section}>
            <Skeleton style={styles.sectionTitleSkeleton} />
            {skeletonLines.map((width, index) => (
              <Skeleton
                key={index}
                style={[
                  styles.descriptionSkeleton,
                  { width, marginBottom: index < skeletonLines.length - 1 ? 10 : 0 },
                ]}
              />
            ))}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const notFound =
    detailQuery.error instanceof OpenLibraryApiError && detailQuery.error.status === 404;

  if (detailQuery.isError || !book) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        {topBar}
        <FadeInView style={styles.statusWrap}>
          {detailQuery.isError && !notFound ? (
            <StatusView
              icon="cloud-offline-outline"
              title="Не удалось загрузить книгу"
              message={errorMessage(detailQuery.error)}
              actionLabel="Повторить"
              onAction={() => void detailQuery.refetch()}
            />
          ) : (
            <StatusView
              icon="book-outline"
              title="Книга не найдена"
              message="Возможно, ссылка устарела. Вернитесь в каталог и выберите другую книгу."
              actionLabel="В каталог"
              onAction={() => router.replace('/')}
            />
          )}
        </FadeInView>
      </SafeAreaView>
    );
  }

  const genres = book.genreIds
    .map((id) => genreById(id))
    .filter((genre): genre is BookGenre => Boolean(genre));
  const descriptionIsLong = isProbablyLong(book.description);
  const authors = formatAuthors(book.authors);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {topBar}
      <FadeInView style={styles.fill}>
        <ScrollView
          style={styles.fill}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: spacing.xxl + insets.bottom },
          ]}
          showsVerticalScrollIndicator={false}
        >
        <View style={styles.coverWrap}>
          <BookCover book={book} variant="detail" style={styles.cover} />
        </View>

        {book.subtitle ? <Text style={styles.subtitle}>{book.subtitle}</Text> : null}
        <Text style={styles.title}>{book.title}</Text>
        <Text style={styles.authors}>{authors}</Text>

        <View style={styles.metaWrap}>
          {book.year ? (
            <View style={styles.metaChip}>
              <Text style={styles.metaChipText}>{book.year}</Text>
            </View>
          ) : null}
          {book.languages.slice(0, 4).map((code) => (
            <View key={code} style={styles.metaChip}>
              <Text style={styles.metaChipText}>{languageLabel(code)}</Text>
            </View>
          ))}
        </View>

        {genres.length > 0 ? (
          <View style={styles.genreWrap}>
            {genres.map((genre) => (
              <View key={genre.id} style={styles.genreChip}>
                <View
                  style={[styles.genreDot, { backgroundColor: genre.palette.accent }]}
                />
                <Text style={styles.genreChipText}>{genre.label}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Section title="Описание">
          {book.description ? (
            <>
              <Text
                style={styles.description}
                numberOfLines={descriptionIsLong && !expanded ? 9 : undefined}
              >
                {book.description}
              </Text>
              {descriptionIsLong ? (
                <Pressable onPress={() => setExpanded((value) => !value)} hitSlop={8}>
                  <Text style={styles.link}>{expanded ? 'Свернуть' : 'Показать полностью'}</Text>
                </Pressable>
              ) : null}
            </>
          ) : (
            <Text style={styles.mutedText}>Описание пока не добавлено.</Text>
          )}
        </Section>

        {book.subjects.length > 0 ? (
          <Section title="Темы">
            <View style={styles.chipWrap}>
              {book.subjects.slice(0, 14).map((subject) => (
                <View key={subject} style={styles.plainChip}>
                  <Text style={styles.plainChipText}>{subject}</Text>
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        {book.publishers.length > 0 || book.isbns.length > 0 ? (
          <Section title="Издание">
            {book.publishers.length > 0 ? (
              <Text style={styles.editionLine}>
                <Text style={styles.editionLabel}>Издатель: </Text>
                {book.publishers.slice(0, 3).join(', ')}
              </Text>
            ) : null}
            {book.isbns.length > 0 ? (
              <Text style={styles.editionLine}>
                <Text style={styles.editionLabel}>ISBN: </Text>
                {book.isbns.slice(0, 3).join(' · ')}
              </Text>
            ) : null}
          </Section>
        ) : null}

        <Pressable
          onPress={() => void Linking.openURL(book.openLibraryUrl)}
          accessibilityRole="link"
          accessibilityLabel="Открыть книгу на Open Library"
          style={({ pressed }) => [styles.openButton, pressed ? styles.pressed : null]}
        >
          <Text style={styles.openButtonText}>Открыть на Open Library</Text>
          <Ionicons name="open-outline" size={17} color={colors.surface} />
        </Pressable>

        <View style={styles.attribution}>
          <Text style={styles.attributionText}>
            <Text style={styles.attributionStrong}>Данные: </Text>
            Open Library · проект Internet Archive.
          </Text>
        </View>
        </ScrollView>
      </FadeInView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  fill: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
  },
  topBarButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  topBarTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  coverWrap: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  cover: {
    width: 190,
    height: 285,
    borderRadius: 8,
  },
  coverSkeleton: {
    width: 190,
    height: 285,
    borderRadius: 8,
  },
  titleSkeleton: {
    marginTop: 4,
  },
  titleSkeletonLine: {
    height: 30,
    width: '86%',
    borderRadius: 8,
  },
  titleSkeletonLineShort: {
    width: '58%',
    marginTop: 16,
  },
  authorsSkeleton: {
    marginTop: 10,
    height: 21,
    width: '46%',
    borderRadius: 6,
  },
  metaChipSkeleton: {
    height: 28,
    borderRadius: radius.pill,
  },
  sectionTitleSkeleton: {
    width: 78,
    height: 12,
    marginBottom: 10,
    borderRadius: 4,
  },
  descriptionSkeleton: {
    height: 14,
    borderRadius: 6,
  },
  subtitle: {
    marginTop: spacing.md,
    color: colors.muted,
    fontFamily: fonts.display,
    fontSize: 19,
    lineHeight: 24,
  },
  title: {
    marginTop: 4,
    fontFamily: fonts.display,
    fontSize: 35,
    lineHeight: 38,
    color: colors.ink,
  },
  authors: {
    marginTop: spacing.sm,
    color: colors.forest,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 21,
  },
  metaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: spacing.md,
  },
  metaChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  metaChipText: {
    fontSize: 11.5,
    color: colors.ink,
  },
  genreWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: spacing.sm,
  },
  genreChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.paper2,
  },
  genreDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  genreChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.ink,
  },
  section: {
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  description: {
    color: '#33372F',
    fontSize: 15,
    lineHeight: 24,
  },
  link: {
    marginTop: spacing.sm,
    color: colors.forest,
    fontSize: 13,
    fontWeight: '600',
  },
  mutedText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  plainChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  plainChipText: {
    fontSize: 11.5,
    color: colors.ink,
  },
  editionLine: {
    marginBottom: 6,
    color: '#33372F',
    fontSize: 13.5,
    lineHeight: 20,
  },
  editionLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  openButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.xl,
    paddingVertical: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
  },
  openButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  attribution: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    gap: 5,
  },
  attributionText: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 17,
  },
  attributionStrong: {
    color: colors.ink,
    fontWeight: '600',
  },
  statusWrap: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  pressed: {
    opacity: 0.7,
  },
});
