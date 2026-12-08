/**
 * Derives a stable 2-4 letter ticker symbol from a player's name, with a deterministic
 * pseudo-ticker from the id when the name is too short to produce initials.
 */
function symbolFor(name: string, userId: string): string {
  const words = name
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  const base = words
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  if (base.length >= 2) {
    return base.slice(0, 4);
  }
  let hash = 7;
  for (const char of userId) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let fill = "";
  for (let i = 0; i < 4; i++) {
    fill += alphabet[(hash >>> (i * 5)) % alphabet.length];
  }
  return (base + fill).slice(0, 4);
}

/** Chip showing a player's ticker symbol beside their rating. */
export function TickerSymbol({
  name,
  userId,
}: {
  name: string;
  userId: string;
}): JSX.Element {
  return (
    <span class="mr-2 rounded bg-gray-700 px-1.5 py-0.5 text-xs font-bold tracking-wider text-gray-100">
      {symbolFor(name, userId)}
    </span>
  );
}
