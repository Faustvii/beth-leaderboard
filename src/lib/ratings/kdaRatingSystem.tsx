import { isDefined } from "../utils";
import {
  type MatchWithRatings,
  type PlayerWithRating,
  type RatingSystem,
} from "./rating";

export interface KdaRating {
  wins: number;
  losses: number;
  draws: number;
}

export function kda(): RatingSystem<KdaRating> {
  return {
    type: "kda",
    defaultRating: { wins: 0, losses: 0, draws: 0 },

    rateMatch(
      match: MatchWithRatings<KdaRating>,
    ): PlayerWithRating<KdaRating>[] {
      if (match.result === "Draw") {
        return [
          match.whitePlayerOne,
          match.whitePlayerTwo,
          match.blackPlayerOne,
          match.blackPlayerTwo,
        ]
          .filter(isDefined)
          .map((p) => ({
            player: p.player,
            rating: { ...p.rating, draws: p.rating.draws + 1 },
          }));
      }

      let winners =
        match.result === "Black"
          ? [match.blackPlayerOne, match.blackPlayerTwo].filter(isDefined)
          : [match.whitePlayerOne, match.whitePlayerTwo].filter(isDefined);

      let losers =
        match.result === "Black"
          ? [match.whitePlayerOne, match.whitePlayerTwo].filter(isDefined)
          : [match.blackPlayerOne, match.blackPlayerTwo].filter(isDefined);

      winners = winners.map((p) => ({
        player: p.player,
        rating: { ...p.rating, wins: p.rating.wins + 1 },
      }));

      losers = losers.map((p) => ({
        player: p.player,
        rating: { ...p.rating, losses: p.rating.losses + 1 },
      }));

      return [...winners, ...losers];
    },

    toNumber(rating: KdaRating) {
      if (rating.wins === 0) return 0;
      if (rating.losses === 0) return rating.wins;
      return rating.wins / rating.losses;
    },

    toVisual(rating: KdaRating, _ratingBefore: KdaRating | undefined) {
      const ratio =
        rating.losses === 0
          ? rating.wins > 0
            ? "∞"
            : "0.00"
          : (rating.wins / rating.losses).toFixed(2);

      const stat = (
        emoji: string,
        label: string,
        value: number,
        color: string,
      ): JSX.Element => (
        <span
          title={label}
          class={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-sm font-bold ring-1 ring-inset ${color}`}
        >
          <span class="text-xs leading-none">{emoji}</span>
          {value}
        </span>
      );

      return (
        <span class="inline-flex items-center gap-1 whitespace-nowrap">
          {stat(
            "🏆",
            "Wins",
            rating.wins,
            "bg-green-500/15 text-green-400 ring-green-500/30",
          )}
          {stat(
            "💀",
            "Losses",
            rating.losses,
            "bg-red-500/15 text-red-400 ring-red-500/30",
          )}
          {stat(
            "🤝",
            "Draws",
            rating.draws,
            "bg-slate-500/15 text-slate-300 ring-slate-500/30",
          )}
          <span
            title="Win/Loss ratio"
            class="font-mono ml-0.5 rounded-md bg-primary/20 px-1.5 py-0.5 text-xs font-bold text-primary ring-1 ring-inset ring-primary/40"
          >
            {ratio}
          </span>
        </span>
      );
    },
  };
}
