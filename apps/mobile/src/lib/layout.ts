import { spacing } from '../theme';

export const BOOK_CARD_COLUMN_GAP = 12;

export function bookCardWidth(windowWidth: number): number {
  return Math.max(
    0,
    Math.floor((windowWidth - spacing.lg * 2 - BOOK_CARD_COLUMN_GAP) / 2),
  );
}
