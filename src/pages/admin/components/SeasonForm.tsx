import { ratingSystemTypes, type Season } from "../../../db/schema/season";
import { prettyRatingSystemType } from "../../../lib/ratings/rating";

interface SeasonFormProps {
  formId: string;
  actionButtons: JSX.Element;
  amountOfSeasons?: number;
  season?: Season;
}

export const SeasonForm = ({
  formId,
  actionButtons,
  amountOfSeasons,
  season,
}: SeasonFormProps) => {
  let startAt = "";
  let endAt = "";

  if (season?.startAt) startAt = season.startAt.toISOString().split("T")[0];
  if (season?.endAt) endAt = season.endAt.toISOString().split("T")[0];

  return (
    <form
      id={formId}
      method="post"
      enctype="multipart/form-data"
      hx-ext="response-targets"
      hx-target-400="#errors"
    >
      <div class="mt-3 flex flex-col gap-3 py-2">
        <div class="flex w-full flex-col">
          <label for="seasonName" class="font-semibold">
            Season name
          </label>
          <input
            id="seasonName"
            name="seasonName"
            form={formId}
            class="rounded-sm px-2 py-1 text-black"
            type="text"
            value={season?.name ?? `Season ${amountOfSeasons ?? "name"}`}
          />
        </div>
        <div class="flex w-full flex-col">
          <label for="seasonStart" class="font-semibold">
            Start
          </label>
          <input
            id="seasonStart"
            name="seasonStart"
            form={formId}
            class="rounded-sm px-2 py-1 text-black"
            type="date"
            value={startAt}
          />
        </div>
        <div class="flex w-full flex-col">
          <label for="seasonEnd" class="font-semibold">
            End
          </label>
          <input
            id="seasonEnd"
            name="seasonEnd"
            form={formId}
            class="rounded-sm px-2 py-1 text-black"
            type="date"
            value={endAt}
          />
        </div>
        <div class="flex w-full flex-col">
          <label for="ratingSystemSelect" class="truncate font-semibold">
            Rating system
          </label>
          <select
            id="ratingSystemSelect"
            name="ratingSystem"
            form={formId}
            class="h-[34px] rounded-sm px-2 py-1 text-black"
          >
            {ratingSystemTypes.map((type) => {
              return (
                <option value={type} selected={season?.ratingSystem === type}>
                  {prettyRatingSystemType(type)}
                </option>
              );
            })}
          </select>
        </div>
        <div class="flex w-full flex-col">
          <label for="ratingEventSystemSelect" class="truncate font-semibold">
            Rating event system
          </label>
          <select
            id="ratingEventSystemSelect"
            name="ratingEventSystem"
            form={formId}
            class="h-[34px] rounded-sm px-2 py-1 text-black"
          >
            <option
              value="none"
              selected={season?.ratingEventSystem === "none"}
            >
              None
            </option>
            <option
              value="quest"
              selected={season?.ratingEventSystem === "quest"}
            >
              Quest
            </option>
          </select>
        </div>
      </div>
      <label for="allowOtherRatingSystems" class="mt-3 flex items-center gap-2">
        <input
          id="allowOtherRatingSystems"
          name="allowOtherRatingSystems"
          form={formId}
          class="h-4 w-4 rounded border-gray-600 bg-gray-700 text-teal-700 focus:ring-teal-700"
          type="checkbox"
          value="true"
          checked={season?.allowOtherRatingSystems ?? true}
        />
        <span class="truncate font-semibold">Allow other rating systems</span>
      </label>
      {actionButtons}
      <div id="errors" class="text-red-500"></div>
      {season && <input hidden name="seasonId" value={season.id.toString()} />}
    </form>
  );
};
