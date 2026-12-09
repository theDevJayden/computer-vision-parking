---
version: alpha
name: Bento Light
description: Light, card-based UI for a camera parking monitor. Rounded bento cards, one big number, and frosted-glass controls over the lot photo.
colors:
  canvas: "#F2F4F7"
  surface: "#FFFFFF"
  surface-muted: "#F2F4F7"
  line: "#E4E7EC"
  text: "#101828"
  text-muted: "#475467"
  text-faint: "#98A2B3"
  primary: "#1F6FEB"
  primary-soft: "#E8F0FE"
  on-primary: "#FFFFFF"
  accent: "#D4F25A"
  on-accent: "#101828"
  free: "#067647"
  free-soft: "#E3F8EE"
  free-fill: "rgba(23,178,106,0.36)"
  low: "#B54708"
  low-soft: "#FEF0DC"
  occupied: "#D92D20"
  occupied-soft: "#FDECEA"
  free-bright: "#17B26A"
  low-bright: "#F79009"
  occupied-bright: "#F04438"
  media: "#0C111D"
  on-media: "#FFFFFF"
  on-media-muted: "#CDD5DF"
  glass: "rgba(12,17,29,0.42)"
  glass-line: "rgba(255,255,255,0.28)"
  glass-selected: "#FFFFFF"
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 64px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: -0.03em
  sign:
    fontFamily: Plus Jakarta Sans
    fontSize: 280px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: -0.04em
  title:
    fontFamily: Plus Jakarta Sans
    fontSize: 17px
    fontWeight: 700
  label:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: 600
  body:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.45
  data:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: 600
    fontFeature: tnum
  stat:
    fontFamily: Plus Jakarta Sans
    fontSize: 26px
    fontWeight: 800
    fontFeature: tnum
rounded:
  sm: 10px
  md: 16px
  lg: 24px
  pill: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
elevation:
  card: "0 1px 2px rgba(16,24,40,0.05), 0 4px 14px rgba(16,24,40,0.06)"
  float: "0 8px 24px rgba(16,24,40,0.18)"
motion:
  quick:
    duration: 150ms
    timingFunction: ease-out
components:
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: 16px
    elevation: "{elevation.card}"
  media-card:
    backgroundColor: "{colors.media}"
    rounded: "{rounded.lg}"
  glass-pill:
    backgroundColor: "{colors.glass}"
    borderColor: "{colors.glass-line}"
    textColor: "{colors.on-media}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    blur: 24px
  status-pill:
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: 4px 10px
  button:
    typography: "{typography.title}"
    rounded: "{rounded.pill}"
    borderWidth: 2px
    borderColor: "{colors.text}"
    shadow: "0 4px 0 {colors.text}"
    iconBadge: 30px
  brand-mark:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    size: 36px
  ring-gauge:
    size: 92px
    stroke: 10px
    trackColor: "{colors.surface-muted}"
  overlay-free:
    backgroundColor: "{colors.free-fill}"
    borderColor: "{colors.free-bright}"
    rounded: 6px
  overlay-selected:
    borderColor: "{colors.glass-selected}"
    rounded: 6px
---

# Bento Light

## Overview

The app answers one question: how many spots are free right now. It is used by a guard on a laptop, by students on a phone, and on a screen at the lot entrance.

