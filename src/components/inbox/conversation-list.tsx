"use client";

import { Fragment, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  CONVERSATION_SELECT,
  matchesContactFilters,
  normalizeConversations,
} from "@/lib/inbox/conversations";
import {
  applyInboxFilter,
  isAwaitingReply,
  isUnreadForOrder,
  sameIdSet,
  sortUnreadFirst,
  updateSeenUnread,
  type InboxFilter,
} from "@/lib/inbox/inbox-filters";
import { waitLabel } from "@/lib/inbox/wait-label";
import { FlapPlates } from "@/components/inbox/flap-plates";
import { cn } from "@/lib/utils";
import type { Conversation, ConversationStatus, Tag } from "@/types";
import { Search, ChevronDown, X, CheckCheck, Clock, CircleCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useLocale, useTranslations } from "next-intl";
import { getDateLocale } from "@/i18n/date-locale";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ConversationListProps {
  activeConversationId: string | null;
  onSelect: (conversation: Conversation) => void;
  conversations: Conversation[];
  onConversationsLoaded: (conversations: Conversation[]) => void;
  /**
   * Increment to force the fetch effect below to refire. The parent
   * bumps this on realtime reconnect / tab visibility → visible so the
   * list catches up on any events sent while the WS was disconnected
   * or the tab was throttled. Optional so existing callers keep working.
   */
  resyncToken?: number;
  initialFilter?: InboxFilter;
}

// Open is the normal state, so it draws nothing; only the exceptions get an
// icon. Icons, not dots: a dot would be mistaken for the unread lamp.
const STATUS_ICON: Partial<Record<ConversationStatus, typeof Clock>> = {
  pending: Clock,
  closed: CircleCheck,
};


