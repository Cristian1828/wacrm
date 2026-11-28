"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Bell, Menu, MessageSquare, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUnreadCounts } from "@/hooks/use-unread-counts";

interface MobileNavProps {
  /** Opens the full menu drawer (everything that does not fit in the bar). */
  onOpenMenu: () => void;
}

/**
 * Bottom tab bar for phones (hidden from `lg` up, where the sidebar is
 * always visible). It keeps the four places the owner checks all day one
 * thumb away and puts the unread-conversation count on the Inbox tab, so
 * "did someone write" is answered without opening anything.
 *
 * It hides itself while a conversation thread is open on the Inbox page
 * (the page sets `data-thread-open` on <html>): the composer needs the
 * bottom of the screen.
 */
export function MobileNav({ onOpenMenu }: MobileNavProps) {
  const t = useTranslations("MobileNav");
  const tNav = useTranslations("Sidebar");
  const pathname = usePathname();
  const { conversations: totalUnread, notifications: unreadNotifications } = useUnreadCounts();

  const tabs = [
    { href: "/inbox", label: t("inbox"), icon: MessageSquare, count: totalUnread },
    { href: "/notifications", label: t("notifications"), icon: Bell, count: unreadNotifications },
    { href: "/contacts", label: t("contacts"), icon: Users, count: 0 },
  ];

  return (
    <nav
      aria-label={tNav("primaryNav")}
      className="z-20 grid shrink-0 grid-cols-4 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden [html[data-thread-open]_&]:hidden"
    >
      {tabs.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 font-display text-[13px] font-semibold uppercase tracking-[0.08em] transition-colors",
              active ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {/* The active tab is marked by a lit bar on top, like a lamp over the platform. */}
            <span
              aria-hidden
              className={cn(
                "absolute inset-x-5 top-0 h-[3px] rounded-b-sm",
                active ? "bg-lamp" : "bg-transparent",
              )}
            />
            <span className="relative">
              <tab.icon className="size-[22px]" strokeWidth={active ? 2.4 : 2} />
              {tab.count > 0 && (
                <span
                  aria-label={String(tab.count)}
                  className="tabular absolute -right-3.5 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] bg-lamp px-1 font-display text-[13px] font-bold leading-none text-lamp-foreground"
                >
                  {tab.count > 99 ? "99+" : tab.count}
                </span>
              )}
            </span>
            {tab.label}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={onOpenMenu}
        className="flex min-h-16 flex-col items-center justify-center gap-1 px-1 font-display text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-foreground transition-colors hover:text-foreground"
      >
        <Menu className="size-[22px]" strokeWidth={2} />
        {t("more")}
      </button>
    </nav>
  );
}
