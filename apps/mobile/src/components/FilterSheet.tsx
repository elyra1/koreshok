import { Ionicons } from '@expo/vector-icons';
import {
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
  type BottomSheetMethods,
} from '@expo/ui/community/bottom-sheet';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  BOOK_GENRES,
  BOOK_SORT_OPTIONS,
  MAX_BOOK_YEAR,
  MIN_BOOK_YEAR,
  type BookSort,
} from '@wger/core';
import { colors, fonts, radius, spacing } from '../theme';
import { Chip } from './Chip';

interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
  yearFrom: number | null;
  yearTo: number | null;
  genreId: string | null;
  showGenre: boolean;
  sort: BookSort;
  canSort: boolean;
  resultCount: number | null;
  onToggleGenre: (genreId: string) => void;
  onChangeYears: (yearFrom: number | null, yearTo: number | null) => void;
  onChangeSort: (value: BookSort) => void;
  onReset: () => void;
}

interface ParsedYear {
  value: number | null;
  error: string | null;
}

const SHEET_SNAP_POINTS = ['88%'];

function parseYearInput(text: string): ParsedYear {
  const trimmed = text.trim();
  if (!trimmed) return { value: null, error: null };

  const year = Number(trimmed);
  if (
    !/^\d+$/.test(trimmed) ||
    !Number.isInteger(year) ||
    year < MIN_BOOK_YEAR ||
    year > MAX_BOOK_YEAR
  ) {
    return {
      value: null,
      error: `Год должен быть от ${MIN_BOOK_YEAR} до ${MAX_BOOK_YEAR}.`,
    };
  }
  return { value: year, error: null };
}

function draftFromYear(year: number | null): string {
  return year != null ? String(year) : '';
}