The look follows current dashboard and mobile app design (bento grids, as in Apple's product pages, Linear, and many 2025–2026 Dribbble dashboards; iOS 26 glass controls). Data sits in white rounded cards on a soft grey canvas. The lot photo sits in its own dark, rounded card, and the controls on top of it are frosted glass, so the photo stays visible behind them.

Rules of thumb:
- One number matters most: free spots. It is the largest text on every layout.
- Status is never colour alone. Each status also has a word, an icon, or a fill-vs-outline difference.
- Light for data, dark for media. The photo and the sign screen use `media`; everything else is light.

## Colors

- **Canvas and cards** (`canvas`, `surface`, `surface-muted`, `line`): the page is `canvas`, cards are `surface`, and wells inside cards (tracks, chips, tiles) are `surface-muted`. Cards are separated by space, not borders.
- **Primary blue** (`primary`, `primary-soft`) is the brand, primary buttons, the selected row, and the chart. It never means a status.
- **Status:** `free` green, `low` orange, `occupied` red, each with a `-soft` tint for pill and tile backgrounds. These are the only status colours. On light surfaces the hues are dark enough for text to pass WCAG AA (4.5:1) on white. On `media` (the photo and the sign screen) use the `-bright` versions, because the dark hues disappear on a dark background.
- **Media** (`media`, `on-media`, `on-media-muted`): the dark card behind the photo or camera, and the sign screen.
- **Glass** (`glass`, `glass-line`, `glass-selected`): controls over the photo. `glass` is the tint on top of the blur, and also the fallback fill where blur is not available. `glass-selected` (white) marks the selected bay on the photo.
- **Accent lime** (`accent`, `on-accent`) is the playful pop colour: the selected glass segment, the Sign and demo-photo buttons, and the icon badge on empty screens. Text on it is always `on-accent` (dark). Like primary blue, it never means a status.
- Text on light: `text` for content, `text-muted` for labels, `text-faint` for hints only. Never use `text-faint` for something the user must read.

## Typography

- **Plus Jakarta Sans** (SIL Open Font License, loaded with `expo-font`) for everything. It is a geometric sans designed in Jakarta, with tall numerals that stay readable at 280 px on the sign screen.
- Weights: 500 body, 600 labels and data, 700 titles, 800 numbers.
- Numbers that change (counts, times) use tabular figures so they do not jitter.
- Labels are sentence case, not uppercase: "Spots free", not "SPOTS FREE".

## Layout

- **Wide screens (768 px and up):** a 16 px canvas margin. The media card is on the left (flex 3). The panel is on the right (380 px, min 320) and scrolls.
- **Narrow screens:** the media card is on top, 12 px from the edges and below the safe area. The panel scrolls below it.
- **Panel order is fixed:** header, hero card (count, status, ring), stat cards, chart card, zones card, spots card. The most-read items come first.
- Cards use 16 px padding and a 12 px gap. Spacing comes only from the `spacing` scale.

## Elevation & Depth

Cards use the soft `card` shadow. Floating things (alert toast, glass controls) use `float`. The sign screen covers everything.

## Shapes

Everything is rounded:
- `lg` for cards and the media card.
- `md` for tiles and inner panels.
- `sm` for the brand mark and bay chips.
- `pill` for buttons, status pills, glass controls and toasts.
- Overlay boxes on the photo use a small 6 px radius, so they still read as parking bays.

## Glass controls

Controls over the photo (Live camera / Photo switch, Change photo, the photo badge, Hide boxes) are frosted glass: a blur of the photo behind, a `glass` tint, a 1 px `glass-line` border, and white text with an icon. The selected segment is a solid `accent` pill with dark text.

Platforms:
- **iOS:** native blur.
- **Web:** CSS `backdrop-filter`.
- **Android 12 and up:** `expo-blur`'s `dimezisBlurViewSdk31Plus`, which blurs the photo through a `BlurTargetView`.
- **Older Android, and the live camera preview:** the plain `glass` tint, which is still readable.

## Buttons

Buttons are deliberately funky, in the neo-brutalist style of current consumer apps:
- a pill with a 2 px `text` outline;
- a hard `0 4px 0` shadow in the same colour, so the button looks like a key;
- the icon sits in a 30 px round badge at the left.

When pressed, the button moves down and the shadow shrinks to 1 px, like a key being pressed. On the dark media card and the sign screen, the outline and shadow are white.

Variants:
- **primary:** blue fill, white text, white badge with a blue icon. Use it for the main action.
- **accent:** lime fill, dark text, dark badge with a lime icon. Use it for fun or secondary actions (Sign, Use demo photo, Open Settings).
- **secondary:** white fill, dark text, `primary-soft` badge.

`sm` (24 px badge, 3 px shadow) is for header buttons. Glass controls over the photo stay glass; they do not use this style.

## Icons

- **Feather** line icons (MIT, via `@expo/vector-icons`) at 13–18 px, matching the stroke weight of Plus Jakarta Sans.
- Every button has an icon. Card headings have one in a round `primary-soft` badge. Status pills use check and x icons. The toast uses alert-octagon or check-circle.
- Icons are decorative: the text next to them carries the meaning, so they are hidden from screen readers.

## Logo

- The mark is a white **"P"** (Plus Jakarta Sans ExtraBold) with a hard `text` (ink) shadow offset down and right, framed by four lime `accent` **detection-box corners**, on `primary` blue. The P says parking; the corners say the camera finds it. The ink shadow matches the funky buttons.
- Source: `app/assets/logo.svg` (1024 px box). In the app it is `Logo` (`react-native-svg`, same paths), used in the panel header at 36 px with `rounded-sm` corners.
- App icon: full-bleed blue square (the OS rounds it). Android adaptive icon: the mark at 64 % on transparent over a blue background, so it stays inside the 66 dp safe circle, plus a one-colour monochrome version for themed icons. Splash: the same mark on `primary` blue. Favicon: the rounded tile.
- Keep the mark as drawn: no other colours, no outline around the tile, and no text inside it. Next to text, use the name "ReadyToPark" in `title` type.

## Motion & Micro-interaction

Keep it minimal. The count updates in place without animating, because a counting animation would show numbers that are not real. Press states use `quick` (opacity 0.7).

## Voice & Content Strategy

- Short, plain words: "Spots free", "Full", "Almost full", "Live", "Offline".
- Errors say what happened and are not technical where possible: "Timed out after 8s", "Server error: HTTP 500".
- Demo data is always labelled ("Demo photo", "demo data").

## Components

- **Header:** a 36 px blue rounded brand mark with a white "P", the app name in `title`, and the connection line under it (dot, "Live", "updated 3s ago"). An `accent` `sm` button "Sign" with a maximize icon sits on the right.
- **Hero card:** "Spots free" in `label`, the count in `display` and the status colour, and a `status-pill` under it (soft tint, status colour text, dot). On the right is a `ring-gauge` showing % occupied, with the percentage in its centre and "full" under it. "47 of 52 occupied" sits at the bottom in `body`.
- **Stat cards:** two side-by-side cards, Occupied and Total spots, each a `label` over a `stat` number.
- **Chart card:** "Free spots today". Each hour is a rounded `surface-muted` track holding a bar in `primary` at 35% opacity. The current hour is solid `primary` and the busiest hour is `low`.
- **Zone tile:** a `surface-muted` tile with the zone letter, free/total, and a thin progress bar in the status colour. A full zone uses `occupied-soft`.
- **Spot row:** a bay chip (`surface-muted`, `sm` radius, bay number in `data`), a status pill with a check or x icon (Free or Occupied), and the duration right-aligned. The selected row gets a `primary-soft` background.
- **Overlay box:** free bays are filled `free-fill` with a 2 px `free-bright` border and a ✓. Occupied bays are a 1.5 px `occupied-bright` outline. The selected bay gets a 3 px white border.
- **Sign mode:** a full `media` screen with a blue "P" plate, the number in `sign` type and the `-bright` status colour, and "spots free" or "Full".
- **Alert toast:** a pill in `free` or `occupied` with an icon, white text and the `float` shadow, centred near the top.
- **Card heading:** `title` text after a 30 px round `primary-soft` badge holding a `primary` icon.
- **Empty screens on the media card** (choose a photo, camera access): a tilted lime icon badge, a white title, a short `on-media-muted` line, and funky buttons.

## Do's and Don'ts

- Do keep free spots the largest number on screen.
- Do pair every status colour with a word or icon.
- Do put glass only over the photo. On white cards, use solid surfaces.
- Don't add new colours. Pick one from the tokens, or add a token here first.
- Don't use the brand blue to mean free or occupied.
- Do give every button an icon.
- Don't animate the count.
