# ReadyToPark: Parking Spot Monitor

Single-screen Expo app (web, iOS, Android) that shows a live camera feed and how many parking spots are available.

On the one screen: live feed with green/red spot boxes, available count and % full, free spots per hour today, per-zone summary, a spot list with how long each spot has been free or taken, a full-screen sign mode for an entrance screen, and a banner when the lot fills up or a spot opens. See [PRD.md](PRD.md) for the spec and [DECISIONS.md](DECISIONS.md) for choices made where the PRD was ambiguous.

## Preview

Demo mode (`EXPO_PUBLIC_DEMO_IMAGE=true`): a photo of the Binus outdoor lot taken from the 3rd floor, with the 49 real bays outlined. The look follows [DESIGN.md](DESIGN.md). Screenshots are from the web build in Chromium.

![Desktop: feed with spot boxes and the data panel](docs/screenshots/desktop.jpg)

| Phone | Phone, spot A6 selected | Sign mode |
|---|---|---|
| ![Phone layout](docs/screenshots/phone.jpg) | ![Zone summary and spot list with C04 selected](docs/screenshots/phone-spot-list.jpg) | ![Full-screen sign mode](docs/screenshots/sign-mode.jpg) |

The counts in the screenshots come from the mock service, not a model. It starts from what the photo shows and flips one spot at a time, so one box can disagree with the photo.

## Prerequisites

Install these yourself; they are not part of the repo:

- **Node.js 20 or newer** (includes npm). Check with `node -v`.
- **A webcam** for the web version, or **a phone with the Expo Go app** (App Store / Google Play) for the mobile version.
- **A modern browser** (Chrome, Edge, Firefox, Safari) for web.
- Optional: Android Studio or Xcode, only if you want emulators or native builds. Not needed for Expo Go.

No global Expo CLI is needed; `npx expo` is used.

## Setup

```
cd app
npm install
```

`npm install` installs every library below from `app/package.json`; nothing else needs to be installed by hand, including the camera library.

| Library | Why |
|---|---|
| `expo` | Framework and dev server |
| `react`, `react-native` | UI |
| `react-dom`, `react-native-web`, `@expo/metro-runtime` | Run the same code in the browser |
| `expo-camera` | Camera preview, camera permission, and taking frames for detection |
| `expo-image-manipulator` | Shrinks each frame to a small JPEG before upload |
| `expo-file-system` | Deletes the temporary photo files on iOS/Android |
| `expo-image-picker` | Choose a photo from the computer or phone gallery |
| `expo-status-bar` | Status bar styling |
| `typescript`, `@types/react` (dev) | Type checking |

If you add a library later, use `npx expo install <package>` instead of `npm install <package>` so the version matches the Expo SDK.

## Run

```
npx expo start --web     # browser
npx expo start           # then scan the QR code with Expo Go on your phone
```

Phone notes:
- The phone and computer must be on the same Wi-Fi. If the QR code will not connect, use `npx expo start --tunnel` (Expo may ask to install `@expo/ngrok`; say yes).
- Allow camera access when Expo Go asks. The rear camera is used.

Web notes:
- The browser asks for camera access. Camera only works on `https://` or `http://localhost`, so use `localhost`, not your LAN IP.
- If you denied access, click the camera icon in the address bar, allow it, then press **Try Again** in the app.

## Camera or photo

The switch at the bottom-left of the feed picks the source:

- **Live camera**: the default.
- **Photo**: choose a photo from your computer or phone (**Choose photo** / **Change photo**), or press **Use demo photo**. The whole photo is shown with the boxes on top, and it is checked every second like the camera. Results from a photo are not added to today's history and do not raise "lot is full" banners.

## Use the real model

The model in `model/` is Python, so it runs as a small server and the app calls it.

1. Start the server (Python 3.11 or newer):

```
cd model
python -m venv .venv
.venv\Scriptsctivate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python api.py                   # http://0.0.0.0:8000, POST /deteksi
```

2. Point the app at it in `app/.env`, then restart `npx expo start`:

```
EXPO_PUBLIC_USE_MOCK=false
EXPO_PUBLIC_API_BASE_URL=http://localhost:8000
```

- On a phone use the PC's Wi-Fi address instead of `localhost` (e.g. `http://192.168.1.20:8000`), on the same Wi-Fi, and allow Python through the Windows firewall.
- To test without a camera, switch to **Photo** in the app and choose a photo of the lot (or press **Use demo photo**).
- The model matches each frame to reference photos of the lot, so it only works from those camera positions. Other views get "Sudut foto tidak dikenali".
- One detection takes about 1 s. If it is slower on your PC, raise `EXPO_PUBLIC_REQUEST_TIMEOUT_MS`.
- `api.py` allows cross-origin requests (CORS) so the web version can read its reply; see DECISIONS.md item 38.

