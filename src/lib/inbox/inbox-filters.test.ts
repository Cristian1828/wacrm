import { describe, expect, it } from "vitest";
import type { Conversation } from "@/types";
import {
  applyInboxFilter,
  isAwaitingReply,
  isWindowClosing,
  parseInboxFilter,
  sameIdSet,
  sortUnreadFirst,
  updateSeenUnread,
} from "./inbox-filters";

const NOW = Date.parse("2026-10-16T12:00:00Z");
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

function conv(id: string, patch: Partial<Conversation> = {}): Conversation {
  return {
    id,
    user_id: "u",
    contact_id: `c-${id}`,
    status: "open",
    unread_count: 0,
    created_at: ago(2000),
    updated_at: ago(1),
    ...patch,
  };
}

describe("parseInboxFilter", () => {
  it("accepts every known filter and falls back to all", () => {
    expect(parseInboxFilter("waiting")).toBe("waiting");
    expect(parseInboxFilter("expiring")).toBe("expiring");
    expect(parseInboxFilter("bogus")).toBe("all");
    expect(parseInboxFilter(null)).toBe("all");
  });
});

describe("isAwaitingReply", () => {
  it("is true when the customer spoke last", () => {
    expect(isAwaitingReply(conv("a", { last_inbound_at: ago(10) }))).toBe(true);
    expect(isAwaitingReply(conv("b", { last_inbound_at: ago(10), last_reply_at: ago(20) }))).toBe(true);
  });

  it("is false once someone replied, or the chat is closed", () => {
    expect(isAwaitingReply(conv("a", { last_inbound_at: ago(20), last_reply_at: ago(10) }))).toBe(false);
    expect(isAwaitingReply(conv("b", { status: "closed", last_inbound_at: ago(10) }))).toBe(false);
    expect(isAwaitingReply(conv("c"))).toBe(false);
  });

  it("does not use unread_count, which resets when anyone opens the chat", () => {
    expect(isAwaitingReply(conv("a", { unread_count: 3 }))).toBe(false);
    expect(isAwaitingReply(conv("b", { unread_count: 0, last_inbound_at: ago(5) }))).toBe(true);
  });
});

describe("isWindowClosing", () => {
  it("flags waiting chats whose 24 h window ends within 2 h", () => {
    expect(isWindowClosing(conv("a", { last_inbound_at: ago(23 * 60) }), NOW)).toBe(true);
    expect(isWindowClosing(conv("b", { last_inbound_at: ago(20 * 60) }), NOW)).toBe(false);
    expect(isWindowClosing(conv("c", { last_inbound_at: ago(25 * 60) }), NOW)).toBe(false);
  });

  it("ignores chats that already got a reply", () => {
    expect(
      isWindowClosing(conv("a", { last_inbound_at: ago(23 * 60), last_reply_at: ago(60) }), NOW),
    ).toBe(false);
  });
});

describe("applyInboxFilter", () => {
  const list = [
    conv("recent", { last_inbound_at: ago(5) }),
    conv("old", { last_inbound_at: ago(90), assigned_agent_id: "agent-1" }),
    conv("answered", { last_inbound_at: ago(60), last_reply_at: ago(30) }),
    conv("pending", { status: "pending", assigned_agent_id: "agent-1" }),
    conv("unread", { unread_count: 2, assigned_agent_id: "agent-1" }),
  ];

  it("lists waiting chats oldest first", () => {
    expect(applyInboxFilter(list, "waiting", NOW).map((c) => c.id)).toEqual(["old", "recent"]);
  });

  it("lists open chats nobody is assigned to", () => {
    expect(applyInboxFilter(list, "unassigned", NOW).map((c) => c.id)).toEqual(["recent", "answered"]);
  });

  it("keeps the existing unread and status filters", () => {
    expect(applyInboxFilter(list, "unread", NOW).map((c) => c.id)).toEqual(["unread"]);
    expect(applyInboxFilter(list, "pending", NOW).map((c) => c.id)).toEqual(["pending"]);
    expect(applyInboxFilter(list, "all", NOW)).toBe(list);
  });

  it("does not reorder the caller's array", () => {
    const before = list.map((c) => c.id);
    applyInboxFilter(list, "waiting", NOW);
    expect(list.map((c) => c.id)).toEqual(before);
  });
});

describe("sortUnreadFirst", () => {
  const list = [
    conv("read-new", { last_message_at: ago(1) }),
    conv("unread-old", { unread_count: 2, last_message_at: ago(500) }),
    conv("read-old", { last_message_at: ago(300) }),
    conv("unread-new", { unread_count: 1, last_message_at: ago(10) }),
  ];
  const ids = (cs: Conversation[]) => cs.map((c) => c.id);

  it("puts unread first, newest first inside each group", () => {
    expect(ids(sortUnreadFirst(list))).toEqual([
      "unread-new",
      "unread-old",
      "read-new",
      "read-old",
    ]);
  });

  it("does not mutate its input", () => {
    const copy = [...list];
    sortUnreadFirst(list);
    expect(list).toEqual(copy);
  });

  it("keeps the opened conversation in the unread group after its count clears", () => {
    const opened = list.map((c) =>
      c.id === "unread-new" ? { ...c, unread_count: 0 } : c,
    );
    expect(ids(sortUnreadFirst(opened, { keepUnreadId: "unread-new" }))[0]).toBe("unread-new");
    expect(ids(sortUnreadFirst(opened))[0]).toBe("unread-old");
  });

  it("only partitions when preserveOrder is set", () => {
    const waiting = [
      conv("a", { last_message_at: ago(1) }),
      conv("b", { unread_count: 1, last_message_at: ago(900) }),
      conv("c", { unread_count: 1, last_message_at: ago(5) }),
    ];
    expect(ids(sortUnreadFirst(waiting, { preserveOrder: true }))).toEqual(["b", "c", "a"]);
  });

  it("treats missing timestamps as oldest", () => {
    const l = [conv("x"), conv("y", { last_message_at: ago(3) })];
    expect(ids(sortUnreadFirst(l))).toEqual(["y", "x"]);
  });
});

describe("updateSeenUnread", () => {
  const unreadA = conv("a", { unread_count: 2 });
  const readB = conv("b");

  it("collects the chats that are unread now", () => {
    expect([...updateSeenUnread([unreadA, readB], new Set(), null)]).toEqual(["a"]);
  });

  it("keeps the open chat after opening clears its unread count", () => {
    const seen = updateSeenUnread([unreadA, readB], new Set(), null);
    const afterOpen = [{ ...unreadA, unread_count: 0 }, readB];
    expect([...updateSeenUnread(afterOpen, seen, "a")]).toEqual(["a"]);
  });

  it("forgets the chat once another chat is open", () => {
    const seen = new Set(["a"]);
    const afterOpen = [{ ...unreadA, unread_count: 0 }, readB];
    expect(updateSeenUnread(afterOpen, seen, "b").size).toBe(0);
    expect(updateSeenUnread(afterOpen, seen, null).size).toBe(0);
  });

  it("does not start tracking a chat that was never unread", () => {
    expect(updateSeenUnread([readB], new Set(), "b").size).toBe(0);
  });

  it("compares id sets by content", () => {
    expect(sameIdSet(new Set(["a", "b"]), new Set(["b", "a"]))).toBe(true);
    expect(sameIdSet(new Set(["a"]), new Set(["b"]))).toBe(false);
    expect(sameIdSet(new Set(["a"]), new Set(["a", "b"]))).toBe(false);
  });
});
