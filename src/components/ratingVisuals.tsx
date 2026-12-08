import { type RatingSystemType } from "../db/schema/season";
import { type RESULT } from "../lib/matchStatistics";
import { type Rating, type RatingSystem } from "../lib/ratings/rating";
import { DiffIcon } from "./DiffIcon";
import { TickerDelta } from "./TickerDelta";
import { TickerSymbol } from "./TickerSymbol";

/** Row data registered visual components can work with. */
export interface RatingVisualRow {
  userId: string;
  name: string;
  rating: Rating;
  ratingBefore?: Rating;
  lastPlayed: Date;
  latestPlayerResults: {
    winStreak: number;
    loseStreak: number;
    results: RESULT[];
  };
}

/**
 * Optional per-rating-system UI. Rating systems stay pure data and pages stay generic: a system
 * that wants visuals registers them here.
 */
export interface RatingVisuals {
  /**
   * Renders the whole rating cell, including any delta indicator. Returning null renders nothing;
   * unregistered systems get defaultRatingVisuals.
   */
  Cell?: (props: {
    row: RatingVisualRow;
    ratingSystem: RatingSystem<Rating>;
  }) => JSX.Element | null;
}

/** The generic cell every unregistered system renders through. */
const defaultRatingVisuals: RatingVisuals = {
  Cell: ({ row, ratingSystem }) => (
    <>
      <span>{ratingSystem.toString(row.rating)}</span>
      <DiffIcon
        before={
          row.ratingBefore !== undefined
            ? ratingSystem.toNumber(row.ratingBefore)
            : undefined
        }
        after={ratingSystem.toNumber(row.rating)}
        isHigherBetter={true}
      />
    </>
  ),
};

/** Registered visuals for a system, falling back to the generic cell. */
export function getRatingVisuals(type: RatingSystemType): RatingVisuals {
  return ratingVisuals[type] ?? defaultRatingVisuals;
}

export const ratingVisuals: Partial<Record<RatingSystemType, RatingVisuals>> = {
  netWorth: {
    Cell: ({ row, ratingSystem }) => (
      <>
        <TickerSymbol name={row.name} userId={row.userId} />
        <span>{ratingSystem.toString(row.rating)}</span>
        <TickerDelta
          before={
            row.ratingBefore !== undefined
              ? ratingSystem.toNumber(row.ratingBefore)
              : undefined
          }
          after={ratingSystem.toNumber(row.rating)}
        />
      </>
    ),
  },
};
