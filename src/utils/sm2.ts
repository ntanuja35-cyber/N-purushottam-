import { TranslationStrings } from '../i18n/types';
import { Flashcard, ReviewRating } from '../types/study';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Computes the next SM-2 spaced repetition state for a flashcard.
 */
export function calculateNextReview(
  card: Flashcard,
  rating: ReviewRating,
  now: number = Date.now()
): Flashcard {
  const qualityMap: Record<ReviewRating, number> = {
    again: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };

  const q = qualityMap[rating];
  let repetitions = card.repetitions;
  let intervalDays = card.intervalDays;
  let easeFactor = card.easeFactor;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 0; // Due again within 10 minutes
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }

    if (rating === 'hard') {
      intervalDays = Math.max(1, Math.round(intervalDays * 0.8));
    } else if (rating === 'easy') {
      intervalDays = Math.max(intervalDays + 1, Math.round(intervalDays * 1.3));
    }

    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2))
  );

  const nextReviewAt =
    q < 3 ? now + 10 * 60 * 1000 : now + intervalDays * DAY_MS;

  const nextLapses = q < 3 ? (card.lapses ?? 0) + 1 : card.lapses ?? 0;

  return {
    ...card,
    lapses: nextLapses,
    repetitions,
    intervalDays,
    easeFactor,
    nextReviewAt,
    lastReviewedAt: now,
  };
}

export function previewIntervalLabel(
  card: Flashcard,
  rating: ReviewRating,
  t?: TranslationStrings['flashcards']
): string {
  const next = calculateNextReview(card, rating);
  const minShort = t?.minShort ?? 'min';
  const dayShort = t?.dayShort ?? 'day';
  const daysShort = t?.daysShort ?? 'days';
  const monthShort = t?.monthShort ?? 'mo';
  const monthsShort = t?.monthsShort ?? 'mos';

  if (rating === 'again') return `10 ${minShort}`;
  if (next.intervalDays === 1) return `1 ${dayShort}`;
  if (next.intervalDays < 30) return `${next.intervalDays} ${daysShort}`;
  const months = Math.round(next.intervalDays / 30);
  return months === 1 ? `1 ${monthShort}` : `${months} ${monthsShort}`;
}

export function getCardStatus(card: Flashcard): 'Mastered' | 'Learning' | 'New' {
  if (card.repetitions === 0 && !card.lastReviewedAt) return 'New';
  if (card.intervalDays >= 14 && card.repetitions >= 3) return 'Mastered';
  return 'Learning';
}
