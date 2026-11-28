---
name: wacrm — Tablero de Salidas
description: A departure-board look for a one-owner WhatsApp inbox, built phone-first. Black flap plates, a steel frame, and an amber lamp that lights whatever is waiting.
colors:
  lamp: "oklch(0.82 0.17 78)"
  lamp-foreground: "oklch(0.17 0.02 78)"
  plate: "oklch(0.1 0.003 250)"
  plate-foreground: "oklch(0.96 0.005 85)"
  plate-edge: "oklch(0.34 0.006 250)"
  night-ground: "oklch(0.145 0.004 250)"
  night-card: "oklch(0.185 0.004 250)"
  night-text: "oklch(0.955 0.008 85)"
  night-muted-text: "oklch(0.72 0.01 85)"
  night-border: "oklch(0.32 0.006 250)"
  day-ground: "oklch(0.955 0.006 90)"
  day-card: "oklch(0.985 0.004 90)"
  day-text: "oklch(0.19 0.008 85)"
  day-muted-text: "oklch(0.45 0.012 85)"
  day-border: "oklch(0.86 0.01 90)"
  day-primary-deep-amber: "oklch(0.52 0.12 68)"
  status-good-night: "oklch(0.74 0.17 150)"
  status-critical-night: "oklch(0.66 0.2 25)"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "0.025em"
  plate:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  section-label:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    letterSpacing: "0.14em"
rounded:
  plate: "3px"
  chip: "6px"
  row-tile: "8px"
spacing:
  row-min-height: "76px"
  touch-min: "44px"
  gutter: "12px"
components:
  conversation-row:
    backgroundColor: "{colors.night-card}"
    textColor: "{colors.night-text}"
    height: "76px"
    padding: "10px 12px"
  conversation-row-unread:
    backgroundColor: "oklch(0.82 0.17 78 / 0.1)"
  flap-plate:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.plate-foreground}"
    rounded: "{rounded.plate}"
    height: "24px"
  filter-chip-active:
    backgroundColor: "{colors.lamp}"
    textColor: "{colors.lamp-foreground}"
    rounded: "{rounded.chip}"
    height: "40px"
  agent-bubble:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.plate-foreground}"
---

# Design System: wacrm — Tablero de Salidas

## 1. Overview

**Creative North Star: "The departure board."** wacrm is one person's WhatsApp inbox, read in short glances on a phone. The interface behaves like a station departure board: rows are live entities ranked by who is waiting, columns never move, and the only thing that lights up is what needs attention. Everything else is quiet matte black or daylight paper.

The world lends four things and nothing else: **type** (a condensed sans in capitals), **palette** (black plates, steel, one amber lamp), **density** (fixed columns, 76px rows) and **one signature move** (the wait time set one character per flap plate). It never supplies the layout, navigation or controls: those stay the standard ones a phone user already knows (a bottom tab bar, scrolling chips, a search field, tappable rows).

Dark is the board at night. Light is the same concourse in daylight, not a recolour: the ground becomes warm steel-paper, but the flap plates stay black and the lamp stays amber, so both modes read as the same object.

**Key characteristics:** unread comes first and is lit; amber means "someone is waiting" and nothing else; sent messages are black plates, never amber; phone first (row min-height 76px, targets at least 40-44px); tabular numerals everywhere a number changes.

## 2. Colors

The palette is restrained: tinted neutrals plus one lamp. Amber never decorates; it is the state colour for "waiting on you".

### Primary
- **Lamp** (`oklch(0.82 0.17 78)`): the lit lamp. Fills only: unread-row lamp dot, unread counters, the active filter chip, the active tab bar marker, text selection. Always paired with `lamp-foreground`, a near-black.
- **Deep amber** (`oklch(0.52 0.12 68)`): in light mode the accent used for text and links (`--primary`), because bright amber text on a light ground fails contrast. In dark mode `--primary` is the lamp itself.

### Neutral
- **Plate** (`oklch(0.1 0.003 250)`, edge `oklch(0.34 0.006 250)`): matte black flap plates. Used for wait-time cells and for the agent's own message bubbles in both modes.
- **Night ground / card** (`oklch(0.145 0.004 250)` / `oklch(0.185 0.004 250)`): the board at night. Text `oklch(0.955 0.008 85)`, secondary text `oklch(0.72 0.01 85)`.
- **Day ground / card** (`oklch(0.955 0.006 90)` / `oklch(0.985 0.004 90)`): the concourse by daylight. Text `oklch(0.19 0.008 85)`, secondary `oklch(0.45 0.012 85)`.

