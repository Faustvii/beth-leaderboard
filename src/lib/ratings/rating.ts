import { type RatingSystemType } from "../../db/schema/season";
import { getDatePartFromDate, subtractDays } from "../dateUtils";
import { isDefined } from "../utils";
import { elo, type EloRating } from "./eloRatingSystem";
import { gameCount, type GameCountRating } from "./gameCountRatingSystem";
import {
  kitchenThermometer,
  type KitchenThermometerRating,
} from "./kitchenThermometerRatingSystem";
import { openskill, type OpenskillRating } from "./openskillRatingSystem";
import { scoreAvg, type ScoreAvgRating } from "./scoreAvgRatingSystem";
import { scoreDiff, type ScoreDiffRating } from "./scoreDiffRatingSystem";
import {
  streakMultiplier,
  type StreakMultiplierRating,
} from "./streakMultiplierRatingSystem";
import { underdog, type UnderdogRating } from "./underdogRatingSystem";
import {
  uniqueOpponentsBeaten,
  type UniqueOpponentsBeatenRating,
} from "./uniqueOpponentsBeaten";
import { xp, type XPRating } from "./xpRatingSystem";

/* eslint-disable @typescript-eslint/no-duplicate-type-constituents */
export type Rating =
  | EloRating
  | XPRating
  | ScoreDiffRating
  | ScoreAvgRating
  | OpenskillRating
  | StreakMultiplierRating
  | UnderdogRating
  | GameCountRating
  | UniqueOpponentsBeatenRating
  | KitchenThermometerRating;
/* eslint-enable @typescript-eslint/no-duplicate-type-constituents */

export interface RatingSystem<TRating> {
  type: RatingSystemType;
  defaultRating: TRating;
  rateMatch: (match: MatchWithRatings<TRating>) => PlayerWithRating<TRating>[];
  toNumber: (rating: TRating) => number;
  toString: (rating: TRating) => string;
  equals: (a: TRating | undefined, b: TRating | undefined) => boolean;
}

export interface PlayerWithRating<TRating> {
  player: Player;
  rating: TRating;
}

export interface PlayerWithRatingDiff<TRating> {
  player: Player;
  ratingBefore: TRating | undefined;
  ratingAfter: TRating;
  rankBefore: number | undefined;
  rankAfter: number;
}

type Winner = "Black" | "White" | "Draw";

export interface Match {
  id: number;
  whitePlayerOne: Player;
  whitePlayerTwo: Player | null;
  blackPlayerOne: Player;
  blackPlayerTwo: Player | null;
  result: Winner;
  scoreDiff: number;
  createdAt: Date;
  seasonId: number;
  positionsRecorded: boolean;
}

export interface MatchWithRatings<TRating> {
  id: number;
  whitePlayerOne: PlayerWithRating<TRating>;
  whitePlayerTwo: PlayerWithRating<TRating> | null;
  blackPlayerOne: PlayerWithRating<TRating>;
  blackPlayerTwo: PlayerWithRating<TRating> | null;
  result: Winner;
  scoreDiff: number;
  createdAt: Date;
}

export function getRatings<TRating>(
  matches: Match[],
  system: RatingSystem<TRating>,
): PlayerWithRating<TRating>[] {
  const orderedMatches = matches.toSorted(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );

  const ratings = orderedMatches.reduce(
    (ratings, match) => getRatingsAfterMatch(ratings, match, system),
    {} as Record<string, PlayerWithRating<TRating>>,
  );

  return Object.values(ratings).toSorted(
    (a, b) => system.toNumber(b.rating) - system.toNumber(a.rating),
  );
}

export function getMatchRatingDiff<TRating>(
  matches: Match[],
  system: RatingSystem<TRating>,
): PlayerWithRatingDiff<TRating>[] {
  const orderedMatches = matches.toSorted(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );
  const matchToDiff = orderedMatches.splice(-1, 1)[0];

  type PlayerRatingRecord = Record<string, PlayerWithRating<TRating>>;

  const ratingsBefore = orderedMatches.reduce(
    (ratings, match) => getRatingsAfterMatch(ratings, match, system),
    {} as PlayerRatingRecord,
  );

  const ratingsAfter = getRatingsAfterMatch(ratingsBefore, matchToDiff, system);

  const playersInMatch = [
    matchToDiff.whitePlayerOne.id,
    matchToDiff.whitePlayerTwo?.id,
    matchToDiff.blackPlayerOne.id,
    matchToDiff.blackPlayerTwo?.id,
  ].filter(isDefined);

  return diffRatings(ratingsBefore, ratingsAfter, playersInMatch, system);
}

