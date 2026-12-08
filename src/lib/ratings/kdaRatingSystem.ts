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
      if (rating.wins === 0) return 1;
      if (rating.losses === 0) return 0;
      return rating.wins / rating.losses;
    },

    toString(rating: KdaRating) {
      return `${rating.wins}/${rating.losses}/${rating.draws}`;
    },

    equals(a: KdaRating | undefined, b: KdaRating | undefined) {
      return (
        this.toNumber(a ?? this.defaultRating) ===
        this.toNumber(b ?? this.defaultRating)
      );
    },
  };
}
