import { isDefined } from "../utils";
import {
  type MatchWithRatings,
  type PlayerWithRating,
  type RatingSystem,
} from "./rating";

export type NetWorthRating = number;

export function netWorth(): RatingSystem<NetWorthRating> {
  /*
    ScoreDiff treated as currency: every point of the score differential is
    money moving from the losing team to the winning team, split evenly among
    the winners' seats. A 2v2 win by 6 pays each winner +3 and costs each
    loser -3. Draws move no money. The leaderboard is then a net-worth
    ranking: a luck-free, zero-sum balance sheet.
  */

  return {
    type: "netWorth",
    defaultRating: 0,

    rateMatch(
      match: MatchWithRatings<NetWorthRating>,
    ): PlayerWithRating<NetWorthRating>[] {
      const whiteTeam = [match.whitePlayerOne, match.whitePlayerTwo].filter(
        isDefined,
      );

      const blackTeam = [match.blackPlayerOne, match.blackPlayerTwo].filter(
        isDefined,
      );

      if (match.result === "Draw") {
        // No winner, no money changes hands.
        return [...whiteTeam, ...blackTeam];
      }

      const winningTeam = match.result === "White" ? whiteTeam : blackTeam;
      const losingTeam = match.result === "White" ? blackTeam : whiteTeam;

      const payment = match.scoreDiff / winningTeam.length;

      const winningTeamAfter = winningTeam.map((user) => ({
        player: user.player,
        rating: user.rating + payment,
      }));

      const losingTeamAfter = losingTeam.map((user) => ({
        player: user.player,
        rating: user.rating - payment,
      }));

      return [...winningTeamAfter, ...losingTeamAfter];
    },

    toNumber(rating: NetWorthRating) {
      return rating;
    },

    // Share-price flavoured display: every player is a listed company.
    toString(rating: NetWorthRating) {
      const abs = Math.abs(rating).toLocaleString("en-US", {
        maximumFractionDigits: 1,
      });
      return rating < 0 ? `-$${abs}` : `$${abs}`;
    },

    equals(a: NetWorthRating | undefined, b: NetWorthRating | undefined) {
      return a === b;
    },
  };
}