function getRatingsAfterMatch<TRating>(
  ratings: Record<string, PlayerWithRating<TRating>>,
  match: Match,
  system: RatingSystem<TRating>,
) {
  const matchWithRatings: MatchWithRatings<TRating> = {
    ...match,
    whitePlayerOne: ratings[match.whitePlayerOne.id] ?? {
      player: match.whitePlayerOne,
      rating: system.defaultRating,
    },
    whitePlayerTwo: match.whitePlayerTwo
      ? ratings[match.whitePlayerTwo.id] ?? {
          player: match.whitePlayerTwo,
          rating: system.defaultRating,
        }
      : null,
    blackPlayerOne: ratings[match.blackPlayerOne.id] ?? {
      player: match.blackPlayerOne,
      rating: system.defaultRating,
    },
    blackPlayerTwo: match.blackPlayerTwo
      ? ratings[match.blackPlayerTwo.id] ?? {
          player: match.blackPlayerTwo,
          rating: system.defaultRating,
        }
      : null,
  };

  const newRatings = system.rateMatch(matchWithRatings);
  const newRatingsMap = Object.fromEntries(
    newRatings.map((x) => [x.player.id, x]),
  );
  return {
    ...ratings,
    ...newRatingsMap,
  };
}

export function getPlayerRatingHistory<TRating>(
  matches: Match[],
  playerId: string,
  system: RatingSystem<TRating>,
): Record<string, TRating> {
  let ratings: Record<string, PlayerWithRating<TRating>> = {};

  const playersFirstMatch =
    matches.find((match) => hasPlayer(match, playerId))?.createdAt ??
    new Date();

  const dayBeforePlayersFirstMatch = subtractDays(playersFirstMatch, 1);

  const playerRatingHistory: Record<string, TRating> = {
    [getDatePartFromDate(dayBeforePlayersFirstMatch)]: system.defaultRating,
  };

  for (const match of matches) {
    ratings = getRatingsAfterMatch(ratings, match, system);
    if (hasPlayer(match, playerId)) {
      const dateOfMatch = getDatePartFromDate(match.createdAt);
      playerRatingHistory[dateOfMatch] = ratings[playerId].rating;
    }
  }

  return playerRatingHistory;
}

function hasPlayer(match: Match, playerId: string): boolean {
  return (
    match.whitePlayerOne.id === playerId ||
    match.whitePlayerTwo?.id === playerId ||
    match.blackPlayerOne.id === playerId ||
    match.blackPlayerTwo?.id === playerId
  );
}

function diffRatings<TRating>(
  before: Record<string, PlayerWithRating<TRating>>,
  after: Record<string, PlayerWithRating<TRating>>,
  players: string[],
  system: RatingSystem<TRating>,
): PlayerWithRatingDiff<TRating>[] {
  const diffs: PlayerWithRatingDiff<TRating>[] = [];

  for (const playerId of players) {
    const ratingBefore = before[playerId]?.rating;
    const ratingAfter = after[playerId]?.rating;

    const rankBefore = Object.values(before)
      .toSorted((a, b) => system.toNumber(b.rating) - system.toNumber(a.rating))
      .findIndex((x) => x.player.id === playerId);
    const rankAfter = Object.values(after)
      .toSorted((a, b) => system.toNumber(b.rating) - system.toNumber(a.rating))
      .findIndex((x) => x.player.id === playerId);

    diffs.push({
      player: after[playerId].player,
      ratingBefore: ratingBefore ?? system.defaultRating,
      ratingAfter,
      rankBefore: rankBefore === -1 ? undefined : rankBefore,
      rankAfter: rankAfter,
    });
  }

  return diffs;
}

export function getRatingSystem(type: RatingSystemType): RatingSystem<Rating> {
  switch (type) {
    case "scoreDiff":
      return scoreDiff() as RatingSystem<Rating>;
    case "scoreAvg":
      return scoreAvg() as RatingSystem<Rating>;
    case "xp":
      return xp() as RatingSystem<Rating>;
    case "openskill":
      return openskill() as RatingSystem<Rating>;
    case "streakMultiplier":
      return streakMultiplier() as RatingSystem<Rating>;
    case "underdog":
      return underdog() as RatingSystem<Rating>;
    case "gameCount":
      return gameCount() as RatingSystem<Rating>;
    case "uniqueOpponentsBeaten":
      return uniqueOpponentsBeaten() as RatingSystem<Rating>;
    case "elo":
      return elo() as RatingSystem<Rating>;
    case "kitchenThermometer":
      return kitchenThermometer() as RatingSystem<Rating>;
  }
}

export function prettyRatingSystemType(ratingSystem: RatingSystemType): string {
  switch (ratingSystem) {
    case "openskill":
      return "OpenSkill";
    case "elo":
      return "ELO";
    case "xp":
      return "XP";
    case "scoreDiff":
      return "Score Difference";
    case "scoreAvg":
      return "Average Score";
    case "streakMultiplier":
      return "Streak Multiplier";
    case "underdog":
      return "Underdog";
    case "gameCount":
      return "Game Count";
    case "uniqueOpponentsBeaten":
      return "Unique Opponents Beaten";
    case "kitchenThermometer":
      return "Kitchen Thermometer";
  }
}

/**
 * Calculate rating and rank changes between two time periods.
 *
 * @param matches - All matches in the season.
 * @param cutoffDate - The date to compare against (e.g., 1 day ago, 1 week ago).
 * @param system - The rating system to use.
 * @returns Players with rating/rank changes.
 */

