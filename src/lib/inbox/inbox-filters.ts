import type { Conversation, ConversationStatus } from "@/types";

export const INBOX_FILTERS = [
  "all",
  "unread",
  "waiting",
  "unassigned",
  "expiring",
  "open",
  "pending",
  "closed",
] as const;

export type InboxFilter = (typeof INBOX_FILTERS)[number];

const WINDOW_MS = 24 * 60 * 60 * 1000;
const EXPIRING_WITHIN_MS = 2 * 60 * 60 * 1000;

export function parseInboxFilter(raw: string | null | undefined): InboxFilter {
  return (INBOX_FILTERS as readonly string[]).includes(raw ?? "")
    ? (raw as InboxFilter)
    : "all";
}

export function isAwaitingReply(c: Conversation): boolean {
  if (c.status === "closed" || !c.last_inbound_at) return false;
  if (!c.last_reply_at) return true;
  return new Date(c.last_reply_at).getTime() < new Date(c.last_inbound_at).getTime();
}

export function isWindowClosing(c: Conversation, now: number): boolean {
  if (!isAwaitingReply(c) || !c.last_inbound_at) return false;
  const closesAt = new Date(c.last_inbound_at).getTime() + WINDOW_MS;
  return closesAt > now && closesAt - now <= EXPIRING_WITHIN_MS;
}

function byOldestInbound(a: Conversation, b: Conversation): number {
  return (a.last_inbound_at ?? "").localeCompare(b.last_inbound_at ?? "");
}

export function applyInboxFilter(
  conversations: Conversation[],
  filter: InboxFilter,
  now: number,
): Conversation[] {
  switch (filter) {
    case "all":
      return conversations;
    case "unread":
      return conversations.filter((c) => c.unread_count > 0);
    case "waiting":
      return conversations.filter(isAwaitingReply).sort(byOldestInbound);
    case "expiring":
      return conversations.filter((c) => isWindowClosing(c, now)).sort(byOldestInbound);
    case "unassigned":
      return conversations.filter((c) => c.status === "open" && !c.assigned_agent_id);
    default:
      return conversations.filter((c) => c.status === (filter as ConversationStatus));
  }
}

/**
 * Whether a conversation counts as unread for ordering: it has unread
 * messages, or it is the one the agent just opened (see `keepUnreadId`).
 */
export function isUnreadForOrder(c: Conversation, keepUnreadId?: string | null): boolean {
  return c.unread_count > 0 || (keepUnreadId != null && c.id === keepUnreadId);
}

function byNewestMessage(a: Conversation, b: Conversation): number {
  return (b.last_message_at ?? "").localeCompare(a.last_message_at ?? "");
}

/**
 * Orders the chat list so conversations with unread messages always come
 * first, so nobody has to scroll to find who wrote.
 *
 * - Both groups (unread, then read) are ordered newest message first.
 * - `keepUnreadId` keeps the conversation the agent just opened inside the
 *   unread group while it is open. Opening a chat clears its unread count,
 *   and without this the row would jump to the read group under the
 *   agent's thumb in the middle of reading it.
 * - `preserveOrder` skips the recency sort (the "waiting" and "expiring"
 *   filters rank by how long a customer has waited) and only partitions,
 *   so the incoming order stays within each group.
 */
export function sortUnreadFirst(
  conversations: Conversation[],
  options: { keepUnreadId?: string | null; preserveOrder?: boolean } = {},
): Conversation[] {
  const { keepUnreadId = null, preserveOrder = false } = options;
  const ordered = preserveOrder
    ? conversations
    : [...conversations].sort(byNewestMessage);
  const unread: Conversation[] = [];
  const read: Conversation[] = [];
  for (const c of ordered) {
    (isUnreadForOrder(c, keepUnreadId) ? unread : read).push(c);
  }
  return [...unread, ...read];
}

/**
 * Remembers which chats were seen with unread messages, so the list can keep
 * the chat the agent just opened inside the unread group.
 *
 * Opening a chat clears its unread count in the same update that selects it,
 * so the list would otherwise only ever see it as read and the row would jump
 * to the read group under the agent's thumb. The returned set holds every chat
 * that is unread now, plus the open chat if it was already in `seen`. A chat
 * drops out once it is read and no longer open.
 */
export function updateSeenUnread(
  conversations: Conversation[],
  seen: ReadonlySet<string>,
  activeConversationId: string | null,
): Set<string> {
  const next = new Set<string>();
  for (const c of conversations) {
    if (c.unread_count > 0) next.add(c.id);
  }
  if (activeConversationId && seen.has(activeConversationId)) {
    next.add(activeConversationId);
  }
  return next;
}

export function sameIdSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) return false;
  for (const id of a) if (!b.has(id)) return false;
  return true;
}
