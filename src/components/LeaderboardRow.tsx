import { getIsItChristmas } from "../controllers/holidays/christmas";
import { isDateOlderThanNDays } from "../lib/dateUtils";
import { RESULT } from "../lib/matchStatistics";
import { type Rating, type RatingSystem } from "../lib/ratings/rating";
import { cn, hashCode } from "../lib/utils";
import { DiffIcon } from "./DiffIcon";
import { HxButton } from "./HxButton";
import { Rank } from "./Rank";
import { getRatingVisuals } from "./ratingVisuals";

export const LeaderboardRowHtml = ({
  userId,
  rank,
  name,
  rating,
  ratingBefore,
  ratingSystem,
  rankBefore,
  lastPlayed,
  latestPlayerResults,
  isCurrentSeason,
  isLowestRanked,
}: {
  userId: string;
  rank: number;
  name: string;
  rating: Rating;
  ratingBefore?: Rating;
  ratingSystem: RatingSystem<Rating>;
  rankBefore?: number;
  lastPlayed: Date;
  latestPlayerResults: {
    winStreak: number;
    loseStreak: number;
    results: RESULT[];
  };
  isCurrentSeason: boolean;
  isLowestRanked: boolean;
}) => {
  const { loseStreak, results, winStreak } = latestPlayerResults;
  const streak = Math.max(winStreak, loseStreak);
  const isWinStreak = !!winStreak;

  return (
    <tr class="border-b border-gray-700 bg-gray-800">
      <td class="px-1 py-4 pl-2 md:px-3 lg:px-6">
        <Rank rank={rank} isLowestRanked={isLowestRanked} />
        <DiffIcon before={rankBefore} after={rank} isHigherBetter={false} />
      </td>
      <td class="grid grid-cols-12 items-center gap-3 whitespace-nowrap px-1 py-4 font-medium text-white md:flex md:px-3 lg:px-6">
        <div class="col-span-2">
          <WinLoseStreak
            lastPlayed={lastPlayed}
            streak={streak}
            isWinStreak={isWinStreak}
            isCurrentSeason={isCurrentSeason}
          />
        </div>
        <UserIcon userId={userId} />
        <div class="col-span-8 flex flex-col gap-0 text-left">
          <HxButton
            class="w-44 overflow-hidden truncate whitespace-nowrap text-left md:w-full"
            hx-get={`/profile/${userId}`}
          >
            {name}
          </HxButton>
          <LatestResults latestPlayerResults={results} />
        </div>
      </td>
      <td class="px-1 py-4 md:px-3 lg:px-6">
        <span class="inline-flex items-center">
          {getRatingVisuals(ratingSystem.type).Cell?.({
            row: {
              userId,
              name,
              rating,
              ratingBefore,
              lastPlayed,
              latestPlayerResults,
            },
            ratingSystem,
          })}
        </span>
      </td>
    </tr>
  );
};

const UserIcon = ({ userId }: { userId: string }) => {
  if (getIsItChristmas()) {
    const userHashcode = hashCode(userId);

    const isGrinch = userHashcode === 447356100;
    if (isGrinch) {
      return (
        <div class="relative col-span-2">
          <img
            class={cn(
              "absolute",
              "md:-left-2 md:-top-8 md:h-16 md:w-16",
              "-left-1 -top-4 h-10 w-10",
            )}
            src="/static/grinch"
            loading="lazy"
          />
          <img
            class="mr-1 inline-block h-8 w-8 rounded-full ring-2 ring-gray-700 lg:mr-3"
            src={`/static/user/${userId}/small`}
            loading="lazy"
          />
        </div>
      );
    }

    const pictureId = Math.abs(userHashcode) % 5;
    return (
      <div class="relative col-span-2">
        <img
          class={cn(
            "absolute",
            "md:-left-2 md:-top-10 md:h-16 md:w-16",
            "-left-1 -top-5 h-8 w-8",
          )}
          src={`/static/santa-hat/${pictureId}`}
          loading="lazy"
        />
        <img
          class="mr-1 inline-block h-8 w-8 rounded-full ring-2 ring-gray-700 lg:mr-3"
          src={`/static/user/${userId}/small`}
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <img
      class="col-span-2 mr-1 inline-block h-8 w-8 rounded-full ring-2 ring-gray-700 lg:mr-3 lg:h-8 lg:w-8"
      src={`/static/user/${userId}/small`}
      loading="lazy"
    />
  );
};

export const WinLoseStreak = ({
  streak,
  isWinStreak,
  lastPlayed,
  isCurrentSeason,
}: {
  lastPlayed: Date | undefined;
  streak: number | undefined;
  isWinStreak: boolean;
  isCurrentSeason: boolean;
}) => {
  if (isCurrentSeason && lastPlayed && isDateOlderThanNDays(lastPlayed, 7)) {
    return <span class="pr-2 text-2xl">💤</span>;
  }
  if (streak && streak === 5) {
    return <span class="pr-2 text-2xl">{isWinStreak ? "🤑" : "🗑️"}</span>;
  }
  if (streak && streak >= 3) {
    return <span class="pr-2 text-2xl">{isWinStreak ? "🔥" : "❄️"}</span>;
  }
  return <span class="invisible pr-2 text-2xl">〰️</span>;
};

export const LatestResults = ({
  latestPlayerResults,
}: {
  latestPlayerResults: RESULT[];
}) => {
  return (
    <div class="flex gap-2">
      {latestPlayerResults?.map((res) => {
        if (res === RESULT.WIN) {
          return <span>✅</span>;
        } else if (res === RESULT.LOSS) {
          return <span>❌</span>;
        } else {
          return <span>⬜</span>;
        }
      })}
    </div>
  );
};
