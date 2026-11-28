"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useUnreadCounts } from "@/hooks/use-unread-counts";

const PREFIX = /^\(\d+\)\s/;

/**
 * Puts the unread-conversation count in the browser tab title, "(3) Inbox
 * — wacrm", so a pinned tab or a phone's tab switcher shows that someone
 * wrote without opening the app. Headless; renders nothing.
 */
export function UnreadTitle() {
  const { conversations: total } = useUnreadCounts();
  const pathname = usePathname();

  useEffect(() => {
    // Next writes the page title after navigation, so re-apply on the next
    // frame instead of racing it.
    const apply = () => {
      const base = document.title.replace(PREFIX, "");
      document.title = total > 0 ? `(${total}) ${base}` : base;
    };
    const frame = requestAnimationFrame(apply);
    const late = window.setTimeout(apply, 400);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(late);
    };
  }, [total, pathname]);

  return null;
}
