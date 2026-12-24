<!-- Banner Image -->

<p align="center">
  <a href="https://github.com/munimtechnologies/munim-location">
    <img alt="Munim Technologies Location" height="128" src="./.github/resources/banner.png?v=3">
    <h1 align="center">munim-location</h1>
  </a>
</p>

<p align="center">
   <a aria-label="Package version" href="https://www.npmjs.com/package/munim-location" target="_blank">
    <img alt="Package version" src="https://img.shields.io/npm/v/munim-location.svg?style=flat-square&label=Version&labelColor=000000&color=0066CC" />
  </a>
  <a aria-label="Package is free to use" href="https://github.com/munimtechnologies/munim-location/blob/main/LICENSE" target="_blank">
    <img alt="License: Apache-2.0" src="https://img.shields.io/badge/License-Apache%202.0-success.svg?style=flat-square&color=33CC12" target="_blank" />
  </a>
  <a aria-label="package downloads" href="https://www.npmtrends.com/munim-location" target="_blank">
    <img alt="Downloads" src="https://img.shields.io/npm/dm/munim-location.svg?style=flat-square&labelColor=gray&color=33CC12&label=Downloads" />
  </a>
  <a aria-label="total package downloads" href="https://www.npmjs.com/package/munim-location" target="_blank">
    <img alt="Total Downloads" src="https://img.shields.io/npm/dt/munim-location.svg?style=flat-square&labelColor=gray&color=0066CC&label=Total%20Downloads" />
  </a>
</p>

<p align="center">
  <a aria-label="try with expo" href="https://docs.expo.dev/"><b>Works with Expo</b></a>
&ensp;•&ensp;
  <a aria-label="documentation" href="https://github.com/munimtechnologies/munim-location#readme">Read the Documentation</a>
&ensp;•&ensp;
  <a aria-label="report issues" href="https://github.com/munimtechnologies/munim-location/issues">Report Issues</a>
</p>

<h6 align="center">Follow Munim Technologies</h6>
<p align="center">
  <a aria-label="Follow Munim Technologies on GitHub" href="https://github.com/munimtechnologies" target="_blank">
    <img alt="Munim Technologies on GitHub" src="https://img.shields.io/badge/GitHub-222222?style=for-the-badge&logo=github&logoColor=white" target="_blank" />
  </a>&nbsp;
  <a aria-label="Follow Munim Technologies on LinkedIn" href="https://linkedin.com/in/sheehanmunim" target="_blank">
    <img alt="Munim Technologies on LinkedIn" src="https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white" target="_blank" />
  </a>&nbsp;
  <a aria-label="Visit Munim Technologies Website" href="https://munimtech.com" target="_blank">
    <img alt="Munim Technologies Website" src="https://img.shields.io/badge/Website-0066CC?style=for-the-badge&logo=globe&logoColor=white" target="_blank" />
  </a>
</p>

## Introduction

**munim-location** is a comprehensive React Native location library. It covers permissions (foreground, background, precise and approximate), one-shot and continuous positions, background and terminated-app delivery, geofencing, iBeacons, the compass, the barometer, Android GNSS (satellites, NMEA, raw measurements), forward and reverse geocoding, mock locations, and capability reporting, on iOS (Core Location, Core Motion, MapKit) and Android (Fused Location Provider, LocationManager, Geofencing, GNSS).

**Fully compatible with Expo!** Works with both Expo managed (development builds) and bare workflows, and ships an Expo config plugin for usage strings, background modes, and Android permissions.

**Built with React Native's Nitro modules architecture** for high performance and reliability.

