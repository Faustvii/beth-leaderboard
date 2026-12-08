import { DiffIcon } from "../../components/DiffIcon";
import { isDefined } from "../utils";
import { openskill } from "./openskillRatingSystem";
import {
  type MatchWithRatings,
  type PlayerWithRating,
  type Rating,
  type RatingSystem,
} from "./rating";

/**
 * A rating system that wraps another rating system and remembers the numeric rating of every match
 * a player played in. The number of times a player's rating passed zero drives the leaderboard
 * ordering, and `toVisual` shows that count next to an inline sparkline of the rating's history.
 *
 * The actual rating math is delegated to the wrapped system - see `heartbeatRatingSystem()` below.
 */
export interface HeartbeatRating {
  current: Rating;
  history: number[];
}

export function heartbeatRatingSystem(): RatingSystem<HeartbeatRating> {
  // The wrapped system is the only thing that decides how ratings move - swap
  // this line for `elo()`, `xp()`, etc. to change the heartbeat's source.
  const underlying = openskill() as RatingSystem<Rating>;

  const toPlainRating = (
    player: PlayerWithRating<HeartbeatRating>,
  ): PlayerWithRating<Rating> => ({
    player: player.player,
    rating: player.rating.current,
  });

  return {
    type: "heartbeat",
    defaultRating: {
      current: underlying.defaultRating,
      history: [],
    },

    rateMatch(
      match: MatchWithRatings<HeartbeatRating>,
    ): PlayerWithRating<HeartbeatRating>[] {
      const plainMatch: MatchWithRatings<Rating> = {
        ...match,
        whitePlayerOne: toPlainRating(match.whitePlayerOne),
        whitePlayerTwo: match.whitePlayerTwo
          ? toPlainRating(match.whitePlayerTwo)
          : null,
        blackPlayerOne: toPlainRating(match.blackPlayerOne),
        blackPlayerTwo: match.blackPlayerTwo
          ? toPlainRating(match.blackPlayerTwo)
          : null,
      };

      return underlying.rateMatch(plainMatch).map((result) => {
        const previousHistory =
          [
            match.whitePlayerOne,
            match.whitePlayerTwo,
            match.blackPlayerOne,
            match.blackPlayerTwo,
          ]
            .filter(isDefined)
            .find((player) => player.player.id === result.player.id)?.rating
            .history ?? [];

        return {
          player: result.player,
          rating: {
            current: result.rating,
            history: [...previousHistory, underlying.toNumber(result.rating)],
          },
        };
      });
    },

    // The heartbeat: how many times the rating line passed zero.
    toNumber(rating: HeartbeatRating) {
      let count = 0;
      for (let i = 1; i < rating.history.length; i++) {
        if (rating.history[i - 1] < 0 !== rating.history[i] < 0) {
          count++;
        }
      }
      return count;
    },

    toVisual(
      rating: HeartbeatRating,
      ratingBefore: HeartbeatRating | undefined,
    ) {
      return (
        <span>
          <Sparkline values={rating.history} />
          <span class="ml-2">{this.toNumber(rating)}</span>
          <DiffIcon
            before={
              isDefined(ratingBefore) ? this.toNumber(ratingBefore) : undefined
            }
            after={this.toNumber(rating)}
            isHigherBetter={true}
          />
        </span>
      );
    },
  };
}

/** Tiny inline SVG sparkline for a player's rating history. */
export function Sparkline({
  values,
  width = 72,
  height = 18,
}: {
  values: number[];
  width?: number;
  height?: number;
}) {
  if (values.length < 2) return null;

  // Keep y = 0 in view at all times (e.g. an OpenSkill ordinal of 0), even when
  // the rating never crosses it, so the zero line always fits on the plot.
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min || 1;

  const yFor = (value: number) =>
    height - 2 - ((value - min) / range) * (height - 4);

  const yZero = yFor(0);

  const plotPoints = values.map((value, i) => ({
    x: (i / (values.length - 1)) * (width - 2) + 1,
    value,
  }));

  // Walk segment by segment and split any piece that crosses y = 0, so the
  // line is green above zero and red below zero.
  const toPointStr = (point: { x: number; value: number }) =>
    `${point.x.toFixed(1)},${yFor(point.value).toFixed(1)}`;

  const emitSegment = (
    runs: string[][],
    from: { x: number; value: number },
    to: { x: number; value: number },
  ) => {
    const currentRun = runs[runs.length - 1];
    const fromStr = toPointStr(from);
    if (currentRun?.[currentRun.length - 1] === fromStr) {
      currentRun.push(toPointStr(to));
    } else {
      runs.push([fromStr, toPointStr(to)]);
    }
  };

  const greenRuns: string[][] = [];
  const redRuns: string[][] = [];
  for (let i = 0; i < plotPoints.length - 1; i++) {
    const from = plotPoints[i];
    const to = plotPoints[i + 1];
    const fromIsBelowZero = from.value < 0;

    if (fromIsBelowZero === to.value < 0) {
      // Same side of zero: a single coloured segment.
      if (fromIsBelowZero) {
        emitSegment(redRuns, from, to);
      } else {
        emitSegment(greenRuns, from, to);
      }
      continue;
    }

    // Crosses zero: split at the exact crossing point on the zero line.
    const t = (0 - from.value) / (to.value - from.value);
    const crossing = { x: from.x + t * (to.x - from.x), value: 0 };
    if (fromIsBelowZero) {
      emitSegment(redRuns, from, crossing);
      emitSegment(greenRuns, crossing, to);
    } else {
      emitSegment(greenRuns, from, crossing);
      emitSegment(redRuns, crossing, to);
    }
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      class="inline-block align-middle"
      aria-hidden="true"
    >
      <line
        x1="1"
        y1={yZero.toFixed(1)}
        x2={(width - 1).toFixed(1)}
        y2={yZero.toFixed(1)}
        stroke="#6b7280"
        stroke-width="1"
        stroke-linecap="round"
      />
      {greenRuns.map((points) => (
        <polyline
          points={points.join(" ")}
          fill="none"
          stroke="#22c55e"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      ))}
      {redRuns.map((points) => (
        <polyline
          points={points.join(" ")}
          fill="none"
          stroke="#ef4444"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      ))}
    </svg>
  );
}
