import { type Season } from "../../../db/schema/season";
import { cn } from "../../../lib/utils";
import { SeasonForm } from "./SeasonForm";

interface SeasonModalProps {
  id: string;
  closeEvent: string;
  title: string;
  formId: string;
  actionButtons: JSX.Element;
  season?: Season;
  amountOfSeasons?: number;
}

export const SeasonModal = ({
  id,
  closeEvent,
  title,
  formId,
  actionButtons,
  season,
  amountOfSeasons,
}: SeasonModalProps) => {
  return (
    <div
      id={id}
      class={cn(
        "fixed bottom-0 left-0 right-0 top-0 z-40 backdrop-brightness-50",
        "flex flex-col items-center justify-center",
      )}
      _={`on ${closeEvent} remove me`}
    >
      <div
        class="absolute bottom-0 left-0 right-0 top-0 -z-50"
        _={`on click trigger ${closeEvent}`}
      />
      <div class="-z-20 w-[80%] max-w-[600px] rounded-md bg-slate-800 p-4 text-white shadow-md lg:p-8">
        <h1 class="mb-4 text-2xl font-semibold">{title}</h1>
        <SeasonForm
          formId={formId}
          season={season}
          amountOfSeasons={amountOfSeasons}
          actionButtons={actionButtons}
        />
      </div>
    </div>
  );
};