**Note**: Location is heavily platform-gated. This library exposes what iOS and Android make available to third-party apps and reports the rest through `getCapabilities()`, explicit `E_UNSUPPORTED` errors, and the [Platform Support Matrix](#platform-support-matrix), instead of silently pretending it works.

## 📦 Installation

### Expo

```bash
npx expo install munim-location react-native-nitro-modules
```

> **Note**: This library requires Expo SDK 50+ and works with both managed and bare workflows. To support Nitro modules, you need React Native version v0.78.0 or higher.
>
> **Important**: This package requires a native development build in Expo. It does not work in Expo Go. After installing, run `npx expo run:ios`, `npx expo run:android`, or create a development build with EAS.

Add the config plugin to `app.json`:

```json
{
  "expo": {
    "plugins": [
      [
        "munim-location",
        {
          "locationWhenInUsePermission": "Show your position on the map.",
          "locationAlwaysAndWhenInUsePermission": "Track your runs while the app is closed.",
          "temporaryFullAccuracyPurposes": {
            "Navigation": "Turn-by-turn directions need your precise location."
          },
          "isIosBackgroundLocationEnabled": true,
          "isAndroidBackgroundLocationEnabled": true,
          "isAndroidForegroundServiceEnabled": true,
          "androidBootReceiver": true,
          "androidNotificationTitle": "Tracking your run",
          "androidNotificationIcon": "ic_notification"
        }
      ]
    ]
  }
}
```

| Option | Default | Effect |
| --- | --- | --- |
| `locationWhenInUsePermission` | generic text | `NSLocationWhenInUseUsageDescription`. `false` leaves it alone. |
| `locationAlwaysAndWhenInUsePermission` | generic text | `NSLocationAlwaysAndWhenInUseUsageDescription`. `false` leaves it alone. |
| `locationAlwaysPermission` | not set | Legacy `NSLocationAlwaysUsageDescription`. |
| `temporaryFullAccuracyPurposes` | not set | `NSLocationTemporaryUsageDescriptionDictionary` (keys are purpose keys). |
| `motionPermission` | generic text | `NSMotionUsageDescription` (altimeter, motion activity, `pauseWhenStationary`). `false` skips it. |
| `isIosBackgroundLocationEnabled` | `false` | Adds `location` to `UIBackgroundModes`. |
| `iosLocationPushEntitlement` | `false` | Adds the `com.apple.developer.location.push` entitlement for `startMonitoringLocationPushes()`, and `aps-environment: development` when nothing else set it (iOS issues tokens only with an APNs environment). The Location Push Service Extension is a separate target; see [docs/location-push.md](docs/location-push.md). |
| `androidPermissions` | `['fine', 'coarse']` | Any of `fine`, `coarse`, `background`; `false` manages them yourself. |
| `isAndroidBackgroundLocationEnabled` | `false` | Adds `ACCESS_BACKGROUND_LOCATION`. |
| `isAndroidForegroundServiceEnabled` | same as background | Adds `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`, `POST_NOTIFICATIONS`. |
| `isAndroidActivityRecognitionEnabled` | `false` | Adds `ACTIVITY_RECOGNITION` (and the Play services permission for Android 9 and below) for motion activity and `pauseWhenStationary`. |
| `isAndroidLocationButtonEnabled` | `false` | Adds `USE_LOCATION_BUTTON`, which Android 17's system [`LocationButton`](#locationbutton) needs (without it the plain button is shown). |
| `androidBootReceiver` | `false` | Adds `RECEIVE_BOOT_COMPLETED` so tracking and geofences resume after reboot. |
| `androidNotificationTitle`, `androidNotificationText`, `androidNotificationChannelId`, `androidNotificationChannelName`, `androidNotificationIcon`, `androidNotificationColor` | built-in | Foreground-service notification defaults (manifest meta-data). Per-call `startBackgroundUpdates({ android })` values win. |

### React Native CLI

```bash
npm install munim-location react-native-nitro-modules
# or
yarn add munim-location react-native-nitro-modules
```

### iOS Setup

For iOS, the library is automatically linked. Add the usage strings you need to `Info.plist`:

```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>Show your position on the map.</string>
<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>Track your runs while the app is closed.</string>
<key>NSLocationTemporaryUsageDescriptionDictionary</key>
<dict>
  <key>Navigation</key>
  <string>Turn-by-turn directions need your precise location.</string>
</dict>
<!-- Only for startAltitudeUpdates() -->
<key>NSMotionUsageDescription</key>
<string>Measure altitude changes with the barometer.</string>
<!-- Only for background updates -->
<key>UIBackgroundModes</key>
<array>
  <string>location</string>
</array>
```

`startBackgroundUpdates()` and `watchPosition({ allowsBackgroundLocationUpdates: true })` check for the `location` background mode first and reject with `E_BACKGROUND_MODE_MISSING` instead of letting Core Location crash. Significant changes, visits, and regions do not need the background mode.

**For Expo projects**, use the config plugin above, or set the keys under `expo.ios.infoPlist`.

### Android Setup

The library does not merge location permissions into your app. Declare only what you use in `AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<!-- Background updates, geofencing on Android 10+ -->
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
<!-- startBackgroundUpdates() in foregroundService mode -->
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<!-- Resume tracking and geofences after reboot -->
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
<!-- Motion activity and pauseWhenStationary (Android 10+ runtime / 9 and below install-time) -->
<uses-permission android:name="android.permission.ACTIVITY_RECOGNITION" />
<uses-permission android:name="com.google.android.gms.permission.ACTIVITY_RECOGNITION" />
<!-- LocationButton: the system-drawn button on Android 17+ -->
<uses-permission android:name="android.permission.USE_LOCATION_BUTTON" />
```

The library manifest declares its own components: the `location`-type foreground service, the Headless JS service, the PendingIntent receiver, and the boot receiver (which only fires when your app holds `RECEIVE_BOOT_COMPLETED`). It also adds `WAKE_LOCK` for Headless JS.

**Release builds (R8 / ProGuard).** The library ships consumer rules (`android/consumer-rules.pro`) that keep its Nitro classes, the foreground service, the Headless JS task service, and the receivers, so `minifyEnabled true` release builds need no extra rules.

Android 14+ refuses a `location` foreground service without `FOREGROUND_SERVICE_LOCATION` and a granted location permission; `startBackgroundUpdates()` checks the manifest first and rejects with `E_FOREGROUND_SERVICE`. Google Play asks apps that declare `ACCESS_BACKGROUND_LOCATION` or a `location` foreground service to justify it in the Play Console.

**Build defaults.** The Android library compiles against `compileSdk` 37 with `minSdk` 24, matching React Native 0.89 (AGP 9.2), and depends on `com.google.android.gms:play-services-location`. An app's `rootProject.ext` values (`compileSdkVersion`, `minSdkVersion`, `targetSdkVersion`, `ndkVersion`) override them. Without Google Play services the package falls back to `LocationManager` for positions; geofencing, the settings dialog, and the fused orientation provider need Google Play services.

## Table of contents

- [📦 Installation](#-installation)
- [📚 Documentation](#-documentation)
- [🚀 Features](#-features)
- [Platform Support Matrix](#platform-support-matrix)
- [Background and Terminated Behavior](#background-and-terminated-behavior)
- [⚡ Quick Start](#-quick-start)
- [Migrating from expo-location](#migrating-from-expo-location)
- [🔧 API Reference](#-api-reference)
- [🔍 Troubleshooting](#-troubleshooting)
- [👏 Contributing](#-contributing)
- [📄 License](#-license)

## 📚 Documentation

<p>Learn about building location features <a aria-label="documentation" href="https://github.com/munimtechnologies/munim-location#readme">in our documentation!</a></p>

- [Getting Started](#-installation)
- [API Reference](#-api-reference)
- [Background and Terminated Behavior](#background-and-terminated-behavior)
- [Migrating from expo-location](#migrating-from-expo-location)
- [Location push (iOS)](docs/location-push.md)
- [Troubleshooting](#-troubleshooting)

## 🚀 Features

### Permissions and Services

- 🔐 **Foreground and Background Permission**: When-in-use and always flows, including the iOS provisional-always flow and the Android 10/11+ background flow (the system settings page on Android 11+)
- 🎯 **Precise vs Approximate**: iOS accuracy authorization and `requestTemporaryFullAccuracy(purposeKey)`, Android fine vs coarse
- 🔘 **System Location Button**: `<LocationButton>` renders `CLLocationButton` (iOS 15+) or Android 17's system button, which grant access for the session without the usual dialog; a plain button elsewhere
- 🪝 **React Hooks**: `useForegroundPermission()`, `useBackgroundPermission()`, `useMotionPermission()`
- 💬 **Rationale and Settings**: `shouldShowRationale()`, `openAppSettings()`, `openLocationSettings()`
- 🛰️ **Services and Providers**: system switch, GPS / network / passive / fused provider status, airplane mode
- 🧰 **Android Settings Resolution**: `checkLocationSettings()` and the Google Play services "turn on location" dialog
- 🍏 **iOS 17/18 Sessions**: `CLServiceSession` (when-in-use, always, full accuracy) and `CLBackgroundActivitySession`, with diagnostics events

### Positions

- 📍 **Current Position**: accuracy, timeout, maximum age, Android priorities (high accuracy, balanced, low power, passive) and `CurrentLocationRequest` options
- 🕘 **Last Known Position**: cached fix with age and accuracy filters, never turns on GPS
- 🎚️ **expo-location Presets**: `Accuracy.Low` / `Balanced` / `High` (and `Lowest`, `Highest`, `BestForNavigation`), plus `subscribeToPosition()` / `subscribeToHeading()` handles with `remove()`
- 🔁 **Continuous Updates**: distance filter, interval, fastest interval, batching (`maxUpdateDelayMs`), max update age, update count, granularity, iOS activity type and auto-pause
- ✨ **iOS 17+ Live Updates**: `CLLocationUpdate.liveUpdates` with stationary and accuracy diagnostics
- 🎛️ **Location Source (Android)**: `provider` picks Google Play services, the platform's best provider, or exactly `gps` / `network` / `fused` / `passive`
- 🌐 **Web Geolocation API**: `geolocation` (and `installGeolocationPolyfill()` for `navigator.geolocation`) for code written for the web or `@react-native-community/geolocation`
- 🔋 **Native Batching**: `batchSize` / `batchIntervalMs` / `batchDistance` buffer fixes natively and wake JavaScript once per batch (`subscribeToPositionBatches()`, `flushLocations()`); fixes cross the bridge as typed structs, never JSON
- 🛑 **Pause When Stationary**: `pauseWhenStationary` drops watches and background updates to a low-power request while the motion coprocessor says the device is still, and restores them when it moves
- 📦 **Full Location Object**: altitude (ellipsoidal and mean sea level, with `getMslAltitude()` to convert on Android 14+), vertical / speed / course accuracy, floor, provider, elapsed realtime, satellite count, mock and simulated flags

### Background and Terminated Delivery

- 🌙 **Background Updates**: iOS background location mode with the blue indicator, Android `location` foreground service with a configurable notification, or Android PendingIntent delivery
- 🚶 **Significant Changes and Visits**: iOS significant-change monitoring and `CLVisit`; Android low-power PendingIntent equivalent
- 💤 **Headless Delivery**: `registerBackgroundHandler()` receives events when iOS relaunches the app or Android starts it without UI (Headless JS), with a persisted replay queue
- 🔄 **Resume After Reboot**: Android restores background tracking, significant changes, and geofences on `BOOT_COMPLETED`
- 📬 **Location Push (iOS 15+)**: `startMonitoringLocationPushes()` returns the APNs token that wakes a Location Push Service Extension; sample extension and payload contract in [docs/location-push.md](docs/location-push.md)

### Regions

- 🗺️ **Geofencing**: circular regions with enter / exit / dwell, initial state, expiration, monitored-region list, state queries, and limits (iOS 17+ uses `CLMonitor`)
- 📡 **iBeacon (iOS)**: ranging and region monitoring, with the `major` / `minor` of the beacon that was seen (iOS 17+)

### Heading, Motion, and GNSS

- 🧭 **Compass**: magnetic and true heading, accuracy, heading filter, device orientation (or `interface`, which follows the rotation of your UI), iOS calibration overlay; Android Fused Orientation Provider (13+) or rotation-vector sensor
- ⛰️ **Altimeter**: iOS `CMAltimeter` relative and absolute altitude, Android pressure sensor
- 🏃 **Motion Activity**: still / walking / running / cycling / automotive with confidence (iOS `CMMotionActivityManager`, Android Activity Recognition transitions), one reading on demand, seven days of history (iOS), permission helpers
- 🛰️ **GNSS (Android)**: satellites (constellation, C/N0, elevation, azimuth, used in fix, almanac / ephemeris, carrier frequency), time to first fix, NMEA, hardware model / year, capabilities, and opt-in raw measurements (with full tracking and interval), navigation messages, and antenna info (Android 11+)

### Geocoding and Utilities

- 🏠 **Geocoding**: forward and reverse, structured addresses, locale, search area; iOS 26 `MKGeocodingRequest` / `MKReverseGeocodingRequest` with `CLGeocoder` before; Android `Geocoder` with the API 33 async listener
- 📏 **Geodesy**: `getDistance()` (WGS84 Vincenty), `getBearing()`, `getDestination()`, `isPointWithinRadius()`
- 🧪 **Mock Locations (Android)**: test provider and fused mock mode for development builds
- 🧭 **Capability Reporting**: `getCapabilities()` reports what this device and OS can do
- 🎯 **TypeScript Support**: every function, option, event, and payload is typed
- 🚀 **Expo Compatible**: config plugin for usage strings, background modes, permissions, boot receiver, and notification defaults

## Platform Support Matrix

| Capability | iOS | Android | Notes |
| --- | --- | --- | --- |
| Foreground / background permission | ✅ | ✅ | iOS: when-in-use, always (provisional flow when nothing is granted yet; one-time upgrade prompt from when-in-use). Android: fine/coarse, then `ACCESS_BACKGROUND_LOCATION` (Android 10 dialog, Android 11+ settings page). |
| Precise vs approximate | ✅ | ✅ | iOS 14+ accuracy authorization and `requestTemporaryFullAccuracy()` (needs `NSLocationTemporaryUsageDescriptionDictionary`). Android fine vs coarse; `requestForegroundPermission({ precise: false })` asks for coarse only. |
| System location button | ✅ | ✅ | `LocationButton`. iOS 15+ `CLLocationButton`. Android 17+ system button (needs `USE_LOCATION_BUTTON`); below that a plain button that shows the permission dialog. |
| Rationale / settings shortcuts | ➖ | ✅ | `shouldShowRationale()` is Android-only (iOS returns `false`). iOS has no public deep link to Location Services; `openLocationSettings()` opens the app's Settings page. |
| Location settings resolution dialog | ❌ | ✅ | Google Play services `SettingsClient`. iOS shows its own "turn on Location Services" alert; `checkLocationSettings()` reports services + permission there. |
| Provider status / provider change events | ➖ | ✅ | Android reports gps / network / passive / fused and airplane mode, and emits `providerChanged` / `airplaneModeChanged`. iOS reports the services switch only (`providers: ['corelocation']`) and emits `providerChanged` with authorization changes. |
| Provider choice and properties | ❌ | ✅ | `provider` option on positions, watches, and background updates; `getProviderDetails()`. iOS always uses Core Location. |
| `CLServiceSession` / `CLBackgroundActivitySession` | ✅ | ❌ | iOS 18 / iOS 17. Android returns `{ supported: false }`. |
| Current / last known position | ✅ | ✅ | Android uses the Fused Location Provider, or LocationManager when Google Play services is missing. |
| Continuous updates | ✅ | ✅ | Interval, fastest interval, batching, max update age, and granularity are Android-only; activity type and auto-pause are iOS-only. |
| iOS 17+ live updates | ✅ | ❌ | `watchPosition(..., { useLiveUpdates: true })`; diagnostics need iOS 18. |
| Location availability events | ❌ | ✅ | Android `LocationCallback.onLocationAvailability`. |
| Ellipsoidal / MSL altitude, floor | ✅ | ✅ | Both altitudes on both platforms: iOS 15+ reports both; Android reports the ellipsoidal one, and MSL on Android 14+ when the provider has it or through `getMslAltitude()`. Floor on iOS. |
| Mock / simulated detection | ✅ | ✅ | iOS 15+ `isSimulatedBySoftware` / `isProducedByAccessory`; Android `isMock`. |
| Mock location provider | ❌ | ✅ | Android development builds, with the app selected as the mock location app. On iOS use an Xcode GPX scheme. |
| Background updates | ✅ | ✅ | iOS: `location` background mode. Android: `location` foreground service (Android 14+ needs `FOREGROUND_SERVICE_LOCATION`) or PendingIntent delivery (throttled to a few updates per hour in the background). |
| Significant-change monitoring | ✅ | ➖ | Android has no equivalent API; the package uses a low-power ~500 m / 5 min PendingIntent request. |
| Visits (`CLVisit`) | ✅ | ❌ | No Android equivalent; rejects with `E_UNSUPPORTED`. |
| Deferred / batched delivery | ✅ | ✅ | `batchSize` / `batchIntervalMs` / `batchDistance` buffer fixes natively on both platforms and hand them to JavaScript in one call (`subscribeToPositionBatches()`, `flushLocations()`). Android also has hardware batching (`maxUpdateDelayMs`, flushed by `flushLocations()`). The buffer is in memory: Android PendingIntent mode, where the process can die between fixes, uses `maxUpdateDelayMs` only. |
| Pause when stationary | ✅ | ✅ | `pauseWhenStationary` on watches and background updates. iOS: drops to 3 km accuracy with no deliveries (updates stay on, so the app keeps running in the background). Android: drops to a passive request. Needs motion permission; ignored with `useLiveUpdates` (iOS pauses live updates itself). Emits `locationUpdatesPaused` / `locationUpdatesResumed` with `source: 'motion'`. |
| Motion activity | ✅ | ✅ | iOS `CMMotionActivityManager` (every change, low / medium / high confidence; needs `NSMotionUsageDescription`). Android Activity Recognition transition API (Google Play services, `ACTIVITY_RECOGNITION` on Android 10+): reported on each confident transition, `confidence: 'high'`; `getCurrentMotionActivity()` samples once, with a confidence. |
| Motion activity history | ✅ | ❌ | `getMotionActivityHistory()`: Core Motion keeps seven days. Android keeps none. |
| Headless / terminated delivery | ✅ | ✅ | iOS relaunches for significant changes, visits, and regions (not for standard updates). Android Headless JS from receivers and the foreground service. |
| Resume after reboot | ➖ | ✅ | Android `BOOT_COMPLETED` (needs `RECEIVE_BOOT_COMPLETED`). iOS resumes significant changes, visits, and regions itself; background updates resume when the app next launches. |
| Location push | ✅ | ❌ | iOS 15+ APNs `location` pushes wake your Location Push Service Extension (needs the `com.apple.developer.location.push` entitlement and Always access). Android has no equivalent; use an FCM data message and `getCurrentPosition()`. |
| Geofencing | ✅ | ✅ | iOS: 20 regions per app (shared with beacon regions), `CLMonitor` on iOS 17+, region monitoring before. Android: 100 per app, fine + background permission on Android 10+. |
| Geofence dwell | ✅ | ✅ | Android native `loiteringDelay`; iOS timer after entry (only while the process runs). |
| iBeacon ranging / monitoring | ✅ | ❌ | Android has no iBeacon API; scan BLE advertisements instead (for example with munim-bluetooth). |
| Compass heading | ✅ | ✅ | Android 13+ Fused Orientation Provider when Google Play services is present, otherwise the rotation-vector sensor. `orientation: 'interface'` follows the UI's rotation (iOS 27 `headingBody`, interface orientation before; display rotation on Android). |
| Altimeter | ✅ | ✅ | iOS `CMAltimeter` (absolute altitude on iOS 15+, needs `NSMotionUsageDescription`). Android pressure sensor (standard-atmosphere estimate). |
| GNSS status, NMEA, raw measurements | ❌ | ✅ | iOS has no public GNSS API. Raw measurements and navigation messages are opt-in. `fullTracking` needs Android 12, `measurementIntervalMs` Android 13, signal types and most capability flags Android 14, per-satellite code type and time Android 17. |
| GNSS antenna info | ❌ | ✅ | Android 11+ `GnssAntennaInfo` (phase-centre offsets), opt-in with `startGnssUpdates({ antennaInfo: true })`; rejects with `E_UNSUPPORTED` when the chipset does not report it. |
| Geocoding | ✅ | ✅ | iOS 26+ MapKit requests, `CLGeocoder` before (deprecated in iOS 26). Android `Geocoder` needs a backend (Google Play services devices). |

Call `getCapabilities()` at runtime when you need optional behavior. Support still varies by OS version, hardware, permissions, and app state.

## Background and Terminated Behavior

Background-origin events are `backgroundLocation`, `significantLocationChange`, `visit`, `geofenceTransition`, `geofenceExpired`, `geofenceError`, `backgroundLaunch`, `locationUpdatesPaused`, and `locationUpdatesResumed`. Register one handler for them at the top level of your entry file, not inside a component:

```typescript
// index.js
import { AppRegistry } from 'react-native'
import { registerBackgroundHandler } from 'munim-location'
import App from './App'

registerBackgroundHandler(async (event) => {
  if (event.name === 'backgroundLocation') {
    await saveTrackPoints(event.payload.locations)
  } else if (event.name === 'geofenceTransition') {
    await notifyArrival(event.payload.identifier, event.payload.transition)
  }
})

AppRegistry.registerComponent('MyApp', () => App)
```

| State | iOS | Android |
| --- | --- | --- |
| App in background or suspended | Background updates keep running with the `location` background mode (blue indicator when `showsBackgroundLocationIndicator`). Significant changes, visits, and regions wake the suspended app. | The `location` foreground service keeps running with its notification. PendingIntent mode keeps working but Android throttles background apps to a few updates per hour. |
| App terminated by the system | iOS relaunches the app in the background for significant changes, visits, and region events (not for standard updates). The package's launch observer recreates its managers before your app delegate finishes launching, so the event is not lost; it emits `backgroundLaunch` and persists the events until JavaScript attaches. | Receivers and the foreground service (`START_STICKY`) deliver events through the Headless JS task `MunimLocationHeadlessTask`. If Android refuses to start it, the event is persisted and replayed by `registerBackgroundHandler()`. |
| Device reboot | iOS resumes significant changes, visits, and regions. Continuous background updates resume when the app next launches. | With `RECEIVE_BOOT_COMPLETED`, geofences and significant changes are re-registered, and background tracking restarts when it was started with `android.restartOnBoot: true` (falling back to PendingIntent delivery if the foreground service is refused). |
| User force-quits / force-stops | iOS stops relaunching the app for location events except region monitoring and significant changes, which still relaunch it. | Nothing runs until the user opens the app again. |

**iOS and the UIScene lifecycle.** When iOS relaunches a terminated app in the background there is no scene, so apps that start React Native from `SceneDelegate` (required for Xcode 27 builds) do not run JavaScript during that launch. The package records the events natively; `registerBackgroundHandler()` replays them (`event.replayed === true`) the next time JavaScript starts. Apps that must run JavaScript during a background relaunch can start React Native from the app delegate when `launchOptions[.location]` is set.

```typescript
import {
  requestPermission,
  startBackgroundUpdates,
  stopBackgroundUpdates,
} from 'munim-location'

const permission = await requestPermission({ background: true })
if (!permission.background) {
  throw new Error('Background location was not granted')
}

await startBackgroundUpdates({
  accuracy: 'best',
  distanceFilter: 25,
  activityType: 'fitness',
  showsBackgroundLocationIndicator: true,
  android: {
    mode: 'foregroundService',
    notificationTitle: 'Recording your run',
    notificationText: 'Tap to open',
    restartOnBoot: true,
  },
})

// Later:
await stopBackgroundUpdates()
```

## ⚡ Quick Start

### Current Position

```typescript
import {
  getCurrentPosition,
  requestForegroundPermission,
} from 'munim-location'

const permission = await requestForegroundPermission()
if (!permission.foreground) {
  throw new Error('Location permission was not granted')
}

const location = await getCurrentPosition({
  accuracy: 'best',
  timeoutMs: 15000,
  maximumAgeMs: 60000,
})
console.log(location.latitude, location.longitude, location.horizontalAccuracy)
```

### Continuous Updates

```typescript
import { clearWatch, watchPosition } from 'munim-location'

const watchId = watchPosition(
  (location) => console.log('moved', location),
  (error) => console.warn(error.code, error.message),
  { accuracy: 'nearestTenMeters', distanceFilter: 10, intervalMs: 5000 }
)

// Later:
clearWatch(watchId)
```

Prefer a handle? `subscribeToPosition()` takes the same options and returns `{ watchId, remove() }`:

```typescript
import { Accuracy, subscribeToPosition } from 'munim-location'

const subscription = subscribeToPosition(
  (location) => console.log('moved', location),
  { accuracy: Accuracy.Balanced, intervalMs: 1000, distanceFilter: 3 }
)

// Later:
subscription.remove()
```

### Battery-friendly tracking

Each fix that wakes JavaScript costs a bridge hop and a JS-thread task. With
`batchSize` / `batchIntervalMs` the native side buffers fixes and hands them
over in one call, as typed Nitro structs (no JSON on either side):

```typescript
import { flushLocations, subscribeToPositionBatches } from 'munim-location'

const subscription = subscribeToPositionBatches(
  (locations) => upload(locations), // oldest first
  {
    accuracy: 'nearestTenMeters',
    distanceFilter: 10,
    batchSize: 20, // hand over every 20 fixes...
    batchIntervalMs: 60_000, // ...or 60 s after the first buffered one
    maxUpdateDelayMs: 60_000, // Android: let the GNSS chip batch while the CPU sleeps
    batchDistance: 500, // ...or once they cover 500 m
    pauseWhenStationary: true, // low-power request while the device is still
  }
)

await flushLocations() // e.g. when the app goes to the background
subscription.remove()
```

The same options work for `watchPosition()` (its callback still runs once per
fix) and `startBackgroundUpdates()`. `pauseWhenStationary` needs motion
permission (`requestMotionPermission()`); without it the request is left as is
and a `motionActivityError` event says why.

### System location button

```tsx
import { getCurrentPosition, LocationButton } from 'munim-location'

<LocationButton
  label="shareCurrentLocation"
  cornerRadius={24}
  style={{ width: 260, height: 48 }}
  onPermissionResult={async (granted) => {
    if (granted) send(await getCurrentPosition())
  }}
/>
```

### Motion activity

```typescript
import { requestMotionPermission, subscribeToMotionActivity } from 'munim-location'

if ((await requestMotionPermission()) === 'granted') {
  const subscription = subscribeToMotionActivity((activity) => {
    console.log(activity.type, activity.confidence) // 'walking' 'high'
  })
}
```

### Geofences

```typescript
import { addEventListener, addGeofence } from 'munim-location'

await addGeofence({
  identifier: 'office',
  latitude: 37.3349,
  longitude: -122.009,
  radius: 150,
  notifyOnDwell: true,
  loiteringDelayMs: 5 * 60 * 1000,
})

const unsubscribe = addEventListener('geofenceTransition', (event) => {
  console.log(event.identifier, event.transition)
})
```

### Compass and Geocoding

```typescript
import {
  addEventListener,
  reverseGeocode,
  startHeadingUpdates,
} from 'munim-location'

startHeadingUpdates({ headingFilter: 2 })
addEventListener('heading', (heading) => console.log(heading.trueHeading))

const [address] = await reverseGeocode({ latitude: 48.8584, longitude: 2.2945 })
console.log(address?.formattedAddress)
```

## Migrating from expo-location

> Coming from `@react-native-community/geolocation` or web code? Import `geolocation` instead; it has the same functions and callbacks. See [Web Geolocation API](#web-geolocation-api).

munim-location covers everything an app usually takes from `expo-location` (and `expo-task-manager` for location tasks), plus iOS location pushes. The main differences:

- **Flat locations.** A `Location` is flat: `location.latitude`, not `location.coords.latitude`.
- **Booleans for permission.** `PermissionStatus` has `foreground` and `background` booleans instead of `status === 'granted'`. `canAskAgain` is the foreground one; the background one is `canAskAgainBackground`.
- **No task names.** Background events go to one handler registered with `registerBackgroundHandler()` at the top level of your entry file, instead of `TaskManager.defineTask()` per task. On Android it runs as Headless JS when the app was started only to deliver the event.
- **Synchronous subscriptions.** `subscribeToPosition()` and `subscribeToHeading()` return the subscription directly (no Promise).
- **Native timeouts.** `getCurrentPosition({ timeoutMs })` cancels the native request when it times out, so headless code does not need a `Promise.race` wrapper.

### API map

| expo-location | munim-location | Notes |
| --- | --- | --- |
| `getForegroundPermissionsAsync()` | `getPermissionStatus()` | `status === 'granted'` → `foreground`; `canAskAgain` is the same. |
| `requestForegroundPermissionsAsync()` | `requestForegroundPermission()` | Resolves with the new `PermissionStatus`. |
| `getBackgroundPermissionsAsync()` | `getPermissionStatus()` | `status === 'granted'` → `background`; `canAskAgain` → `canAskAgainBackground` (`false` after the one iOS Always request, or after Android "don't ask again" for background). |
| `requestBackgroundPermissionsAsync()` | `requestBackgroundPermission()` | iOS one-time upgrade prompt; Android 11+ opens the app's location settings page. |
| `useForegroundPermissions()`, `useBackgroundPermissions()`, `useMotionActivityPermissions()` | `useForegroundPermission()`, `useBackgroundPermission()`, `useMotionPermission()` | Same `[permission, request, get]` result and `{ get, request }` options. |
| `PermissionStatus.GRANTED` | `permission.foreground` / `permission.background` | `permission.status` is `notDetermined`, `restricted`, `denied`, `whenInUse`, or `always`. |
| `hasServicesEnabledAsync()` | `isLocationServicesEnabled()` | |
| `enableNetworkProviderAsync()` | `requestLocationSettingsResolution({ priority: 'balanced' })` | Android shows the same Google Play services dialog and resolves whether the settings are satisfied (it does not reject when the user declines). iOS resolves whether location is usable. |
| `getProviderStatusAsync()` | `getProviderStatus()` | `gpsAvailable` → `gpsEnabled`, and so on; `backgroundModeEnabled` → `getCapabilities()`'s `backgroundLocationModeEnabled`. |
| `isBackgroundLocationAvailableAsync()` | `getCapabilities()` | `backgroundLocationModeEnabled`. |
| `LocationOptions.mayShowUserSettingsDialog` | `requestLocationSettingsResolution()` | The dialog is never shown as a side effect of asking for a position; call this first. |
| `Accuracy.Lowest` / `Low` / `Balanced` / `High` / `Highest` / `BestForNavigation` | `Accuracy.Lowest` / `Low` / `Balanced` / `High` / `Highest` / `BestForNavigation` | Same meaning: `threeKilometers`, `kilometer`, `hundredMeters`, `nearestTenMeters`, `best`, `bestForNavigation`, and the same Android priorities. |
| `getLastKnownPositionAsync({ maxAge, requiredAccuracy })` | `getLastKnownPosition({ maximumAgeMs, requiredAccuracy })` | Resolves `undefined` (not `null`) when nothing qualifies. |
| `getCurrentPositionAsync({ accuracy, timeInterval })` | `getCurrentPosition({ accuracy, timeoutMs, maximumAgeMs })` | `timeInterval` has no equivalent (it only set an Android request interval); use `timeoutMs` (default 30 s) for a deadline, also in headless code. |
| `watchPositionAsync({ accuracy, timeInterval, distanceInterval }, callback)` | `subscribeToPosition(callback, { accuracy, intervalMs, distanceFilter })` | Returns `{ watchId, remove() }`. An error callback is the third argument. `watchPosition()` / `clearWatch()` is the id-based form. |
| `LocationSubscription.remove()` | `LocationSubscription.remove()` | Calling it twice is safe. |
| `watchHeadingAsync(callback)` | `subscribeToHeading(callback, options?)` | `magHeading` → `magneticHeading`, `trueHeading` (also `-1` until a fix is known), `accuracy` → `headingAccuracy`. `heading.trueHeading >= 0 ? heading.trueHeading : heading.magneticHeading` works as before. |
| `getHeadingAsync()` | `getCurrentHeading()` | |
| `getMotionActivityPermissionsAsync()`, `requestMotionActivityPermissionsAsync()` | `getMotionPermission()`, `requestMotionPermission()` | Resolve with a string such as `'granted'`. |
| `getMotionActivityAsync()` | `getCurrentMotionActivity()` | One `{ type, confidence, timestamp }` (the likeliest activity) instead of a record of all of them; `stationary` → `still`. |
| `watchMotionActivityAsync(callback)` | `subscribeToMotionActivity(callback)` | |
| `installWebGeolocationPolyfill()` | `installGeolocationPolyfill()` | |
| `deferredUpdatesInterval`, `deferredUpdatesDistance` | `batchIntervalMs`, `batchDistance` | Whichever is reached first hands the batch over (Expo waits for both). |
| `startLocationUpdatesAsync(task, options)` | `startBackgroundUpdates(options)` | Locations arrive in the background handler as `{ name: 'backgroundLocation', payload: { locations } }`. Android options (foreground service notification) go in `options.android`. |
| `hasStartedLocationUpdatesAsync(task)` | `getBackgroundStatus().running` | Synchronous. |
| `stopLocationUpdatesAsync(task)` | `stopBackgroundUpdates()` | |
| `startGeofencingAsync(task, regions)` | `removeAllGeofences()` then `addGeofences(regions)` | `addGeofence()` replaces a region with the same identifier, so re-adding one moves it. Region fields: `notifyOnEnter` → `notifyOnEntry`, `notifyOnExit`, `identifier`, `latitude`, `longitude`, `radius`. |
| `stopGeofencingAsync(task)` | `removeAllGeofences()` | |
| `hasStartedGeofencingAsync(task)` | `getMonitoredGeofences()` | Not empty while regions are monitored. |
| `TaskManager.defineTask(task, ({ data: { eventType, region } }) => ...)` | `registerBackgroundHandler((event) => ...)` | `event.name === 'geofenceTransition'`; `GeofencingEventType.Enter` / `Exit` → `event.payload.transition === 'enter'` / `'exit'`; `region.identifier` → `event.payload.identifier`. Call it at the top level of `index.ts`. |
| `reverseGeocodeAsync({ latitude, longitude })` | `reverseGeocode({ latitude, longitude })` | Field names below. |
| `geocodeAsync(address)` | `geocode(address)` | Results carry `latitude` / `longitude`. |
| A custom module around `CLLocationManager.startMonitoringLocationPushes` | `startMonitoringLocationPushes()`, `stopMonitoringLocationPushes()` | iOS 15+; resolves with the hex APNs token. See [docs/location-push.md](docs/location-push.md). |

### `LocationObject` → `Location`

| expo-location | munim-location |
| --- | --- |
| `coords.latitude`, `coords.longitude` | `latitude`, `longitude` |
| `coords.accuracy` | `horizontalAccuracy` |
| `coords.altitude` | `altitude` |
| `coords.altitudeAccuracy` | `verticalAccuracy` |
| `coords.heading` (direction of travel) | `course` |
| `coords.speed` | `speed` |
| `timestamp` | `timestamp` (epoch ms) |
| `mocked` | `isMock` |

### `LocationGeocodedAddress` → `Address`

| expo-location | munim-location |
| --- | --- |
| `name` | `name` |
| `streetNumber` | `streetNumber` |
| `street` | `street` |
| `district` | `subLocality` |
| `city` | `locality` |
| `subregion` | `subAdministrativeArea` |
| `region` | `administrativeArea` |
| `postalCode` | `postalCode` |
| `country` | `country` |
| `isoCountryCode` | `isoCountryCode` |
| `timezone` | `timeZone` |
| `formattedAddress` | `formattedAddress` |

### Example

```typescript
// Before (expo-location)
const permission = await Location.getForegroundPermissionsAsync()
if (permission.status !== 'granted' && permission.canAskAgain) {
  await Location.requestForegroundPermissionsAsync()
}
const last = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 })
const watcher = await Location.watchPositionAsync(
  { accuracy: Location.Accuracy.Balanced, timeInterval: 1000, distanceInterval: 3 },
  (location) => send(location.coords.latitude, location.coords.longitude)
)
watcher.remove()

// After (munim-location)
import {
  Accuracy,
  getLastKnownPosition,
  getPermissionStatus,
  requestForegroundPermission,
  subscribeToPosition,
} from 'munim-location'

const permission = await getPermissionStatus()
if (!permission.foreground && permission.canAskAgain) {
  await requestForegroundPermission()
}
const last = await getLastKnownPosition({ maximumAgeMs: 5 * 60 * 1000 })
const subscription = subscribeToPosition(
  (location) => send(location.latitude, location.longitude),
  { accuracy: Accuracy.Balanced, intervalMs: 1000, distanceFilter: 3 }
)
subscription.remove()
```

Geofencing with a headless handler:

```typescript
// index.ts (top level, before the app registers)
import {
  Accuracy,
  addGeofences,
  getCurrentPosition,
  getLastKnownPosition,
  registerBackgroundHandler,
  removeAllGeofences,
} from 'munim-location'

registerBackgroundHandler(async (event) => {
  if (event.name !== 'geofenceTransition') return
  const { identifier, transition } = event.payload // 'enter' | 'exit' | 'dwell'
  const location =
    (await getLastKnownPosition({ maximumAgeMs: 2 * 60 * 1000 })) ??
    (await getCurrentPosition({ accuracy: Accuracy.Balanced, timeoutMs: 15000 }).catch(() => undefined))
  if (location) await upload(identifier, transition, location)
})

// In the app, after Always access is granted:
await removeAllGeofences()
await addGeofences([
  { identifier: 'map-active-geofence', latitude, longitude, radius: 200, notifyOnEntry: true, notifyOnExit: true },
])
```

## 🔧 API Reference

Every Promise rejects with a `LocationError` whose `code` is stable (`E_LOCATION_PERMISSION_DENIED`, `E_LOCATION_SERVICES_DISABLED`, `E_LOCATION_TIMEOUT`, `E_LOCATION_UNAVAILABLE`, `E_BACKGROUND_MODE_MISSING`, `E_FOREGROUND_SERVICE`, `E_GEOFENCE`, `E_GEOFENCE_LIMIT`, `E_GEOCODE`, `E_MOCK_LOCATION`, `E_NO_ACTIVITY`, `E_LOCATION_PUSH`, `E_UNSUPPORTED`, ...).

### Permissions

#### `getPermissionStatus()`

Returns the current permission state without prompting.

**Returns:** `Promise<PermissionStatus>` — `{ status, accuracy, foreground, background, precise, canAskAgain, canAskAgainBackground, locationServicesEnabled }`. `status` is `notDetermined`, `restricted`, `denied`, `whenInUse`, or `always`; `accuracy` is `full` or `reduced`.

- `canAskAgain` — whether a foreground prompt (or an upgrade from approximate to precise) can still be shown. Android: `false` after "don't ask again".
- `canAskAgainBackground` — whether `requestBackgroundPermission()` can still show anything. `false` once background is granted, and when only Settings can grant it: on iOS after `requestBackgroundPermission()` used its one-time Always prompt (recorded in `UserDefaults`, so it resets on reinstall) and the status is still `whenInUse`; on Android 10+ after the background request was denied and `shouldShowRequestPermissionRationale(ACCESS_BACKGROUND_LOCATION)` is `false` again (the same rule as foreground). Without foreground access it follows `canAskAgain`. When `background` and `canAskAgainBackground` are both `false`, offer `openAppSettings()`.

```typescript
const permission = await getPermissionStatus()
if (!permission.background && !permission.canAskAgainBackground) {
  // Blocked: only Settings can grant Always now.
  await openAppSettings()
}
```

#### `requestForegroundPermission(options?)`

Requests when-in-use access. `options.precise` (default `true`) controls whether Android asks for `ACCESS_FINE_LOCATION`; with `false` it asks for `ACCESS_COARSE_LOCATION` only. iOS resolves once the user answers.

**Returns:** `Promise<PermissionStatus>`

#### `requestBackgroundPermission()`

Requests always / background access. iOS: when nothing is granted yet, the provisional-always flow (the user sees the when-in-use prompt and iOS offers the upgrade later); from when-in-use, the one-time upgrade prompt. iOS does not call back when it decides not to show a prompt, so the Promise resolves with the current status after the prompt closes or after a short grace period. Android 10 shows the dialog; Android 11+ opens the app's location settings page. Request foreground access first. When `canAskAgainBackground` is `false` it resolves right away with the current status, without a prompt or grace period, so calling it again after a denial is cheap.

**Returns:** `Promise<PermissionStatus>`

#### `requestPermission(options?)`

Convenience: `requestForegroundPermission()` and then, when `options.background` is `true` and foreground access was granted, `requestBackgroundPermission()`.

#### `requestTemporaryFullAccuracy(purposeKey)`

iOS 14+: asks for full accuracy for this session when the user chose approximate location. `purposeKey` must be a key of `NSLocationTemporaryUsageDescriptionDictionary`. Android resolves with the current accuracy.

**Returns:** `Promise<'full' | 'reduced'>`

#### `shouldShowRationale(permission?)`

Android `shouldShowRequestPermissionRationale` for `fine` (default), `coarse`, or `background`. Always `false` on iOS.

#### `openAppSettings()`, `openLocationSettings()`

Open the app's settings page, or Android's Location settings (iOS opens the app's settings page for both).

#### `useForegroundPermission(options?)`, `useBackgroundPermission(options?)`, `useMotionPermission(options?)`

React hooks that return `[permission, request, get]`. `permission` is `null` until it was read; the location hooks also follow `authorizationChanged`. Options: `get` (default `true`: read on mount) and `request` (default `false`: ask on mount).

```tsx
const [permission, request] = useForegroundPermission()
if (permission && !permission.foreground) return <Button title="Allow location" onPress={request} />
```

#### `LocationButton`

A React component that shows the system's location button. Because the system draws it, a tap is consent: the app gets location access for this session without the usual permission dialog.

- **iOS 15+**: `CLLocationButton`, when-in-use access until the app is no longer in use. iOS confirms with an alert the first time.
- **Android 17+**: the system location button, precise location for the session. Declare `android.permission.USE_LOCATION_BUTTON` (Expo: `isAndroidLocationButtonEnabled`).
- **Android 16 and below**, or without that permission: a plain button that shows the normal permission dialog. `getCapabilities()` reports `systemLocationButtonAvailable`.

| Prop | Default | Notes |
| --- | --- | --- |
| `label` | `currentLocation` | `none` (icon only), `currentLocation`, `useCurrentLocation`, `sendCurrentLocation`, `sendMyCurrentLocation`, `shareCurrentLocation`, `shareMyCurrentLocation`, `nearMyLocation`, `nearYourLocation`. The system writes and translates the text; a wording the platform lacks shows its closest one. |
| `icon` | `arrowFilled` | iOS: `arrowFilled`, `arrowOutline`, `none`. |
| `backgroundColor`, `textColor` | blue, white | `textColor` also tints the iOS arrow. Platform colours are not supported. |
| `iconColor`, `strokeColor`, `strokeWidth`, `pressedCornerRadius` | from the above | Android. `strokeWidth` is at most 3. |
| `cornerRadius` | `12` | |
| `fontSize` | system size | iOS and the plain Android button. |
| `fallbackLabel` | English text for `label` | Text of the plain Android button; pass a translated one. |
| `onPermissionResult` | | `(granted: boolean)` after a tap. Take the fix here. |
| `onError` | | Android: `(error: LocationError)` when the system button could not be shown; the plain one replaces it. |
| `style` | 48 high | Set a width. Both systems ignore taps on a button that is smaller than 48 × 48 (Android), covered, clipped, or low in contrast. |

### Services and Settings

#### `isLocationServicesEnabled()`

**Returns:** `Promise<boolean>` — the system-wide location switch.

#### `getProviderStatus()`

**Returns:** `Promise<ProviderStatus>` — `{ locationServicesEnabled, gpsEnabled, networkEnabled, passiveEnabled, fusedEnabled, airplaneModeOn, providers }`.

#### `getProviderDetails()`

Android: every LocationManager provider. **Returns:** `Promise<ProviderDetails[]>` — `{ name, enabled, accuracy, powerUsage, supportsAltitude, supportsSpeed, supportsBearing, requiresSatellite, requiresNetwork, requiresCell, hasMonetaryCost }`. An empty array on iOS.

#### `checkLocationSettings(options?)`

Android `SettingsClient.checkLocationSettings` for `options.priority` (default `highAccuracy`) and `options.needBle`. Resolves `{ satisfied, resolvable, locationUsable, gpsUsable, networkLocationUsable, bleUsable, statusCode, message, ... }`. iOS reports the services switch and permission.

#### `requestLocationSettingsResolution(options?)`

Android: shows the Google Play services dialog that turns location (or high accuracy) on and resolves whether the settings are satisfied afterwards; also emits `locationSettingsResolved`. iOS resolves whether location is usable.

#### `startServiceSession(options?)`

iOS 18+ `CLServiceSession`. `options.authorization` is `none`, `whenInUse` (default), or `always`; `options.fullAccuracyPurposeKey` requests full accuracy. Returns `{ id, supported, stop() }` and emits `serviceSessionDiagnostic`. Android returns `supported: false`.

#### `startBackgroundActivitySession()`

iOS 17+ `CLBackgroundActivitySession` (start it in the foreground). Returns `{ id, supported, stop() }`; iOS 18 emits `backgroundActivitySessionDiagnostic`. Android returns `supported: false`.

### Positions

#### `getCurrentPosition(options?)`

One-shot position.

**Parameters:**

- `accuracy?` (`bestForNavigation` | `best` | `nearestTenMeters` | `hundredMeters` | `kilometer` | `threeKilometers` | `reduced`, default `best`)
- `priority?` (`auto` | `highAccuracy` | `balanced` | `lowPower` | `passive`, default `auto` = derived from `accuracy`; Android)
- `timeoutMs?` (default `30000`): rejects with `E_LOCATION_TIMEOUT`. iOS resolves with the best fix seen when one arrived but never reached the requested accuracy.
- `maximumAgeMs?` (default `0`): accept a cached fix this fresh.
- `granularity?` (`permissionLevel` | `fine` | `coarse`; Android)
- `durationMs?`: Android `CurrentLocationRequest` duration (defaults to `timeoutMs`).
- `provider?` (Android, default `auto`): `auto` (Google Play services when present, else the platform), `playServices` (rejects with `E_UNSUPPORTED` without it), `platform` (LocationManager's best enabled provider), or one LocationManager provider: `fused`, `gps`, `network`, `passive` (rejects with `E_LOCATION_UNAVAILABLE` when it is off).

With approximate location iOS resolves with the first fix, since no better one will come.

**Returns:** `Promise<Location>`

#### `Accuracy`

Presets with expo-location's meaning, usable anywhere an `accuracy` option is: `Accuracy.Lowest` (`threeKilometers`), `Low` (`kilometer`), `Balanced` (`hundredMeters`), `High` (`nearestTenMeters`), `Highest` (`best`), `BestForNavigation` (`bestForNavigation`). With `priority: 'auto'` Android maps them to low power, balanced, and high accuracy like Expo. Play services holds low-power and balanced one-shot requests back while the device lies still, and low power only uses cell towers and Wi-Fi scans that were already made, so a Wi-Fi-only phone without a SIM could get no fix at all. On Android a low-power or balanced one-shot request (`getCurrentPosition`, or the first fix of a watch) that has no fix after a third of its duration (1–5 s) therefore also asks the platform network provider once: Wi-Fi / cell positioning, never GNSS, which may answer with a recent fix it already has (up to about 20 s old); the first fix wins. With coarse granularity (`reduced`) a low-power request asks the fused provider again at balanced power instead.

#### `getLastKnownPosition(options?)`

The most recent cached fix, filtered by `maximumAgeMs` and `requiredAccuracy` (metres). Never turns on GPS.

**Returns:** `Promise<Location | undefined>`

#### `watchPosition(onLocation, onError?, options?)`

Continuous updates; returns a watch id.

**Options** (all optional): `accuracy`, `priority`, `granularity`, `distanceFilter` (metres), `intervalMs` (default `5000`), `fastestIntervalMs`, `maxUpdateDelayMs` (Android batching), `minUpdateAgeMs`, `maxUpdates`, `waitForAccurateLocation` (Android), `activityType` (`other` | `automotiveNavigation` | `fitness` | `otherNavigation` | `airborne` | `maritime`; iOS, `maritime` needs iOS 27), `pausesLocationUpdatesAutomatically` (iOS), `useLiveUpdates` (iOS 17+ `CLLocationUpdate.liveUpdates`), `allowsBackgroundLocationUpdates` and `showsBackgroundLocationIndicator` (iOS), `batchSize` / `batchIntervalMs` / `batchDistance` (native delivery batching, both platforms; default `0` = every fix right away), `provider` (Android; see [`getCurrentPosition()`](#getcurrentpositionoptions)), `pauseWhenStationary` (both platforms, Google Play services only on Android, default `false`; see [Battery-friendly tracking](#battery-friendly-tracking)).

`onLocation` runs once per fix, also when fixes arrive as a batch. On Android a watch opens with a one-shot request at the same priority (a cached fix no older than `minUpdateAgeMs`, or twice `intervalMs` and at least 10 s, else a new one), because Google Play services throttles continuous requests while the device lies still and the first streamed fix can take 20 s or more; that fix counts as the first delivery (`maxUpdates`, `distanceFilter`) and is dropped if the stream delivered first. iOS delivers the first fix promptly by itself. `distanceFilter` always lets the first fix through, then only fixes at least that far from the last delivered one (Android applies it in the library rather than with `setMinUpdateDistanceMeters`, which can withhold every fix from a device that does not move).

#### `subscribeToPosition(onLocation, options?, onError?)`

`watchPosition()` with a handle: returns `{ watchId, remove() }`. Same options. `remove()` stops the watch and is safe to call twice.

#### `subscribeToPositionBatches(onLocations, options?, onError?)`

Like `subscribeToPosition()`, but `onLocations` receives each native batch at once (oldest first): one JavaScript wake-up per `batchSize` fixes (default `10`) per `batchIntervalMs` after the first buffered fix (default `30000`), or once the fixes cover `batchDistance` metres (default `0` = off). Returns `{ watchId, remove() }`.

#### `flushLocations()`

Hands buffered fixes over now (watches and background updates). Android also asks the Fused Location Provider to deliver its `maxUpdateDelayMs` batches. **Returns:** `Promise<void>`

#### `clearWatch(watchId)`, `clearAllWatches()`

Stop one or every watch. Fixes still buffered for that watch are dropped.

#### `Location`

```typescript
interface Location {
  latitude: number
  longitude: number
  altitude?: number            // iOS: MSL; Android: WGS84 ellipsoid
  ellipsoidalAltitude?: number // iOS 15+, Android
  mslAltitude?: number         // iOS, Android 14+ (when reported)
  mslAltitudeAccuracy?: number // iOS, Android 14+
  horizontalAccuracy: number
  verticalAccuracy?: number
  speed?: number               // m/s
  speedAccuracy?: number
  course?: number              // degrees from true north
  courseAccuracy?: number
  timestamp: number            // epoch ms
  elapsedRealtimeNanos?: number            // Android
  elapsedRealtimeUncertaintyNanos?: number // Android 10+
  floor?: number               // iOS
  provider?: string            // 'gps' | 'network' | 'fused' | 'corelocation' ...
  isMock: boolean
  isSimulatedBySoftware?: boolean // iOS 15+
  isProducedByAccessory?: boolean // iOS 15+
  satelliteCount?: number         // Android, when reported
}
```

#### `getMslAltitude(location)`

Altitude above mean sea level, the one people expect to see. Returns the location's own `mslAltitude` when it has one (always on iOS); otherwise Android 14+ converts the ellipsoidal altitude with the system's geoid model, which can differ from it by up to about 100 m. **Returns:** `Promise<{ altitude, accuracy? }>`. Rejects with `E_UNSUPPORTED` below Android 14.

#### Web Geolocation API

`geolocation` has the functions of the web's `navigator.geolocation` and `@react-native-community/geolocation`: `getCurrentPosition(success, error?, options?)`, `watchPosition(success, error?, options?)`, `clearWatch(id)`, `requestAuthorization(success?, error?)`, `setRNConfiguration({ skipPermissionRequests, authorizationLevel, locationProvider, enableBackgroundLocationUpdates })`, and `stopObserving()` (ends the watches started through it). It asks for permission by itself unless `skipPermissionRequests` is set. Options: `timeout` (default 10 minutes), `maximumAge` (default `0`, as on the web), `enableHighAccuracy`, `distanceFilter` (default `0`), `interval`, `fastestInterval`, `useSignificantChanges`. Errors carry `code` 1 (permission denied), 2 (unavailable), or 3 (timeout). `coords.altitude` is `Location.altitude`.

`installGeolocationPolyfill()` puts it at `navigator.geolocation` for web libraries.

### Background

#### `registerBackgroundHandler(handler)`

Registers the handler for background-origin events (see [Background and Terminated Behavior](#background-and-terminated-behavior)) and replays persisted events. The handler receives `{ name, payload, timestamp, replayed, headless }`. Returns an unregister function.

#### `getPendingBackgroundEvents()`, `clearPendingBackgroundEvents()`

Read or drop events persisted while no JavaScript listener was attached (at most 500 are kept).

#### `startBackgroundUpdates(options?)`

Continuous updates that keep running in the background and arrive as `backgroundLocation`. Takes the `watchPosition` options (with `allowsBackgroundLocationUpdates: true` and `intervalMs: 10000` by default; `batchSize` / `batchIntervalMs` / `batchDistance` group the fixes into fewer `backgroundLocation` events and headless tasks, and `pauseWhenStationary` saves battery while the device is still) plus `android`:

- `mode` (`foregroundService` default | `pendingIntent`)
- `notificationTitle`, `notificationText`, `notificationChannelId`, `notificationChannelName`, `notificationIconResourceName`, `notificationColor` (`#RRGGBB`)
- `provider` other than `auto` / `playServices` works with `foregroundService` only
- `restartOnBoot` (default `false`), `stopOnTaskRemoved` (default `false`)

**Returns:** `Promise<boolean>`

#### `stopBackgroundUpdates()`

**Returns:** `Promise<void>`

#### `startSignificantLocationChanges()`, `stopSignificantLocationChanges()`

iOS significant-change monitoring (relaunches a terminated app); Android low-power PendingIntent request. Locations arrive as `significantLocationChange`.

#### `startVisitMonitoring()`, `stopVisitMonitoring()`

iOS `CLVisit` monitoring; visits arrive as `visit` with `arrivalTimestamp` / `departureTimestamp`. Android rejects with `E_UNSUPPORTED`.

#### `getBackgroundStatus()`

**Returns:** `BackgroundStatus` — `{ running, mode, significantChanges, visits, geofenceCount, pendingEventCount, stationaryPaused }`.

### Geofencing

#### `addGeofence(region)`, `addGeofences(regions)`

**Parameters:**

- `identifier` (string), `latitude`, `longitude`, `radius` (metres)
- `notifyOnEntry?` (default `true`), `notifyOnExit?` (default `true`), `notifyOnDwell?` (default `false`), `loiteringDelayMs?` (default `30000`)
- `expirationMs?` (default `0` = never)
- `notifyOnStartIfInside?` (default `false`): emit `enter` right away when already inside.
- `notificationResponsivenessMs?` (Android, default `0`): how late a transition may be reported. A few minutes save a lot of battery.

Re-adding an identifier replaces it. Transitions arrive as `geofenceTransition` (`enter`, `exit`, `dwell`), state determinations as `geofenceState`.

#### `removeGeofence(identifier)`, `removeAllGeofences()`

#### `getMonitoredGeofences()`

**Returns:** `Promise<GeofenceRegion[]>`

#### `requestGeofenceState(identifier)`

**Returns:** `Promise<'inside' | 'outside' | 'unknown'>`. Android answers from the last transition, or compares the last known fix with the circle.

#### `getMaxMonitoredGeofences()`

`20` on iOS (shared with beacon regions), `100` on Android.

### Beacons (iOS)

#### `startBeaconRanging({ identifier, uuid, major?, minor? })`, `stopBeaconRanging(identifier)`

Results arrive as `beaconsRanged` (`{ identifier, beacons: [{ uuid, major, minor, proximity, accuracy, rssi, timestamp }] }`). Android emits `beaconRangingError` with `E_UNSUPPORTED`.

#### `startBeaconMonitoring({ identifier, uuid, major?, minor?, notifyEntryStateOnDisplay? })`, `stopBeaconMonitoring(identifier)`

Beacon-region transitions arrive as `geofenceTransition` with `kind: 'beacon'` and, on iOS 17+, `beacon: { uuid, major?, minor? }`: which beacon it was when the region accepts any `major` / `minor`.

### Heading and Altitude

#### `startHeadingUpdates(options?)`, `stopHeadingUpdates()`

Compass updates as `heading` events (`{ magneticHeading, trueHeading, headingAccuracy, x?, y?, z?, conservativeHeadingAccuracy?, attitude?, timestamp, source }`; the two optional ones come from Android's Fused Orientation Provider). Options: `headingFilter` (degrees, default `1`), `orientation` (`portrait`, `portraitUpsideDown`, `landscapeLeft`, `landscapeRight`, `faceUp`, `faceDown`, or `interface` to follow the way your UI is rotated), `showsCalibrationDisplay` (iOS, default `true`), `useFusedOrientation` (Android 13+, default `true`), `samplingPeriodMs` (Android, default `100`). `trueHeading` is `-1` until a location fix is known.

#### `subscribeToHeading(onHeading, options?)`

Compass updates with a handle: returns `{ remove() }`. Same options as `startHeadingUpdates()`. Updates run while at least one subscription is active; the last `remove()` stops them.

#### `getCurrentHeading(timeoutMs?)`

**Returns:** `Promise<Heading>`

#### `dismissHeadingCalibrationDisplay()`

iOS: hides the calibration overlay.

#### `startAltitudeUpdates(options?)`, `stopAltitudeUpdates()`

Barometric altitude as `altitude` events. iOS: `kind: 'relative'` (`relativeAltitude`, `pressure` in kPa) and, with `absolute: true` on iOS 15+, `kind: 'absolute'` (`altitude`, `accuracy`, `precision`). Android: `kind: 'pressure'` (`pressure`, `altitude` from the standard atmosphere, `relativeAltitude`). iOS emits `altitudeError` with `E_MOTION_PERMISSION_PENDING` / `E_MOTION_PERMISSION_DENIED` while Motion & Fitness access is missing.

### Motion Activity

#### `getMotionPermission()`, `requestMotionPermission()`

**Returns:** `Promise<'notDetermined' | 'granted' | 'denied' | 'restricted' | 'unavailable'>`. iOS: Motion & Fitness (`requestMotionPermission()` shows the prompt; needs `NSMotionUsageDescription`). Android 10+: `ACTIVITY_RECOGNITION` runtime permission (rejects with `E_MOTION_PERMISSION_DENIED` when the manifest does not declare it); Android 9 and below: granted when the Play services permission is declared. `unavailable`: no motion coprocessor (iOS) or no Google Play services (Android).

#### `subscribeToMotionActivity(onActivity, onError?)`

Motion activity changes with a handle: returns `{ remove() }`. `onActivity` gets `{ type, confidence, timestamp }` with `type` one of `still`, `walking`, `running`, `cycling`, `automotive`, `unknown`. iOS reports every change with `low` / `medium` / `high` confidence; Android reports each confident transition (`high`) and nothing until the first one.

#### `startMotionActivityUpdates()`, `stopMotionActivityUpdates()`

The same stream as `motionActivity` events. Rejects with `E_MOTION_PERMISSION_DENIED` or `E_UNSUPPORTED`.

#### `getLastMotionActivity()`

**Returns:** `Promise<MotionActivity | undefined>` — the latest activity this process has seen.

#### `getCurrentMotionActivity(options?)`

One reading of what the device is doing now, without running updates. `options.timeoutMs` defaults to `15000`. **Returns:** `Promise<MotionActivity>` (`E_LOCATION_TIMEOUT` when none arrives). Android samples Activity Recognition once, so unlike the transition stream it answers right away and has a `low` / `medium` / `high` confidence.

#### `getMotionActivityHistory({ from, to? })`

iOS: the activities between two times (epoch ms or `Date`; `to` defaults to now), oldest first. Core Motion records them for seven days, also while the app is not running. Android rejects with `E_UNSUPPORTED`.

### GNSS (Android)

#### `getGnssInfo()`

**Returns:** `Promise<GnssInfo>` — `{ supported, hardwareModelName?, yearOfHardware?, hasMeasurements, hasNavigationMessages, hasAntennaInfo, hasSatelliteBlocklist, hasMeasurementCorrections, hasLowPowerMode, hasSatellitePvt, hasAccumulatedDeltaRange, capabilities, signalTypes }`. `capabilities` lists further supported `GnssCapabilities` flags (Android 14+: `msb`, `msa`, `scheduling`, `measurementCorrelationVectors`, `powerMultibandTracking`, ...; Android 17: `engineRestartAfterPowerModeChange`), `signalTypes` the `{ constellation, carrierFrequencyHz, codeType }` the chipset can track. iOS returns `supported: false`.

#### `startGnssUpdates(options?)`, `stopGnssUpdates()`

Needs fine location and keeps a GPS request open while running (GNSS callbacks only report while the engine runs). Options: `status` (default `true`: `gnssStatus`, `gnssFirstFix`, `gnssStarted`, `gnssStopped`), `nmea` (`nmea`), the opt-in high-rate streams `measurements` (`gnssMeasurements`) and `navigationMessages` (`gnssNavigationMessage`), and `antennaInfo` (Android 11+, `gnssAntennaInfo`: carrier frequency and phase-centre offset per antenna; rejects with `E_UNSUPPORTED` when the chipset does not report it). With `measurements`: `fullTracking` (Android 12+) turns off duty cycling and `measurementIntervalMs` (Android 13+) sets the interval. The measurement clock has `timeNanosExact` and `fullBiasNanosExact` as text, because a JavaScript number loses up to 128 ns (38 m) of them. iOS rejects with `E_UNSUPPORTED`.

### Geocoding

#### `geocode(address, options?)`

#### `reverseGeocode({ latitude, longitude }, options?)`

**Options:** `locale` (BCP-47, default device locale), `maxResults` (default `5`), `provider` (iOS: `auto` = MapKit on iOS 26+ and `CLGeocoder` before or when `region` is set, `clgeocoder`, `mapkit`), and for `geocode()` `region` (`{ latitude, longitude, radius }` in metres: iOS prefers results there, Android returns only those; MapKit's own geocoder ignores it, so don't combine it with `provider: 'mapkit'`).

**Returns:** `Promise<Address[]>` — `{ latitude?, longitude?, name?, streetNumber?, street?, subLocality?, locality?, subAdministrativeArea?, administrativeArea?, postalCode?, country?, isoCountryCode?, timeZone?, formattedAddress?, shortAddress?, areasOfInterest?, inlandWater?, ocean?, phone?, url? }`. No results resolve to an empty array.

#### `isGeocoderAvailable()`

Android `Geocoder.isPresent()`; always `true` on iOS.

### Location Push (iOS)

#### `startMonitoringLocationPushes()`

iOS 15+: starts monitoring APNs `location` pushes and resolves with the hex APNs token your server sends them to (`apns-push-type: location`, topic `<bundle id>.location-query`). A push wakes the app's Location Push Service Extension, which takes a fix and reports it; iOS delivers pushes only while the person has granted Always access. Needs the `com.apple.developer.location.push` entitlement (Expo: `iosLocationPushEntitlement: true`). Rejects with `E_LOCATION_PUSH` when iOS refuses, with the reason spelled out (no extension embedded, no `aps-environment`, or no entitlement), and with `E_UNSUPPORTED` on Android. Setup, a sample extension, and the payload contract: [docs/location-push.md](docs/location-push.md).

**Returns:** `Promise<string>`

#### `stopMonitoringLocationPushes()`

Stops monitoring (call it on sign-out). A no-op on Android.

### Mock Locations (Android)

#### `setMockLocationEnabled(enabled)`, `setMockLocation(location)`

Development builds only: the app must be the selected mock location app (Developer options, or `adb shell appops set <package> android:mock_location allow`) and declare `ACCESS_MOCK_LOCATION` in a debug manifest. Drives both the GPS test provider and fused mock mode. iOS rejects with `E_UNSUPPORTED` (use an Xcode GPX scheme).

### Utilities

#### `isLocationAvailable()`

Services on, permission granted, and (Android) a provider able to report.

#### `getCapabilities()`

**Returns:** `Promise<LocationCapabilities>` — `platform`, `osVersion`, `locationServicesEnabled`, `headingAvailable`, `significantChangeAvailable`, `visitsAvailable`, `regionMonitoringAvailable`, `maxMonitoredRegions`, `geofencingEngine` (`clmonitor`, `regionMonitoring`, `geofencingClient`, `none`), `beaconRangingAvailable`, `beaconMonitoringAvailable`, `liveUpdatesAvailable`, `serviceSessionAvailable`, `backgroundActivitySessionAvailable`, `temporaryFullAccuracyAvailable`, `altimeterAvailable`, `absoluteAltitudeAvailable`, `gnssStatusAvailable`, `nmeaAvailable`, `gnssMeasurementsAvailable`, `gnssNavigationMessagesAvailable`, `fusedLocationAvailable`, `fusedOrientationAvailable`, `geocoderAvailable`, `mockLocationAvailable`, `backgroundLocationModeEnabled`, `locationPushAvailable`, `motionActivityAvailable`, `gnssAntennaInfoAvailable`, `motionActivityHistoryAvailable`, `mslAltitudeConversionAvailable`, `systemLocationButtonAvailable`, `widgetUpdatesAuthorized` (iOS: the app's widgets may use location), `maxGeofenceRadius` (iOS clamps larger ones; `-1` on Android).

#### `getDistance(from, to)`, `getBearing(from, to)`, `getDestination(from, bearing, distance)`, `isPointWithinRadius(point, center, radius)`

Pure TypeScript geodesy: WGS84 Vincenty distance in metres (the model Android's `Location.distanceBetween` uses), initial bearing in degrees, destination point, and radius test.

### Events

Use `addEventListener(eventName, callback)`; it returns an unsubscribe function.

| Event | Payload |
| --- | --- |
| `location` | `{ watchId, locations }` for `watchPosition()` (the callback form is usually simpler). |
| `locationError` | `{ code, message, watchId?, source? }` |
| `locationAvailability` | Android: `{ watchId?, available }` |
| `locationUpdatesPaused`, `locationUpdatesResumed` | iOS auto-pause and `pauseWhenStationary` (`source: 'motion'`, both platforms): `{ watchId?, source? }` |
| `liveUpdateDiagnostic` | iOS 17+: `{ watchId, stationary?, insufficientlyInUse?, locationUnavailable?, accuracyLimited?, authorizationDenied?, authorizationDeniedGlobally?, authorizationRestricted?, authorizationRequestInProgress?, serviceSessionRequired? }` |
| `authorizationChanged` | `PermissionStatus` when permission or the services switch changes (Android checks on resume). |
| `providerChanged` | `{ locationServicesEnabled, gpsEnabled?, networkEnabled? }` |
| `airplaneModeChanged` | Android: `{ airplaneModeOn }` |
| `backgroundLocation` | `{ locations }` from `startBackgroundUpdates()` |
| `significantLocationChange` | `{ locations }` |
| `visit` | iOS: `{ latitude, longitude, horizontalAccuracy, arrivalTimestamp?, departureTimestamp? }` |
| `backgroundLaunch` | `{ reason, timestamp }` — iOS `location` relaunch, Android `boot` / `packageReplaced` |
| `geofenceTransition` | `{ identifier, transition, kind, timestamp, location?, beacon? }` |
| `geofenceState` | `{ identifier, state, kind, timestamp?, beacon? }`; iOS 18 adds the `CLMonitor` diagnostics (`authorizationDenied`, `accuracyLimited`, `conditionLimitExceeded`, `serviceSessionRequired`, ...) |
| `geofenceError`, `geofenceExpired` | `{ code, message, identifier? }`, `{ identifier }` |
| `beaconsRanged`, `beaconRangingError` | iOS ranging results and failures |
| `heading`, `headingCalibrationNeeded` | Compass samples; calibration hint |
| `altitude`, `altitudeError` | Barometer samples and errors |
| `gnssStatus`, `gnssFirstFix`, `gnssStarted`, `gnssStopped`, `nmea`, `gnssMeasurements`, `gnssNavigationMessage` | Android GNSS streams |
| `serviceSessionDiagnostic`, `backgroundActivitySessionDiagnostic` | iOS 18 session diagnostics |
| `locationSettingsResolved` | Android: `{ satisfied }` after the settings dialog |
| `motionActivity`, `motionActivityError` | `{ type, confidence, timestamp }`; `{ code, message, source? }` (for example `pauseWhenStationary` without permission) |
| `gnssAntennaInfo` | Android 11+: `{ antennas: [{ carrierFrequencyMHz, phaseCenterOffset: { x, xUncertainty, y, yUncertainty, z, zUncertainty }, hasPhaseCenterVariationCorrections, hasSignalGainCorrections, phaseCenterVariationCorrections?, signalGainCorrections? }], timestamp }`; the corrections are `{ deltaTheta, deltaPhi, corrections, uncertainties }` grids |

## 🔍 Troubleshooting

### Common Issues

1. **`E_LOCATION_PERMISSION_DENIED`**: request permission first; on Android also check that the manifest declares the permission.
2. **`E_LOCATION_TIMEOUT` indoors**: lower `accuracy` (for example `hundredMeters`) or pass `maximumAgeMs` to accept a recent cached fix.
3. **No background updates on iOS**: add the `location` background mode and request always access; `E_BACKGROUND_MODE_MISSING` means the mode is missing.
4. **Android 14 `E_FOREGROUND_SERVICE`**: declare `FOREGROUND_SERVICE_LOCATION` and grant location before starting the service while the app is visible.
5. **Geofences never fire on Android 10+**: geofencing needs both fine and background location.
6. **Android geocoding returns nothing**: `isGeocoderAvailable()` is `false` on devices without a geocoder backend (no Google Play services).
7. **No altitude events on iOS**: add `NSMotionUsageDescription` and allow Motion & Fitness.
8. **`E_LOCATION_PUSH`**: iOS refused location push monitoring; the message says why. The app needs the `com.apple.developer.location.push` entitlement in its provisioning profile (Apple grants it on request; Expo: `iosLocationPushEntitlement: true`), an `aps-environment` entitlement, and an embedded Location Push Service Extension ([docs/location-push.md](docs/location-push.md)).

### Xcode 27

- Apps built with Xcode 27 must adopt the UIScene lifecycle or they crash at launch on iOS 27 (Apple TN3187). Bare React Native apps need a `SceneDelegate`; see `example/ios/MunimLocationExample/AppDelegate.swift`. Expo SDK 57 apps set `expo-build-properties` → `ios.enableSceneSupport: true`.
- With the scene lifecycle a launch URL is in `connectionOptions.urlContexts`, not in `launchOptions`; the example passes it on so `Linking.getInitialURL()` works.
- `react-native-nitro-modules` 0.36/0.37 built with Xcode 27 crashes at launch on iOS 17 and older (margelo/nitro#1652); see the munim-bluetooth README for the `RuntimeError.hpp` patch until a fixed Nitro release ships.
- iOS 26/27-only symbols (MapKit geocoding requests, `maritime` activity, `headingBody`) compile only with Xcode 26 / 27; older Xcode builds fall back to the previous APIs.

### Expo-Specific Issues

1. **Development Build Required**: This library requires a development build in Expo. Use `npx expo run:ios`, `npx expo run:android`, or an EAS development build. Expo Go is not supported.
2. **Permissions Not Working**: Make sure the config plugin is listed in `app.json` and rebuild the native project after changing its options.
3. **Build Errors**: Ensure you're using Expo SDK 50+ and have the latest Expo CLI.
4. **Nitro Modules**: Make sure you have `react-native-nitro-modules` installed.

### Example App

`example/` has a screen per feature group and a live event log. **Run checks** (or the deep link `munimlocationexample://checks`) exercises the API with whatever permission the app holds, without showing prompts, and writes `Documents/munim-location-checks.json` on iOS and `MUNIM_LOCATION_CHECKS` lines to logcat on Android.

## 👏 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details on how to submit pull requests, report issues, and contribute to the project.

## 📄 License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

---

<a href="https://github.com/munimtechnologies/munim-location">
  <img alt="Enjoying Munim Technologies? Star the repo on GitHub" src="./.github/resources/star-repo.svg" width="50%">
</a>
