---
version: alpha
name: Lot Signage
description: Dark, high-contrast UI for a camera-based parking monitor, styled after parking signs and painted lot markings.
colors:
  asphalt: "#14161A"
  surface: "#1D2025"
  surface-raised: "#272B31"
  line: "#353A41"
  text: "#F3F2EE"
  text-muted: "#A4A8AF"
  text-faint: "#6C717A"
  primary: "#1F6FEB"
  on-primary: "#FFFFFF"
  marking: "#FFC629"
  on-marking: "#14161A"
  free: "#2FD27A"
  free-fill: "rgba(47,210,122,0.38)"
  low: "#FF8A3D"
  occupied: "#F2554C"
  occupied-fill: "#3A1C1C"
  overlay-scrim: "rgba(20,22,26,0.82)"
typography:
  display:
    fontFamily: Barlow Condensed
    fontSize: 120px
    fontWeight: 800
    lineHeight: 1
  sign:
    fontFamily: Barlow Condensed
    fontSize: 300px
    fontWeight: 800
    lineHeight: 1
  title:
    fontFamily: Barlow Condensed
    fontSize: 22px
    fontWeight: 600
    letterSpacing: 0.04em
  label:
    fontFamily: Barlow Condensed
    fontSize: 14px
    fontWeight: 600
    letterSpacing: 0.12em
  body:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
  data:
    fontFamily: system-ui
    fontSize: 13px
    fontWeight: 600
    fontFeature: tnum
rounded:
  none: 0px
  sm: 3px
  md: 6px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
motion:
  quick:
    duration: 150ms
    timingFunction: ease-out
components:
  brand-mark:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    size: 28px
  status-tag:
    textColor: "{colors.on-marking}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: 6px 12px
  bay-number:
    backgroundColor: "{colors.asphalt}"
    textColor: "{colors.marking}"
    typography: "{typography.data}"
    rounded: "{rounded.none}"
    width: 44px
  zone-plate:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: 8px 12px
  overlay-free:
    backgroundColor: "{colors.free-fill}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
  overlay-selected:
    backgroundColor: "{colors.marking}"
    rounded: "{rounded.none}"
---

# Lot Signage

## Overview

The app is read from a distance: by a guard glancing at a laptop, or on a screen at the lot entrance. The look borrows from what drivers already read without thinking. The blue "P" parking sign is the brand mark. Painted yellow bay lines mark anything the user picked. Big condensed numbers work like a sign over the entrance.

The site is the flat outdoor lot at Binus, filmed from the 3rd floor, and it has yellow bay lines. So the app's yellow matches what is on the camera feed.

Rules of thumb:
- One number matters most: free spots. It is the largest thing on every layout.
- Status is never colour alone. Each status also has a word, an icon, or a fill-vs-outline difference.
- Dark, because the feed is a photo of grey asphalt, and a light panel next to it glares.

## Colors

- **Asphalt** (`asphalt`, `surface`, `surface-raised`) is the background family. Each step up is one level of nesting, never more than three.
- **Sign blue** (`primary`) is only for the brand mark and primary buttons. It does not mean a status.
- **Marking yellow** (`marking`) means "selected" or "look here": the selected bay, the section tick, focus. It never means "almost full".
- **Status:** `free` green, `low` orange, `occupied` red. These are the only status colours. "Almost full" is orange, so it is not confused with marking yellow.
- Text on asphalt: `text` for content, `text-muted` for labels, `text-faint` for hints. Never use `text-faint` for something the user must read.

## Typography

- **Barlow Condensed** (SIL Open Font License, loaded with `expo-font`) is for anything sign-like: the big count, sign mode, section labels, zone letters. Condensed letters keep the number big on a narrow phone.
- **System font** is for running text and lists, so the app does not wait on fonts for body copy.
- Numbers that change (times, counts in lists) use tabular figures so rows do not jitter.
- Labels are uppercase with wide tracking, like painted road text.

## Layout

- Wide screens (768 px and up): the feed on the left (3/4), the panel on the right (min 300 px).
- Narrow screens: the feed on top, the panel below and scrollable.
- The panel order is fixed: header, count, occupancy, chart, zones, spot list. The most-read items come first.
- Spacing comes only from the `spacing` scale. Sections are split by a 1 px `line` rule, not by cards.

## Elevation & Depth

Flat. There are no shadows except the alert banner and the sign-mode screen, which sit above everything. Depth comes from the asphalt steps.

## Shapes

Square corners, like sign plates and painted boxes: `none` for bays, tags and overlay boxes, and `sm` for chips and buttons. Nothing is pill-shaped.

## Motion & Micro-interaction

Keep it to a minimum. The count updates in place without animating, because a counting animation would show numbers that are not real. Press states use `quick`.

## Voice & Content Strategy

- Short, plain words that fit on a sign: "Spots free", "Full", "Almost full", "Live", "Offline".
- Errors say what happened and are not technical where possible: "Timed out after 8s", "Server error: HTTP 500".
- Demo data is always labelled ("DEMO PHOTO", "demo data").

## Components

- **Brand mark:** a blue square with a white "P", next to the app name in the panel header.
- **Count:** the `display` type in the status colour. Under it is a `status-tag`: a square tag filled with the status colour and dark text.
- **Occupancy bar:** a 6 px bar on `surface-raised`. The fill is `text-muted`, so it does not compete with the status colour.
- **Section label:** `label` type in `text-muted`, with a 12 x 3 px `marking` tick before it.
- **Zone plate:** the zone letter in `title` type, then free/total. A full zone switches to `occupied-fill` with the count in `occupied`.
- **Spot row:** a `bay-number` (yellow number on asphalt, like a painted bay number), the status word in its colour, and the duration right-aligned. The selected row gets a `marking` left border.
- **Overlay box:** free bays are filled `free-fill` with a `free` border and a ✓. Occupied bays are a 1 px `occupied` outline. The selected bay is a 3 px `marking` border. All boxes are square-cornered.
- **Sign mode:** the `asphalt` screen with a blue "P" plate, the number in `sign` type, and "SPOTS FREE" or "FULL".
- **Alert banner:** a square banner in `free` or `occupied` with dark or white text, under the panel header.

## Do's and Don'ts

- Do keep free spots the largest number on screen.
- Do pair every status colour with a word or icon.
- Do use marking yellow only for selection and emphasis.
- Don't add new colours. Pick one from the tokens or add a token here first.
- Don't round corners into pills. Signs and bays are square.
- Don't use the brand blue to mean free or occupied.
