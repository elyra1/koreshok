import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  type BookSummary,
  coverDesignForBook,
  coverImageUrl,
  formatAuthors,
} from '@wger/core';
import { colors, fonts } from '../theme';

interface BookCoverProps {
  book: BookSummary;
  variant: 'detail' | 'card';
  style?: StyleProp<ViewStyle>;
}

// Cached covers should appear instantly when a list item is mounted again;
// only fresh network loads fade in.
const COVER_TRANSITION = { duration: 170, skipOnCacheHit: 'all' as const };

export function BookCover({ book, variant, style }: BookCoverProps) {
  const coverUrl = book.coverId
    ? coverImageUrl(book.coverId, variant === 'detail' ? 'L' : 'M')
    : null;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [coverUrl]);

  if (coverUrl && !failed) {
    return (
      <View style={[styles.cover, style]}>
        <Image
          source={{ uri: coverUrl }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={COVER_TRANSITION}
          recyclingKey={book.id}
          onError={() => setFailed(true)}
          accessible={false}
        />
      </View>
    );
  }

  const design = coverDesignForBook(book);
  const authors = formatAuthors(book.authors);
  const isDetail = variant === 'detail';
  const shapeStyle =
    design.pattern === 0
      ? styles.shapeCircle
      : design.pattern === 1
        ? styles.shapeBlock
        : styles.shapeLine;

  return (
    <View
      style={[
        styles.cover,
        styles.generated,
        isDetail ? styles.generatedDetail : styles.generatedCard,
        { backgroundColor: design.palette.background },
        style,
      ]}
      accessible={false}
    >
      <View style={[styles.shape, shapeStyle, { borderColor: design.palette.accent }]} />
      <Text
        style={[
          styles.brand,
          isDetail ? styles.brandDetail : styles.brandCard,
          { color: design.palette.ink },
        ]}
        numberOfLines={1}
      >
        КОРЕШОК · OPEN LIBRARY
      </Text>
      <Text
        style={[
          styles.title,
          isDetail ? styles.titleDetail : styles.titleCard,
          { color: design.palette.ink },
        ]}
        numberOfLines={4}
      >
        {book.title}
      </Text>
      <View
        style={[
          styles.rule,
          isDetail ? styles.ruleDetail : styles.ruleCard,
          { backgroundColor: design.palette.accent },
        ]}
      />
      <Text
        style={[
          styles.author,
          isDetail ? styles.authorDetail : styles.authorCard,
          { color: design.palette.ink },
        ]}
        numberOfLines={2}
      >
        {authors}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    position: 'relative',
    width: '100%',
    aspectRatio: 2 / 3,
    overflow: 'hidden',
    borderRadius: 4,
    backgroundColor: colors.paper2,
  },
  generated: {
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    padding: 10,
  },
  generatedCard: {
    padding: 12,
  },
  generatedDetail: {
    padding: 20,
  },
  shape: {
    position: 'absolute',
    opacity: 0.42,
  },
  shapeCircle: {
    top: '14%',
    right: '-24%',
    width: '76%',
    aspectRatio: 1,
    borderWidth: 1,
    borderRadius: 999,
  },
  shapeBlock: {
    bottom: '16%',
    left: '-24%',
    width: '66%',
    aspectRatio: 1,
    borderWidth: 1,
    borderRadius: 6,
    transform: [{ rotate: '18deg' }],
  },
  shapeLine: {
    top: '43%',
    left: '-22%',
    width: '124%',
    height: '16%',
    borderWidth: 1,
    borderRadius: 999,
    transform: [{ rotate: '-8deg' }],
  },
  brand: {
    fontWeight: '700',
    letterSpacing: 0.8,
    opacity: 0.7,
  },
  brandCard: {
    fontSize: 8,
  },
  brandDetail: {
    fontSize: 8,
  },
  title: {
    marginTop: 'auto',
    fontFamily: fonts.display,
    fontWeight: '500',
  },
  titleCard: {
    fontSize: 19,
    lineHeight: 20,
  },
  titleDetail: {
    fontSize: 27,
    lineHeight: 28,
  },
  rule: {
    borderRadius: 2,
  },
  ruleCard: {
    width: 26,
    height: 2.5,
    marginTop: 9,
    marginBottom: 6,
  },
  ruleDetail: {
    width: 36,
    height: 3,
    marginTop: 12,
    marginBottom: 8,
  },
  author: {
    opacity: 0.82,
  },
  authorCard: {
    fontSize: 10,
    lineHeight: 13.5,
  },
  authorDetail: {
    fontSize: 12,
    lineHeight: 16,
  },
});
