"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useTotalUnread } from "@/hooks/use-total-unread";
import { useUnreadNotifications } from "@/hooks/use-unread-notifications";

interface UnreadCounts {
  /** Conversations with at least one unread inbound message. */
  conversations: number;
  /** Unread in-app notifications. */
  notifications: number;
}

const UnreadCountsContext = createContext<UnreadCounts>({
  conversations: 0,
  notifications: 0,
});

/**
 * Owns the two unread counters for the whole app frame. The sidebar, the
 * phone tab bar and the tab title all show them; each of the underlying
 * hooks opens a named realtime channel, and Supabase refuses a second
 * `.on()` on a channel that already subscribed, so they must run once and
 * be shared rather than being called by every consumer.
 */
export function UnreadCountsProvider({ children }: { children: ReactNode }) {
  const conversations = useTotalUnread();
  const notifications = useUnreadNotifications();
  return (
    <UnreadCountsContext.Provider value={{ conversations, notifications }}>
      {children}
    </UnreadCountsContext.Provider>
  );
}

export function useUnreadCounts(): UnreadCounts {
  return useContext(UnreadCountsContext);
}