### Status
Good (green), warning (amber, used only for pending conversations), critical (red). Each has a night and a day value; the day values are darker so they pass contrast on paper.

### Named rules
**The Lamp Rule.** Amber appears only where a person is waiting or something is selected. Never as a decorative accent, and never on the agent's own outgoing messages.
**The Same-Object Rule.** Light and dark share structure, plates and lamp; only the ground and text swap.

## 3. Typography

**Display font:** Barlow Condensed (500/600/700), capitals with 0.025em tracking, for contact names, section labels, tab-bar labels, counters and plates.
**Body font:** Inter, for message text, inputs and anything read at length.

- **Display** (600, 18px, 1.15): contact names in the chat list, always uppercase.
- **Plate** (600, 15px, tabular): one character per cell.
- **Section label** (600, 13px, 0.14em, uppercase): "SIN LEER 3" / "LEÍDOS" separators and tab-bar labels.
- **Body** (400-500, 13-14px): previews and messages. Inputs are 16px on phones so iOS does not zoom.

**The Tabular Rule.** Any number that changes (counts, wait times) uses tabular figures so columns do not jitter.

## 4. Layout

Phone first, one pane at a time below `lg`: the list, or the thread; the thread hides the bottom tab bar so the composer owns the bottom edge. From `lg` up the sidebar, a 22rem list, the thread and the contact panel sit side by side.

The list is a table in disguise: **lamp dot, avatar tile, name over preview, plates over counter.** Columns are fixed so the eye scans straight down. Unread rows are grouped under a sticky "SIN LEER n" heading, read rows under "LEÍDOS". Order inside each group is newest message first, and unread always outranks read.

Heights use `dvh` (the real visible viewport on phones), never `vh`.

## 5. Elevation & Depth

Flat. Depth comes from tonal layers (ground, card, plate) and 1px borders, not shadows. The only soft glow-like treatment is the lamp dot's 2px ring at 35% (a lit bulb), nothing else glows.

## 6. Shapes

Rectilinear, like hardware: plates 3px, filter chips and counters 5-6px, avatar tiles 8px. No pills and no fully round shapes except the lamp dot and status dots.

## 7. Components

- **Conversation row:** 76px minimum, hairline divider, whole row is the tap target. Unread: tinted ground, lit lamp dot, name at full strength, preview medium weight, amber plates and an amber counter. Read: no tint, hollow lamp, muted preview, white-on-black plates dimmed.
- **Flap plates:** `FlapPlates` renders a label (`<1m`, `4m`, `1h`, `1d`) one character per black cell with a hinge line. Lit (amber text) while the chat is unread. Accessible name is the full phrase ("hace 4 minutos").
- **Filter chips:** one horizontally scrolling row (all, unread, waiting reply, unassigned, window closing, open, pending, closed, then tag and company). Active chip is lamp-filled; "Sin leer" and "Esperan respuesta" carry live counts.
- **Bottom tab bar (phones):** Bandeja, Avisos, Contactos, Panel, Más. The active tab shows a lamp bar on top; Bandeja and Avisos carry counters. Hidden while a thread is open.
- **Message bubbles:** customer bubbles use the muted surface; the agent's are black plates with a plate edge. Links in plates are lamp-coloured, links elsewhere use the accent.
- **Empty states:** "Todo al día" with a check mark when there is nothing unread.

## 8. Do's and Don'ts

**Do**
- Keep unread conversations first, in every filter except the two urgency-ranked ones (waiting, window closing), which keep their order inside each group.
- Use `bg-lamp` / `text-lamp-foreground` for fills and a darker token (`text-primary`) for amber text on light grounds.
- Keep the opened chat in the unread group while it stays open.
- Test every change at 390px and in both modes.

**Don't**
- Don't use amber for decoration or for outgoing bubbles.
- Don't add shadows or gradients; depth is tonal.
- Don't use `dark:` utilities for new work: modes switch by `html[data-mode]`, and the legacy `dark:` variant is not wired to it. Use tokens.
- Don't put a side-stripe on rows; the lamp dot carries the state.