function YearField({
  label,
  value,
  placeholder,
  accessibilityLabel,
  error,
  showError,
  onChange,
  onCommit,
}: {
  label: string;
  value: string;
  placeholder: string;
  accessibilityLabel: string;
  error: string | null;
  showError: boolean;
  onChange: (value: string) => void;
  onCommit: () => void;
}) {
  return (
    <View style={styles.yearField}>
      <Text style={styles.yearLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(text) => onChange(text.replace(/[^0-9]/g, ''))}
        onBlur={onCommit}
        onSubmitEditing={onCommit}
        keyboardType="number-pad"
        returnKeyType="done"
        placeholder={placeholder}
        placeholderTextColor="#9A9B91"
        selectionColor={colors.forest}
        accessibilityLabel={accessibilityLabel}
        style={[styles.yearInput, showError && error ? styles.yearInputError : null]}
      />
      {showError && error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function FilterSheet({
  visible,
  onClose,
  yearFrom,
  yearTo,
  genreId,
  showGenre,
  sort,
  canSort,
  resultCount,
  onToggleGenre,
  onChangeYears,
  onChangeSort,
  onReset,
}: FilterSheetProps) {
  const sheetRef = useRef<BottomSheetMethods>(null);
  // visible может стать false уже после нативного закрытия (свайп, scrim, back).
  // Тогда нативная шторка уже размонтирована и dismiss() вызывать не нужно
  // (на Android внутренний ref в этот момент null).
  const wasVisibleRef = useRef(false);
  const nativeClosedRef = useRef(false);
  // Нативное закрытие, которое мы инициировали сами (visible → false,
  // «Сбросить», крестик, «Показать»), приходит из onClose ещё раз после
  // анимации. Флаг не даёт продублировать onClose и зациклить visible.
  const ignoreNativeCloseRef = useRef(false);
  const [fromText, setFromText] = useState(() => draftFromYear(yearFrom));
  const [toText, setToText] = useState(() => draftFromYear(yearTo));
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setFromText(draftFromYear(yearFrom));
    setToText(draftFromYear(yearTo));
    setShowErrors(false);
  }, [visible, yearFrom, yearTo]);

  useEffect(() => {
    const wasVisible = wasVisibleRef.current;
    wasVisibleRef.current = visible;

    if (visible) {
      ignoreNativeCloseRef.current = false;
      nativeClosedRef.current = false;
      sheetRef.current?.present();
      return;
    }

    ignoreNativeCloseRef.current = true;
    // Первое монтирование с visible=false: шторка ещё не открывалась.
    if (!wasVisible) return;
    // Шторка уже закрыта нативно — dismiss не нужен.
    if (nativeClosedRef.current) return;
    sheetRef.current?.dismiss();
  }, [visible]);

  const from = parseYearInput(fromText);
  const to = parseYearInput(toText);
  const rangeError =
    from.error == null &&
    to.error == null &&
    from.value != null &&
    to.value != null &&
    from.value > to.value
      ? 'Год «от» не может быть больше года «до».'
      : null;

  const commitYears = (): boolean => {
    setShowErrors(true);
    if (from.error || to.error || rangeError) return false;
    if (from.value !== yearFrom || to.value !== yearTo) {
      onChangeYears(from.value, to.value);
    }
    return true;
  };

  // В @expo/ui 58.1.2 onClose и onDismiss вызываются вместе из одного
  // fireCloseCallbacks, поэтому передаём только onClose — иначе нативное
  // закрытие пришло бы дважды.
  // Нативное закрытие (свайп, scrim, back) тоже коммитит годы, как старый
  // handleClose, и помечает, что dismiss() при visible → false уже не нужен.
  const handleSheetClose = () => {
    if (ignoreNativeCloseRef.current) return;
    nativeClosedRef.current = true;
    commitYears();
    onClose();
  };

  const requestClose = () => {
    ignoreNativeCloseRef.current = true;
    nativeClosedRef.current = false;
    onClose();
  };

  const handleClose = () => {
    commitYears();
    requestClose();
  };

  const handleApply = () => {
    if (!commitYears()) return;
    requestClose();
  };

  const handleReset = () => {
    setFromText('');
    setToText('');
    setShowErrors(false);
    ignoreNativeCloseRef.current = true;
    nativeClosedRef.current = false;
    onReset();
  };

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={SHEET_SNAP_POINTS}
      enableDynamicSizing={false}
      enablePanDownToClose
      onClose={handleSheetClose}
      backgroundStyle={styles.sheetBackground}
    >
      <BottomSheetView style={styles.sheet}>
        <View style={styles.header}>
          <Text style={styles.title}>Фильтры</Text>
          <Pressable
            onPress={handleClose}
            hitSlop={10}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel="Закрыть"
          >
            <Ionicons name="close" size={20} color={colors.ink} />
          </Pressable>
        </View>
        <BottomSheetScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          contentContainerStyle={styles.content}
        >
          {showGenre ? (
            <>
              <Text style={styles.sectionLabel}>Жанр</Text>
              <View style={styles.chips}>
                {BOOK_GENRES.map((genre) => (
                  <Chip
                    key={genre.id}
                    label={genre.label}
                    active={genreId === genre.id}
                    onPress={() => onToggleGenre(genre.id)}
                    accessibilityLabel={`Жанр: ${genre.label}`}
                  />
                ))}
              </View>
            </>
          ) : null}

          {canSort ? (
            <>
              <Text style={styles.sectionLabel}>Сортировка</Text>
              <View style={styles.chips}>
                {BOOK_SORT_OPTIONS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    active={sort === option.value}
                    onPress={() => onChangeSort(option.value)}
                  />
                ))}
              </View>
            </>
          ) : null}

          <Text style={styles.sectionLabel}>Годы издания</Text>
          <View style={styles.yearRow}>
            <YearField
              label="От"
              value={fromText}
              placeholder={String(MIN_BOOK_YEAR)}
              accessibilityLabel="Год издания от"
              error={from.error}
              showError={showErrors}
              onChange={setFromText}
              onCommit={commitYears}
            />
            <YearField
              label="До"
              value={toText}
              placeholder={String(MAX_BOOK_YEAR)}
              accessibilityLabel="Год издания до"
              error={to.error}
              showError={showErrors}
              onChange={setToText}
              onCommit={commitYears}
            />
          </View>
          {rangeError ? <Text style={styles.rangeError}>{rangeError}</Text> : null}
          <Text style={styles.yearHint}>Пустое поле — без границы.</Text>
        </BottomSheetScrollView>
        <View style={styles.footer}>
          <Pressable
            onPress={handleReset}
            accessibilityRole="button"
            style={({ pressed }) => [styles.resetButton, pressed ? styles.pressed : null]}
          >
            <Text style={styles.resetText}>Сбросить</Text>
          </Pressable>
          <Pressable
            onPress={handleApply}
            accessibilityRole="button"
            style={({ pressed }) => [styles.applyButton, pressed ? styles.pressed : null]}
          >
            <Text style={styles.applyText}>
              {resultCount == null ? 'Показать' : `Показать ${resultCount}`}
            </Text>
          </Pressable>
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: colors.surface,
    // На iOS/Android из backgroundStyle берётся только backgroundColor,
    // остальное применяется web-реализацией панели.
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 0,
  },
  sheet: {
    flex: 1,
    paddingTop: 8,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 26,
    color: colors.ink,
  },
  closeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: colors.paper,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: spacing.md,
  },
  sectionLabel: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  yearField: {
    flex: 1,
  },
  yearLabel: {
    marginBottom: 5,
    fontSize: 12,
    color: colors.muted,
  },
  yearInput: {
    height: 44,
    paddingHorizontal: 12,
    paddingVertical: 0,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    backgroundColor: colors.paper,
    fontSize: 14.5,
    color: colors.ink,
  },
  yearInputError: {
    borderColor: colors.coral,
  },
  fieldError: {
    marginTop: 4,
    fontSize: 11.5,
    lineHeight: 15,
    color: colors.warmText,
  },
  rangeError: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 16,
    color: colors.warmText,
  },
  yearHint: {
    marginTop: 8,
    fontSize: 11.5,
    lineHeight: 16,
    color: colors.muted,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  resetButton: {
    paddingHorizontal: 6,
    paddingVertical: 14,
  },
  resetText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.muted,
  },
  applyButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
  },
  applyText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.surface,
  },
  pressed: {
    opacity: 0.7,
  },
});
