import { type RESULT } from "../lib/matchStatistics";
import { type Rating, type RatingSystem } from "../lib/ratings/rating";
import { LeaderboardRowHtml } from "./LeaderboardRow";

export const LeaderboardTableHtml = ({
  rows,
  ratingSystem,
  isCurrentSeason,
}: {
  rows: {
    userId: string;
    rank: number;
    name: string;
    rating: Rating;
    ratingBefore?: Rating;
    rankBefore?: number;
    lastPlayed: Date;
    latestPlayerResults: {
      winStreak: number;
      loseStreak: number;
      results: RESULT[];
    };
  }[];
  ratingSystem: RatingSystem<Rating>;
  isCurrentSeason: boolean;
}) => (
  <>
    <div class="flex flex-col items-center justify-center">
      <div class="w-full overflow-x-auto rounded-lg shadow-md">
        <table class="w-full table-fixed text-left text-sm text-gray-400">
          <thead class="bg-gray-700 text-xs uppercase text-gray-400">
            <tr>
              <th
                scope="col"
                class="w-12 px-1 py-3 pl-2 md:w-16 md:px-3 lg:px-6"
              >
                Rank
              </th>
              <th scope="col" class="px-1 py-3 md:px-3 lg:px-6">
                Name
              </th>
              <th scope="col" class="w-28 px-1 py-3 md:w-64 md:px-3 lg:px-6">
                Rating
              </th>
            </tr>
          </thead>
          <tbody id="nextPageData">
            {rows.map((row) => (
              <LeaderboardRowHtml
                {...row}
                ratingSystem={ratingSystem}
                isCurrentSeason={isCurrentSeason}
                isLowestRanked={row.rank === rows.length}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </>
);
