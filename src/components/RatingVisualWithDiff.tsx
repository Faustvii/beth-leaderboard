import { DiffIcon } from "./DiffIcon";

export function RatingVisualWithDiff({
  ratingLabel,
  rating,
  ratingBefore,
}: {
  ratingLabel: string;
  rating: number;
  ratingBefore: number | undefined;
}): JSX.Element {
  return (
    <>
      <span>{ratingLabel}</span>
      <DiffIcon before={ratingBefore} after={rating} isHigherBetter={true} />
    </>
  );
}
