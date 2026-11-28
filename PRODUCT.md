# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primarily one person: the owner of a streaming-subscription business in Peru, who runs wacrm from a phone, in short glances throughout the day. Occasionally a second person (their partner) uses it too. The main job is not conversation but checking: did a customer write, who, and have I answered. Secondary: answer from a phone, glance at message delivery of automatic notifications. Interface language is Spanish.

## Product Purpose
wacrm is the shared inbox for the business's WhatsApp Business number (Meta Cloud API). Automatic payment, renewal and credential notifications are sent through it by the Flujo backend, and customers reply to the same number. Success means no customer who writes goes unanswered: unread conversations are impossible to miss and always at the top of the chat list, and delivery of outgoing messages is visible.

## Positioning
A self-hosted, one-owner WhatsApp inbox wired to the owner's own billing backend (conversations, templates and delivery state in one place, plus a Telegram alert when someone writes), rather than a generic multi-agent support suite.

## Operating Context
- Next.js 16 / React 19 / Tailwind 4 app (fork of the open-source wacrm), Supabase backend, deployed on Vercel.
- Theme system already exists in `src/app/globals.css`: two orthogonal dimensions, MODE (light/dark) and ACCENT, applied through CSS variables and a boot script in `src/app/layout.tsx`.
- The flujo-backend (FastAPI) sends WhatsApp templates through wacrm's public API and wacrm forwards each first inbound message to a Telegram assistant bot via a signed webhook.
- Most use is on a phone (about 390px wide), under all kinds of light; desktop is secondary.

## Capabilities and Constraints
- Inbox with filters (all, unread, waiting reply, unassigned, window expiring, open, pending, closed), conversation thread, composer with quick replies (text, interactive, image) and templates, contact side panel with tags.
- Contacts, templates (Meta approval), broadcasts, flows, automations, AI agents, pipelines, dashboard, notifications, settings and API keys. Behaviour and data model must stay untouched.
- WhatsApp formatting (*bold*, _italic_, ~strike~) and clickable links in messages are owner-made features and must be preserved.
- Must work in light and dark mode with no half-finished screens, and be fully usable at 390px.
- Customer-visible copy must never use the word "IPTV"; this is also kept out of the UI.

## Brand Commitments
No existing logo or identity beyond the wacrm fork's defaults. The owner dislikes the current look and wants a different design and colour system. Three screenshots were supplied as quality references (a light admin table with a left rail, an events portal with a deep blue rail, and an agent-builder canvas with a green accent): they set the craft bar and the clarity of structure, not the world to copy.

## Evidence on Hand
No customer testimonials, metrics or brand assets. Real data lives in Supabase (about 600 conversations, 7,600 messages, 7 templates).

## Product Principles
1. Unread comes first, everywhere: in order, in colour, in the tab title and in the sidebar.
2. Phone first: every control reachable with a thumb, nothing overlaps, little scrolling.
3. Checking beats chatting: the list tells the whole story (who, what, how long ago, answered or not) without opening anything.
4. Light and dark are equals: neither is a recolour of the other.
5. Keep what works: functions, data and the owner's own additions stay intact.

## Accessibility & Inclusion
Readable contrast in both modes (WCAG AA minimum for text), touch targets of at least 44px on the phone, respect reduced motion.
