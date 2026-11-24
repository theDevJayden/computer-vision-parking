# PRD Update v1.1 (draft): Reliability fixes, spot overlay and dashboard

**Status:** Draft, to be reviewed by Jayden
**Base:** [PRD.md](PRD.md) v1. This draft lists only what changes. Everything not mentioned here stays as in PRD.md.
**Details per change:** [DECISIONS.md](DECISIONS.md) items 14–34.

---

## 1. Goal

Make the app safe to run for a long time against a real model server, and show *which* spots are free, not just how many.

---

## 2. Bug fixes

| # | Problem in v1 | Fix in v1.1 | Platform |
|---|---|---|---|
| B1 | The desktop webcam preview was mirrored, but captured frames were not, so the screen did not match what the model sees. | Detect the mirrored preview and flip it back. | Web |
| B2 | Frames were uploaded as full-size PNG (named `frame.jpg`), ignoring `quality`. | Capture as JPEG and resize to max 640 px wide before upload (about 8 KB per frame in testing). | Web |
| B3 | Each capture saved a full-size photo to the cache (about one per second) and never deleted it. | Delete the original after resizing and the small copy after the request. | iOS, Android |
| B4 | One request that never answered froze the loop until the app was reloaded. | Abort a capture + detect after `EXPO_PUBLIC_REQUEST_TIMEOUT_MS` (default 8 s) and count it as a failure. | All |
| B5 | A malformed server reply showed `undefined`/`NaN` on screen. | Validate the reply; invalid replies count as failures. | All |
| B6 | The frame was appended to `FormData` as a `Blob`, which React Native does not upload as a file. | Upload `{ uri, name, type }` on native; `Blob` on web. | iOS, Android |

---

## 3. New features

### 3.1 Spot overlay (PRD section 4.4, was optional)
- When a result contains `spots`, draw a box per spot over the camera feed: **green = free, red = occupied**, with the spot `id` as a label when the box is wide enough.
- Boxes use the same crop as the preview (fill/cover), so they line up with the feed at any screen size.
- Boxes are dimmed when data is stale.
- The mock service returns a 10 x 4 grid of fake spots so the overlay can be demoed without a model.

### 3.2 Error reason in the data panel
- While the status is Reconnecting or Offline, show the last error under the status, for example `Server error: HTTP 500`, `Timed out after 8s`, `EXPO_PUBLIC_API_BASE_URL is not set`.

### 3.3 Dashboard features (added the same week)

Based on the research doc "Riset Referensi Parking Spot Monitor" (similar open-source projects and commercial products).

| Feature | What it does |
|---|---|
| Occupancy bar | `23 of 40 occupied · 58% full` under the big number |
| Free spots today | Bars of average % free per hour for the last 12 hours; busiest hour highlighted |
| By zone | Free / total per zone (`Spot.zone`, optional) |
| Spot list | Every spot, free first, with how long it has been in its status; tap selects it on the feed too |
| Sign mode | Full-screen number (or FULL) for a screen at the entrance; tap to close |
| Alerts | Banner when the lot becomes full, and when a spot opens again (names the spot) |
| Overlay | Free = filled green with a check, occupied = thin red outline, selected = blue; Hide boxes toggle |

### 3.4 Demo with the real lot photo
- `EXPO_PUBLIC_DEMO_IMAGE=true` shows a photo of the Binus lot (from the 3rd floor) instead of the camera, and sends it as the frame.
- With the mock, the boxes follow the 49 real bays in that photo (rows A–D), starting from what the photo shows.
- Lets the group demo and review the UI without standing at the lot, and lets the model server be tested on a real frame.

### 3.5 New visual design
- The UI follows [DESIGN.md](DESIGN.md), "Lot Signage": dark asphalt, a blue P sign as the logo, yellow for selection like the painted bay lines, and big condensed sign numbers.
- Every colour, font and spacing value comes from that file (mirrored in `app/src/theme.ts`).

**Site:** a flat outdoor Binus parking lot filmed from the 3rd floor of a campus building with a phone. Zones are blocks or rows, not levels. The phone will be fixed in place, so bay positions only need setting once per camera position.

---

## 4. Interface change (replaces part of PRD section 6)

`detect()` takes a `Frame` instead of a `Blob`:

```ts
export interface Frame {
  uri: string;          // blob:/data: URL on web, file:// on native
  width: number;        // size of the uploaded frame, used to place overlay boxes
  height: number;
  mimeType: 'image/jpeg';
}

export interface DetectionService {
  detect(frame: Frame, signal?: AbortSignal): Promise<DetectionResult>;
}
```

The HTTP contract does not change: `POST {API_BASE_URL}/detect`, multipart field `image` (JPEG), returning `DetectionResult` JSON. The server should now expect frames of at most 640 px wide.

**Reply rules (validated by the app):**
- `total` and `available` are required non-negative numbers, and `available <= total`.
- `occupied` is optional (defaults to `total - available`); `timestamp` is optional (defaults to the time of arrival).
- `spots` is optional; each may carry an optional `zone` string. Entries without a 4-number `bbox` or with a `status` other than `free`/`occupied` are ignored.

---

## 5. New configuration

| Variable | Default | Meaning |
|---|---|---|
| `EXPO_PUBLIC_REQUEST_TIMEOUT_MS` | `8000` | Give up on one capture + detect after this long |
| `EXPO_PUBLIC_MAX_FRAME_WIDTH` | `640` | Frames are resized to this width before upload |
| `EXPO_PUBLIC_DEMO_IMAGE` | `false` | Use the bundled lot photo instead of the camera |

New libraries (installed at the versions bundled with Expo SDK 58): `expo-image-manipulator`, `expo-file-system`, `expo-asset`, `expo-font`, plus `@expo-google-fonts/barlow-condensed`.

---

## 6. Acceptance criteria (in addition to PRD section 8)

- [x] On desktop web, text held up to the webcam reads normally (not mirrored).
- [x] Uploaded frames are JPEG and at most 640 px wide.
- [x] A server that never answers shows Reconnecting, then Offline, with "Timed out", and the app recovers when the server comes back.
- [x] HTTP 500 and invalid JSON show Offline with the reason, without `undefined` on screen.
- [x] Boxes appear over the feed when `spots` are returned and line up in both wide and narrow layouts.
- [x] Chart, zone summary, spot list, sign mode, selection and alerts work in mock mode and against a test server (web).
- [x] Demo photo mode: boxes line up with the real bays (wide and narrow), and the photo arrives at a test server as a 640 px JPEG.
- [ ] On a real iPhone and Android phone (Expo Go): the rear camera works, uploads arrive at the server as `image/jpeg` files, and app storage does not grow while running.

Checked items were tested on web (Chromium, fake camera, local test server). The last item still needs a device.

---

## 7. Out of scope / open

- **`model-server/`** is still not built. Open question for Jayden: is there a trained `.keras` model, and does it return per-spot boxes or only counts?
- Spot layout setup (drawing spot positions on the camera image) is not included; positions come from the model.