/* NEW IMPLEMENTATION BELOW - MORE EFFICIENT */
export function getTimeIntervalRatingDiff<TRating>(
  matches: Match[],
  cutoffDate: Date,
  system: RatingSystem<TRating>,
): PlayerWithRatingDiff<TRating>[] {
  // Sort FIRST.
  const sortedMatches = matches.toSorted(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );

  // Find index on SORTED array.
  const cutoffIndex = sortedMatches.findIndex(
    (m) => m.createdAt.getTime() > cutoffDate.getTime(),
  );

  // Handle edge case: all matches before cutoff.
  const actualCutoffIndex =
    cutoffIndex === -1 ? sortedMatches.length : cutoffIndex;

  const matchesBeforeCutoff = sortedMatches.slice(0, actualCutoffIndex);
  const matchesAfterCutoff = sortedMatches.slice(actualCutoffIndex);

  const ratingsBefore = matchesBeforeCutoff.reduce(
    (ratings, match) => getRatingsAfterMatch(ratings, match, system),
    {} as Record<string, PlayerWithRating<TRating>>,
  );

  // Continue from ratingsBefore (efficient!).
  const ratingsAfter = matchesAfterCutoff.reduce(
    (ratings, match) => getRatingsAfterMatch(ratings, match, system),
    ratingsBefore,
  );

  const allPlayerIds = Object.keys(ratingsAfter);
  return diffRatings(ratingsBefore, ratingsAfter, allPlayerIds, system);
}

export interface LineChartRaceSeries {
  playerId: string;
  name: string;
  points: { x: number; y: number | null; active?: boolean }[];
}

export function getLineChartRaceHistory<TRating>(
  matches: Match[],
  system: RatingSystem<TRating>,
  topN = 10,
): LineChartRaceSeries[] {
  if (matches.length === 0) return [];

  const sortedMatches = matches.toSorted(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );

  interface SeriesAccumulator {
    name: string;
    points: { x: number; y: number | null; active?: boolean }[];
    lastY: number | null;
  }

  const seriesByPlayerId: Record<string, SeriesAccumulator> = {};
  let ratings: Record<string, PlayerWithRating<TRating>> = {};

  for (const match of sortedMatches) {
    ratings = getRatingsAfterMatch(ratings, match, system);

    const ranked = Object.values(ratings).toSorted(
      (a, b) => system.toNumber(b.rating) - system.toNumber(a.rating),
    );

    const x = match.createdAt.getTime();

    ranked.forEach((entry, index) => {
      const rank = index + 1;
      const currentY: number | null =
        rank <= topN ? system.toNumber(entry.rating) : null;
      const existing = seriesByPlayerId[entry.player.id];
      const isParticipant = hasPlayer(match, entry.player.id);

      if (!existing) {
        if (currentY !== null) {
          seriesByPlayerId[entry.player.id] = {
            name: entry.player.name,
            points: [{ x, y: currentY, active: isParticipant }],
            lastY: currentY,
          };
        }
      } else if (existing.lastY !== currentY) {
        const isExit = existing.lastY !== null && currentY === null;
        const isEntry = existing.lastY === null && currentY !== null;

        if (isExit) {
          // Shoulder = the actual exit event; carries the active/passive flag.
          existing.points.push({ x, y: existing.lastY, active: isParticipant });
          existing.points.push({ x, y: null });
        } else if (isEntry) {
          existing.points.push({ x, y: currentY, active: isParticipant });
        } else {
          // Pure rating change within top-N — not an entry or exit event.
          existing.points.push({ x, y: currentY });
        }
        existing.lastY = currentY;
      }
    });
  }

  const finalX = sortedMatches[sortedMatches.length - 1].createdAt.getTime();
  for (const entry of Object.values(seriesByPlayerId)) {
    const last = entry.points[entry.points.length - 1];
    if (last.x !== finalX) {
      entry.points.push({ x: finalX, y: entry.lastY });
    }
  }

  return Object.entries(seriesByPlayerId).map(([playerId, entry]) => ({
    playerId,
    name: entry.name,
    points: entry.points,
  }));
}

export type TimeInterval = "today" | "daily" | "weekly" | "monthly";

export function getTimeIntervalCutoffDate(interval: TimeInterval): Date {
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);

  switch (interval) {
    case "today":
      break;
    case "daily":
      cutoff.setDate(cutoff.getDate() - 1);
      break;
    case "weekly":
      cutoff.setDate(cutoff.getDate() - 7);
      break;
    case "monthly":
      cutoff.setMonth(cutoff.getMonth() - 1);
      break;
  }

  return cutoff;
}

export const parseTimeInterval = (
  rawInterval: string | undefined,
): TimeInterval | undefined => {
  // Handle the three cases:
  // 1. No param (first load) → default to "today"
  // 2. interval=simple (user selected "No Changes") → undefined
  // 3. interval=today/daily/etc → use that value

  if (!isDefined(rawInterval)) return "today";
  if (rawInterval == "simple") return undefined;
  return rawInterval as TimeInterval;
};
