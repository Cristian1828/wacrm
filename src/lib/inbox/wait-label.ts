/**
 * Short, fixed-width label for how long ago a conversation's last message
 * was: "<1m", "4m", "59m", "1h", "23h", "1d", "99d". It feeds the
 * departure-board plates in the chat list, where every character sits in
 * its own cell, so it stays at most four characters long.
 */
export function waitLabel(fromIso: string | null | undefined, now: number): string {
  if (!fromIso) return "";
  const then = new Date(fromIso).getTime();
  if (Number.isNaN(then)) return "";
  const minutes = Math.floor(Math.max(0, now - then) / 60_000);
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.min(99, Math.floor(hours / 24))}d`;
}