## Build an Android APK

The same code builds the phone app. An APK installs directly on Android without the Play Store. It needs a free Expo account and runs on Expo's servers (EAS Build).

```
npm install -g eas-cli
eas login
eas init                                   # first time only: links the project to your Expo account
eas build -p android --profile demo        # mock + demo photo, no server needed
```

When the build finishes, EAS gives a link and a QR code. Open it on an Android phone to download and install the APK (allow "install unknown apps").

Profiles in `app/eas.json`:

| Profile | Output | Data |
|---|---|---|
| `demo` | APK | Mock + demo photo, works offline |
| `preview` | APK | Real server online. Put the server's URL in `EXPO_PUBLIC_API_BASE_URL` in `eas.json` first (it ships as `https://REPLACE-WITH-MODEL-SERVER.vercel.app`) |
| `production` | AAB for the Play Store | Same settings as `preview` |

`preview` and `production` also slow the app down for a cloud server: a camera frame every 15 s, 30 s timeout, "stale" after 60 s. See "Deploy online" below for why.

Notes:
- `.env` is not uploaded to EAS (it is gitignored), so build settings come from the profile or from EAS environment variables.
- Release builds block plain `http://` by default on Android, so the model server must be on `https://`.
- Play Store: a $25 developer account; new personal accounts must run a closed test (12 testers, 14 days) before a public release. App Store: $99 per year and Apple review, and iOS builds need that paid account. Until then, demo on iPhone with Expo Go.
- The app id is `com.thedevjayden.parkingmonitor` (`app.json`). It cannot change after the first store upload.

## Deploy online (Vercel)

Two Vercel projects from this repo, so neither needs a laptop:

1. **Model server.** Import the repo in Vercel, set **Root Directory** to `model`, framework "Other". It needs `model/pyproject.toml` (entrypoint `api:app`) and `model/.python-version` (`3.13`, because scikit-learn 1.9.1 needs Python 3.11+); add them with the model owner's OK. The result is a URL such as `https://parkir-model.vercel.app`; check it with `curl -X POST <url>/deteksi` (answer: 400 "Kirim file dengan nama field 'foto'").
2. **Web app.** Import the repo again, Root Directory `app`. `app/vercel.json` runs `npx expo export -p web` and serves `dist`. Add the environment variables `EXPO_PUBLIC_USE_MOCK=false`, `EXPO_PUBLIC_API_BASE_URL=<server URL>`, `EXPO_PUBLIC_FRAME_INTERVAL_MS=15000`, `EXPO_PUBLIC_REQUEST_TIMEOUT_MS=30000`, `EXPO_PUBLIC_STALE_TIMEOUT_MS=60000`, then deploy. The privacy policy for the Play Store is served at `/privacy.html` (fill in `CONTACT_EMAIL` first).

Limits to know (free Hobby plan):
- 4 hours of function CPU per month. One detection costs about 5 s of CPU, so roughly 2,900 detections a month. Going over pauses every deployment of that Vercel account for 30 days, so put the server and the web app on **different accounts**, and do not leave the camera running for hours.
- The first request after a quiet period also loads the model, so it is slower; open the app a minute before a demo.
- Request bodies up to 4.5 MB (a 640 px frame is about 100 KB).

## Configuration

The mock detection service is the default, so no server is needed. To change settings, copy `app/.env.example` to `app/.env` (it is git-ignored) and edit it, then restart `npx expo start`.

| Variable | Default | Meaning |
|---|---|---|
| `EXPO_PUBLIC_USE_MOCK` | `true` | `false` uses the real HTTP service |
| `EXPO_PUBLIC_DEMO_IMAGE` | `false` | `true` starts on the demo photo of the Binus lot instead of the live camera (you can switch in the app either way); with the mock, boxes follow its real bays |
| `EXPO_PUBLIC_API_BASE_URL` | empty | Model server base URL, e.g. `http://localhost:8000` |
| `EXPO_PUBLIC_API_FORMAT` | `parkir` | `parkir` = the model in `model/` (`POST /deteksi`); `standard` = the PRD contract (`POST /detect`) |
| `EXPO_PUBLIC_FRAME_INTERVAL_MS` | `1000` | Wait between detections |
| `EXPO_PUBLIC_STALE_TIMEOUT_MS` | `10000` | Show "Stale data" after this long without a result |
| `EXPO_PUBLIC_REQUEST_TIMEOUT_MS` | `8000` | Give up on one capture + detect after this long |
| `EXPO_PUBLIC_MAX_FRAME_WIDTH` | `640` | Frames are resized to this width before upload |

## Checks

```
cd app
npx tsc --noEmit      # type check
npx expo-doctor       # dependency check
```

## Layout

- `app/` Expo app
- `model/` the parking model (`model_parkir.joblib`) and its Flask server `api.py`
