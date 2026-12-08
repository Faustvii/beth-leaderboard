/** Green/red delta chip showing a stock's price change in dollars. */
export function TickerDelta({
  before,
  after,
}: {
  before: number | undefined;
  after: number;
}): JSX.Element | null {
  if (before == null) return null;

  const diff = after - before;
  if (diff === 0) return null;

  const isUp = diff > 0;

  return (
    <span class={["pl-1", isUp ? "text-green-500" : "text-red-500"].join(" ")}>
      {isUp ? "▲" : "▼"}${Math.abs(diff).toFixed(2)}
    </span>
  );
}