export function ConversationList({
  activeConversationId,
  onSelect,
  conversations,
  onConversationsLoaded,
  resyncToken = 0,
  initialFilter = "all",
}: ConversationListProps) {
  const t = useTranslations("Inbox.conversationList");
  
  const FILTER_OPTIONS: { label: string; value: InboxFilter }[] = useMemo(() => [
    { label: t("filterAll"), value: "all" },
    { label: t("filterUnread"), value: "unread" },
    { label: t("filterWaiting"), value: "waiting" },
    { label: t("filterUnassigned"), value: "unassigned" },
    { label: t("filterExpiring"), value: "expiring" },
    { label: t("filterOpen"), value: "open" },
    { label: t("filterPending"), value: "pending" },
    { label: t("filterClosed"), value: "closed" },
  ], [t]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<InboxFilter>(initialFilter);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  const [loading, setLoading] = useState(true);
  // Ids of chats seen with unread messages. Opening a chat clears its unread
  // count (the parent does it while selecting the chat, in whatever order the
  // updates land), so the list remembers which chats WERE unread and keeps the
  // open one inside the unread group while it stays open: it must not jump
  // away under the agent's thumb. A chat opened by deep link arrives already
  // cleared, so it simply shows in the read group. An id is forgotten once
  // its chat is read and no longer open.
  const [seenUnread, setSeenUnread] = useState<ReadonlySet<string>>(() => new Set());
  const nextSeen = updateSeenUnread(conversations, seenUnread, activeConversationId);
  if (!sameIdSet(nextSeen, seenUnread)) setSeenUnread(nextSeen);
  const keepUnreadId =
    activeConversationId && nextSeen.has(activeConversationId)
      ? activeConversationId
      : null;
  // Contact-based filters (issue #272). Tags use OR logic (a conversation
  // matches if its contact carries any selected tag), consistent with
  // Broadcast audience filtering. Company is an exact match on the field.
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);

  // Keep the latest callback in a ref so the fetch effect below can
  // have a stable, empty-dep identity. Previously the fetch useCallback
  // depended on `onConversationsLoaded`, which depends on the parent's
  // `deepLinkConvId` — so every URL change (including one the parent
  // triggered via router.replace after a click) caused a fresh
  // conversations fetch. That extra refetch was the trigger for the
  // deep-link auto-select running a second time and wiping the active
  // thread's messages.
  // Mutation lives in an effect (not render) per React 19's refs rule;
  // the fetch runs once on mount so it's fine to read the slightly
  // older value — the very next render updates the ref for any
  // subsequent async completion.
  const onConversationsLoadedRef = useRef(onConversationsLoaded);
  useEffect(() => {
    onConversationsLoadedRef.current = onConversationsLoaded;
  });

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    (async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select(CONVERSATION_SELECT)
        .order("last_message_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        // Supabase errors have non-enumerable properties — log fields explicitly
        console.error("Failed to fetch conversations:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        });
        setLoading(false);
        return;
      }

      onConversationsLoadedRef.current(normalizeConversations(data ?? []));
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
    // `resyncToken` is included so the parent can force a refetch when
    // the realtime channel reconnects or the tab regains focus — catches
    // up on any events sent while the WS was disconnected or throttled.
  }, [resyncToken]);

  // Tag definitions for the filter picker — loaded once so labels/colours
  // stay stable regardless of which conversations happen to be loaded.
  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    (async () => {
      const { data } = await supabase.from("tags").select("*").order("name");
      if (!cancelled && data) setTags(data as Tag[]);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Company options are derived from the loaded conversations — there's no
  // separate companies table, and only companies with a live conversation
  // are worth offering as an inbox filter.
  const companies = useMemo(() => {
    const set = new Set<string>();
    for (const c of conversations) {
      const co = c.contact?.company?.trim();
      if (co) set.add(co);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [conversations]);

  const tagsById = useMemo(() => {
    const m = new Map<string, Tag>();
    for (const t of tags) m.set(t.id, t);
    return m;
  }, [tags]);

  const filtered = useMemo(() => {
    let result = applyInboxFilter(conversations, filter, now);

    // Contact-based filters (tags via OR logic, exact company match).
    if (selectedTagIds.length > 0 || selectedCompany !== null) {
      result = result.filter((c) =>
        matchesContactFilters(c, {
          tagIds: selectedTagIds,
          company: selectedCompany,
        })
      );
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((c) => {
        const name = c.contact?.name?.toLowerCase() ?? "";
        const phone = c.contact?.phone?.toLowerCase() ?? "";
        const lastMsg = c.last_message_text?.toLowerCase() ?? "";
        return name.includes(q) || phone.includes(q) || lastMsg.includes(q);
      });
    }

    // Unread chats always come first. `waiting` / `expiring` already rank by
    // how long the customer has waited, so those keep their order inside each
    // group. The open chat stays put while it is open (see sortUnreadFirst).
    return sortUnreadFirst(result, {
      keepUnreadId: keepUnreadId,
      preserveOrder: filter === "waiting" || filter === "expiring",
    });
  }, [conversations, filter, now, search, selectedTagIds, selectedCompany, keepUnreadId]);

  const toggleTag = useCallback((id: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  }, []);

  const clearContactFilters = useCallback(() => {
    setSelectedTagIds([]);
    setSelectedCompany(null);
  }, []);

  const hasContactFilters = selectedTagIds.length > 0 || selectedCompany !== null;

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearch(e.target.value);
    },
    []
  );

  const handleSelect = useCallback(
    (conv: Conversation) => {
      onSelect(conv);
    },
    [onSelect]
  );


  const unreadTotal = useMemo(
    () => conversations.filter((c) => c.unread_count > 0).length,
    [conversations],
  );
  const waitingTotal = useMemo(
    () => conversations.filter(isAwaitingReply).length,
    [conversations],
  );
  const filterCount = (value: InboxFilter): number | null => {
    if (value === "unread") return unreadTotal;
    if (value === "waiting") return waitingTotal;
    return null;
  };
  const shownUnread = useMemo(
    () => filtered.filter((c) => isUnreadForOrder(c, keepUnreadId)).length,
    [filtered, keepUnreadId],
  );

  const chipBase =
    "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium whitespace-nowrap transition-colors max-lg:h-11";
  const chipIdle = "border-border bg-card-2 text-muted-foreground hover:text-foreground";

  return (
    // w-full on mobile so the list occupies the whole viewport when it's
    // the single pane showing; fixed width on desktop where it shares the
    // row with the thread + contact sidebar.
    <div className="flex h-full w-full flex-col border-r border-border bg-card lg:w-[22rem]">
      {/* Search + filters */}
      <div className="space-y-2.5 border-b border-border px-3 pb-3 pt-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={handleSearchChange}
            placeholder={t("searchPlaceholder")}
            className="h-11 border-border bg-muted pl-9 text-base text-foreground placeholder-muted-foreground focus:border-primary/50 sm:text-sm"
          />
        </div>

        {/* One scrolling row of chips: the status filters, then the
            contact-based tag and company filters. */}
        <div className="-mx-3 flex items-center gap-2 overflow-x-auto px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FILTER_OPTIONS.map((opt) => {
            const count = filterCount(opt.value);
            const on = filter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(opt.value)}
                className={cn(
                  chipBase,
                  on ? "border-lamp bg-lamp text-lamp-foreground" : chipIdle,
                )}
              >
                {opt.label}
                {count != null && count > 0 && (
                  <span
                    className={cn(
                      "tabular rounded-[4px] px-1.5 font-display text-[14px] font-bold leading-5",
                      on ? "bg-black/15" : "bg-lamp text-lamp-foreground",
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}

          {tags.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  chipBase,
                  selectedTagIds.length > 0 ? "border-primary text-primary" : chipIdle,
                )}
              >
                {t("tags")}
                {selectedTagIds.length > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-[4px] bg-primary px-1 text-[13px] font-bold text-primary-foreground">
                    {selectedTagIds.length}
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="max-h-64 w-56 border-border bg-popover"
              >
                {tags.map((t) => (
                  <DropdownMenuCheckboxItem
                    key={t.id}
                    checked={selectedTagIds.includes(t.id)}
                    onCheckedChange={() => toggleTag(t.id)}
                    className="text-sm text-popover-foreground"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: t.color }}
                      />
                      <span className="truncate">{t.name}</span>
                    </span>
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {companies.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  chipBase,
                  "max-w-44",
                  selectedCompany ? "border-primary text-primary" : chipIdle,
                )}
              >
                <span className="truncate">{selectedCompany ?? t("company")}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="max-h-64 w-56 border-border bg-popover"
              >
                <DropdownMenuItem
                  onClick={() => setSelectedCompany(null)}
                  className={cn(
                    "text-sm",
                    selectedCompany === null ? "text-primary" : "text-popover-foreground",
                  )}
                >
                  {t("allCompanies")}
                </DropdownMenuItem>
                {companies.map((co) => (
                  <DropdownMenuItem
                    key={co}
                    onClick={() => setSelectedCompany(co)}
                    className={cn(
                      "text-sm",
                      selectedCompany === co ? "text-primary" : "text-popover-foreground",
                    )}
                  >
                    <span className="truncate">{co}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {hasContactFilters && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedTagIds.map((id) => {
              const tag = tagsById.get(id);
              return (
                <button
                  key={id}
                  onClick={() => toggleTag(id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-muted px-2.5 text-xs text-foreground hover:bg-muted/70"
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: tag?.color ?? "var(--muted-foreground)" }}
                  />
                  <span className="max-w-24 truncate">{tag?.name ?? t("tags")}</span>
                  <X className="h-3.5 w-3.5" />
                </button>
              );
            })}
            {selectedCompany && (
              <button
                onClick={() => setSelectedCompany(null)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-muted px-2.5 text-xs text-foreground hover:bg-muted/70"
              >
                <span className="max-w-24 truncate">{selectedCompany}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              onClick={clearContactFilters}
              className="h-8 px-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              {t("clearAll")}
            </button>
          </div>
        )}
      </div>

      {/* Conversation items.
          `min-h-0` is load-bearing: a flex child defaults to
          min-height:auto, so without it this ScrollArea grows to fit
          every conversation instead of shrinking to the remaining
          space — the list then overflows and gets clipped by the
          parent's overflow-hidden with no scrollbar (issue #229). */}
      <ScrollArea className="min-h-0 flex-1">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
            {filter === "unread" && !search.trim() && !hasContactFilters ? (
              <>
                <CheckCheck className="h-6 w-6 text-status-good" />
                <p className="font-display text-lg font-semibold uppercase tracking-wide text-foreground">
                  {t("noUnreadTitle")}
                </p>
                <p className="text-sm text-muted-foreground">{t("noUnreadHint")}</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{t("noConversations")}</p>
            )}
          </div>
        ) : (
          <div className="flex flex-col">
            {filtered.map((conv, i) => {
              const unread = isUnreadForOrder(conv, keepUnreadId);
              const prevUnread =
                i > 0 ? isUnreadForOrder(filtered[i - 1], keepUnreadId) : null;
              // Section headings only when unread chats exist; a list of
              // only-read chats needs no heading.
              const showHeading = shownUnread > 0 && (i === 0 || unread !== prevUnread);
              return (
                <Fragment key={conv.id}>
                  {showHeading && (
                    <div
                      className={cn(
                        "sticky top-0 z-10 flex items-center gap-2 border-b border-border bg-card px-4 py-1.5 font-display text-[13px] font-semibold uppercase tracking-[0.14em]",
                        unread ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {unread && <span aria-hidden className="size-2 rounded-full bg-lamp" />}
                      {unread ? t("sectionUnread") : t("sectionRead")}
                      {unread && <span className="tabular text-muted-foreground">{shownUnread}</span>}
                    </div>
                  )}
                  <ConversationItem
                    conversation={conv}
                    unread={unread}
                    now={now}
                    isActive={conv.id === activeConversationId}
                    onSelect={handleSelect}
                    t={t}
                  />
                </Fragment>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

interface ConversationItemProps {
  conversation: Conversation;
  unread: boolean;
  now: number;
  isActive: boolean;
  onSelect: (conversation: Conversation) => void;
  t: ReturnType<typeof useTranslations>;
}

function ConversationItem({
  conversation,
  unread,
  now,
  isActive,
  onSelect,
  t,
}: ConversationItemProps) {
  const dateLocale = getDateLocale(useLocale());
  const contact = conversation.contact;
  const displayName = contact?.name || contact?.phone || t("unknown");
  const initials = displayName.charAt(0).toUpperCase();

  const handleClick = useCallback(() => {
    onSelect(conversation);
  }, [onSelect, conversation]);

  const plates = waitLabel(conversation.last_message_at, now);
  const timeAgo = conversation.last_message_at
    ? formatDistanceToNow(new Date(conversation.last_message_at), {
        locale: dateLocale,
        addSuffix: true,
      })
    : "";
  const StatusIcon = STATUS_ICON[conversation.status];
  const statusLabel = StatusIcon
    ? t(conversation.status === "pending" ? "filterPending" : "filterClosed")
    : "";

  return (
    <button
      onClick={handleClick}
      aria-current={isActive ? "true" : undefined}
      className={cn(
        "flex min-h-[76px] w-full items-center gap-3 border-b border-border px-3 py-2.5 text-left transition-colors",
        unread ? "bg-lamp-soft hover:bg-lamp-soft/70" : "hover:bg-muted/60",
        isActive && "bg-accent ring-1 ring-inset ring-ring",
      )}
    >
      {/* Lamp: lit while the customer is waiting on us. */}
      <span
        aria-hidden
        className={cn(
          "size-2.5 shrink-0 rounded-full",
          unread ? "bg-lamp ring-2 ring-lamp/35" : "border border-border",
        )}
      />

      {/* Avatar */}
      <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-secondary font-display text-xl font-semibold text-foreground">
        {contact?.avatar_url ? (
          <img
            src={contact.avatar_url}
            alt={displayName}
            className="size-11 rounded-lg object-cover"
          />
        ) : (
          initials
        )}
      </div>

      {/* Name + last message */}
      <div className="min-w-0 flex-1">
        <span
          className={cn(
            "block truncate font-display text-[18px] font-semibold uppercase leading-tight tracking-wide",
            unread ? "text-foreground" : "text-foreground/85",
          )}
        >
          {displayName}
        </span>
        <p
          className={cn(
            "mt-0.5 truncate text-[13px] leading-snug",
            unread ? "font-medium text-foreground" : "text-muted-foreground",
          )}
        >
          {conversation.last_message_text || t("noMessagesYet")}
        </p>
      </div>

      {/* Wait plates + unread count */}
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <FlapPlates label={plates} title={timeAgo} lit={unread} />
        <div className="flex items-center gap-1.5">
          {StatusIcon && (
            <StatusIcon
              className="size-4 text-muted-foreground"
              aria-label={statusLabel}
              role="img"
            />
          )}
          {conversation.unread_count > 0 && (
            <span
              className="tabular inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-lamp px-1.5 font-display text-[15px] font-bold leading-none text-lamp-foreground"
              aria-label={t("unreadBadge", { count: conversation.unread_count })}
            >
              {conversation.unread_count}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
