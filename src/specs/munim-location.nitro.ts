import { type HybridObject } from 'react-native-nitro-modules'

// Option structs in this spec use non-optional fields on purpose: Release
// builds can misread optional struct/enum arguments (margelo/nitro#1319).
// `src/index.ts` fills every default before calling into native code.

// ========== Permissions ==========

/** Location authorization, normalised across iOS and Android. */
export type AuthorizationStatus =
  | 'notDetermined'
  | 'restricted'
  | 'denied'
  | 'whenInUse'
  | 'always'

/** iOS accuracyAuthorization; Android fine (`full`) vs coarse (`reduced`). */
export type AccuracyAuthorization = 'full' | 'reduced'

/** Android runtime location permissions. */
export type AndroidLocationPermission = 'fine' | 'coarse' | 'background'

export interface PermissionStatus {
  status: AuthorizationStatus
  accuracy: AccuracyAuthorization
  /** Foreground ("when in use") access is granted. */
  foreground: boolean
  /** Background ("always") access is granted. */
  background: boolean
  /** Precise location is available (iOS full accuracy, Android fine). */
  precise: boolean
  /**
   * Whether a system prompt can still be shown. Android: false after
   * "don't ask again"; iOS: true only while the status is notDetermined (or
   * whenInUse, which can be upgraded to always once).
   */
  canAskAgain: boolean
  /**
   * Whether a background ("always") request can still show the system UI.
   * False once background is granted, and once the user has permanently
   * declined it: Android after the background request was denied and the
   * rationale flag is false again ("don't ask again"); iOS after
   * `requestBackgroundPermission()` already used its one-time upgrade
   * prompt and the status is still whenInUse. Without foreground access it
   * follows `canAskAgain` (background needs foreground first). Matches
   * expo-location's background `canAskAgain`.
   */
  canAskAgainBackground: boolean
  /** System-wide location services switch. */
  locationServicesEnabled: boolean
}

// ========== Location ==========

/** Requested accuracy (iOS desiredAccuracy; mapped to a priority on Android). */
export type LocationAccuracy =
  | 'bestForNavigation'
  | 'best'
  | 'nearestTenMeters'
  | 'hundredMeters'
  | 'kilometer'
  | 'threeKilometers'
  | 'reduced'

/** Android Fused Location Provider priority. `auto` derives it from accuracy. */
export type LocationPriority =
  | 'auto'
  | 'highAccuracy'
  | 'balanced'
  | 'lowPower'
  | 'passive'

/** Android location request granularity. */
export type LocationGranularity = 'permissionLevel' | 'fine' | 'coarse'

/**
 * Which location source answers (Android; iOS always uses Core Location).
 * `auto` is the Fused Location Provider of Google Play services when it is
 * there and the platform LocationManager otherwise. `playServices` insists on
 * the first, `platform` on the second (best enabled provider); `fused`,
 * `gps`, `network`, and `passive` name one LocationManager provider.
 */
export type LocationProviderChoice =
  | 'auto'
  | 'playServices'
  | 'platform'
  | 'fused'
  | 'gps'
  | 'network'
  | 'passive'

/** iOS CLActivityType (`maritime` needs iOS 27). */
export type ActivityType =
  | 'other'
  | 'automotiveNavigation'
  | 'fitness'
  | 'otherNavigation'
  | 'airborne'
  | 'maritime'

export interface Location {
  latitude: number
  longitude: number
  /** Altitude in metres. iOS: above mean sea level; Android: WGS84 ellipsoid. */
  altitude?: number
  /** Height above the WGS84 ellipsoid (iOS 15+, Android). */
  ellipsoidalAltitude?: number
  /**
   * Altitude above mean sea level (iOS; Android 14+ when the provider reports
   * it, else see `getMslAltitude()`).
   */
  mslAltitude?: number
  /** MSL altitude accuracy in metres (iOS, Android 14+). */
  mslAltitudeAccuracy?: number
  /** Horizontal accuracy radius in metres (68% confidence). */
  horizontalAccuracy: number
  verticalAccuracy?: number
  /** Metres per second. */
  speed?: number
  speedAccuracy?: number
  /** Course / bearing in degrees from true north. */
  course?: number
  courseAccuracy?: number
  /** Unix epoch milliseconds. */
  timestamp: number
  /** Android: SystemClock.elapsedRealtimeNanos of the fix. */
  elapsedRealtimeNanos?: number
  elapsedRealtimeUncertaintyNanos?: number
  /** iOS: building floor level, when known. */
  floor?: number
  /** Android provider (`gps`, `network`, `fused`, `passive`); iOS `corelocation`. */
  provider?: string
  /** True when the platform reports the fix as mocked or simulated. */
  isMock: boolean
  /** iOS 15+: CLLocationSourceInformation.isSimulatedBySoftware. */
  isSimulatedBySoftware?: boolean
  /** iOS 15+: CLLocationSourceInformation.isProducedByAccessory. */
  isProducedByAccessory?: boolean
  /** Android: satellites used in the fix, when reported. */
  satelliteCount?: number
}

export interface CurrentPositionOptions {
  accuracy: LocationAccuracy
  priority: LocationPriority
  /** Fail after this many milliseconds. */
  timeoutMs: number
  /** Accept a cached fix no older than this (0 = always fetch a new one). */
  maximumAgeMs: number
  granularity: LocationGranularity
  /** Android CurrentLocationRequest duration (ms). */
  durationMs: number
  /** Android location source. */
  provider: LocationProviderChoice
}

export interface LastKnownPositionOptions {
  /** Ignore cached fixes older than this (0 = any age). */
  maximumAgeMs: number
  /** Ignore cached fixes less accurate than this, in metres (0 = any). */
  requiredAccuracy: number
}

export interface WatchOptions {
  accuracy: LocationAccuracy
  priority: LocationPriority
  /** Minimum distance in metres between updates (0 = none). */
  distanceFilter: number
  /** Android desired interval (ms). */
  intervalMs: number
  /** Android minimum interval between updates (ms, 0 = default). */
  fastestIntervalMs: number
  /** Android batching: deliver updates late, at most this delay (ms). */
  maxUpdateDelayMs: number
  /** Android: accept cached fixes no older than this (ms, 0 = default). */
  minUpdateAgeMs: number
  /** Stop after this many updates (0 = unlimited). */
  maxUpdates: number
  /** Android: wait for an accurate fix before the first delivery. */
  waitForAccurateLocation: boolean
  granularity: LocationGranularity
  /** iOS activity type. */
  activityType: ActivityType
  /** iOS pausesLocationUpdatesAutomatically. */
  pausesLocationUpdatesAutomatically: boolean
  /** iOS 17+: use CLLocationUpdate.liveUpdates instead of a CLLocationManager. */
  useLiveUpdates: boolean
  /** iOS allowsBackgroundLocationUpdates (needs the `location` background mode). */
  allowsBackgroundLocationUpdates: boolean
  /** iOS showsBackgroundLocationIndicator. */
  showsBackgroundLocationIndicator: boolean
  /**
   * Native delivery batching: hand fixes to JavaScript once this many are
   * buffered (0 or 1 = no count limit). Batching is on when this is above 1,
   * or `batchIntervalMs` or `batchDistance` is above 0.
   */
  batchSize: number
  /**
   * Native delivery batching: hand a partial batch to JavaScript at most
   * this many ms after its first fix (0 = no time limit).
   */
  batchIntervalMs: number
  /**
   * Native delivery batching: hand a partial batch to JavaScript once the
   * buffered fixes cover this many metres of travel (0 = no distance limit).
   */
  batchDistance: number
  /** Android location source. */
  provider: LocationProviderChoice
  /**
   * Drop to a low-power request while the motion coprocessor reports the
   * device still, and go back to the requested accuracy when it moves.
   * Needs motion permission (iOS Motion & Fitness, Android 10+
   * ACTIVITY_RECOGNITION); without it the request is left untouched.
   */
  pauseWhenStationary: boolean
}

/** Which subscription a typed location batch belongs to. */
export type LocationBatchSource = 'watch' | 'background' | 'significantChange'

// ========== Motion activity ==========

export type MotionActivityType =
  | 'still'
  | 'walking'
  | 'running'
  | 'cycling'
  | 'automotive'
  | 'unknown'

export type MotionConfidence = 'low' | 'medium' | 'high'

export interface MotionActivity {
  type: MotionActivityType
  /** Android's transition API only reports confident transitions (`high`). */
  confidence: MotionConfidence
  /** Unix epoch ms when the activity started (iOS) or the transition happened (Android). */
  timestamp: number
}

/** Motion & Fitness (iOS) / ACTIVITY_RECOGNITION (Android) permission. */
export type MotionPermission =
  | 'notDetermined'
  | 'granted'
  | 'denied'
  | 'restricted'
  | 'unavailable'

// ========== Services and settings ==========

export interface ProviderStatus {
  locationServicesEnabled: boolean
  gpsEnabled: boolean
  networkEnabled: boolean
  passiveEnabled: boolean
  /** Android 12+ `fused` LocationManager provider, or Google Play services. */
  fusedEnabled: boolean
  airplaneModeOn: boolean
  /** Android: every LocationManager provider name. */
  providers: string[]
}

export type ProviderAccuracy = 'fine' | 'coarse' | 'unknown'
export type ProviderPowerUsage = 'low' | 'medium' | 'high' | 'unknown'

/** One Android LocationManager provider and what it can report. */
export interface ProviderDetails {
  name: string
  enabled: boolean
  accuracy: ProviderAccuracy
  powerUsage: ProviderPowerUsage
  supportsAltitude: boolean
  supportsSpeed: boolean
  supportsBearing: boolean
  requiresSatellite: boolean
  requiresNetwork: boolean
  requiresCell: boolean
  hasMonetaryCost: boolean
}

export interface LocationSettingsResult {
  satisfied: boolean
  /** Android: a resolution dialog can fix the settings. */
  resolvable: boolean
  locationPresent: boolean
  locationUsable: boolean
  gpsPresent: boolean
  gpsUsable: boolean
  networkLocationPresent: boolean
  networkLocationUsable: boolean
  blePresent: boolean
  bleUsable: boolean
  statusCode: number
  message: string
}

/** iOS 18 CLServiceSession authorization requirement. */
export type ServiceSessionAuthorization = 'none' | 'whenInUse' | 'always'

// ========== Background ==========

/** Android background delivery mode. */
export type AndroidBackgroundMode = 'foregroundService' | 'pendingIntent'

export interface AndroidBackgroundOptions {
  mode: AndroidBackgroundMode
  notificationTitle: string
  notificationText: string
  notificationChannelId: string
  notificationChannelName: string
  /** Drawable or mipmap resource name for the notification icon. */
  notificationIconResourceName: string
  /** `#RRGGBB` accent colour, or empty. */
  notificationColor: string
  /** Restart tracking after reboot / app update (needs RECEIVE_BOOT_COMPLETED). */
  restartOnBoot: boolean
  /** Stop tracking when the user swipes the app away. */
  stopOnTaskRemoved: boolean
}

export interface BackgroundStatus {
  running: boolean
  /** `foregroundService`, `pendingIntent`, `ios`, or empty when stopped. */
  mode: string
  significantChanges: boolean
  visits: boolean
  geofenceCount: number
  /** Events persisted while no JavaScript listener was attached. */
  pendingEventCount: number
  /** Background updates are in their low-power stationary state (`pauseWhenStationary`). */
  stationaryPaused: boolean
}

// ========== Geofencing and beacons ==========

export type GeofenceState = 'inside' | 'outside' | 'unknown'

export interface GeofenceRegion {
  identifier: string
  latitude: number
  longitude: number
  /** Metres. */
  radius: number
  notifyOnEntry: boolean
  notifyOnExit: boolean
  notifyOnDwell: boolean
  /** Dwell delay (ms) before a `dwell` transition. */
  loiteringDelayMs: number
  /** Android: remove after this many ms (0 = never). */
  expirationMs: number
  /** Emit `enter` right away when the device is already inside. */
  notifyOnStartIfInside: boolean
  /**
   * Android: how late a transition may be reported (ms, 0 = as soon as
   * possible). Minutes instead of seconds save a lot of battery.
   */
  notificationResponsivenessMs: number
}

export interface BeaconConstraint {
  identifier: string
  uuid: string
  /** -1 = any major. */
  major: number
  /** -1 = any minor. */
  minor: number
}

// ========== Heading and altitude ==========

/**
 * Which edge of the device is "ahead". `interface` follows the way the app's
 * user interface is rotated (iOS 27+ `headingBody`; interface orientation
 * before; display rotation on Android).
 */
export type HeadingOrientation =
  | 'portrait'
  | 'portraitUpsideDown'
  | 'landscapeLeft'
  | 'landscapeRight'
  | 'faceUp'
  | 'faceDown'
  | 'interface'

export interface HeadingOptions {
  /** Minimum change in degrees between events (0 = every change). */
  headingFilter: number
  orientation: HeadingOrientation
  /** iOS: allow the system compass-calibration overlay. */
  showsCalibrationDisplay: boolean
  /** Android 13+: prefer FusedOrientationProviderClient when available. */
  useFusedOrientation: boolean
  /** Android sensor sampling period (ms). */
  samplingPeriodMs: number
}

export interface Heading {
  /** Degrees from magnetic north. */
  magneticHeading: number
  /** Degrees from true north (needs a location fix; -1 when unknown). */
  trueHeading: number
  /** Maximum deviation in degrees (-1 = invalid). */
  headingAccuracy: number
  /** Raw geomagnetic vector in microteslas (iOS). */
  x?: number
  y?: number
  z?: number
  /** Android Fused Orientation Provider: error bound that also covers undetected disturbance, in degrees. */
  conservativeHeadingAccuracy?: number
  /** Android Fused Orientation Provider: device attitude quaternion `[x, y, z, w]` (East-North-Up frame). */
  attitude?: number[]
  timestamp: number
  /** `corelocation`, `rotationVector`, `geomagneticRotationVector`, or `fusedOrientation`. */
  source: string
}

// ========== GNSS ==========

export interface GnssOptions {
  status: boolean
  nmea: boolean
  /** Opt-in: raw GNSS measurements (high rate). */
  measurements: boolean
  /** Opt-in: decoded navigation message bits. */
  navigationMessages: boolean
  /** Android 11+: GNSS antenna phase-centre info (`gnssAntennaInfo` events). */
  antennaInfo: boolean
  /**
   * Android 12+, with `measurements`: keep the GNSS chipset fully on (no duty
   * cycling), for continuous carrier-phase tracking. Costs battery.
   */
  fullTracking: boolean
  /** Android 13+, with `measurements`: desired interval in ms (0 = every epoch, 1 Hz or faster). */
  measurementIntervalMs: number
}

/** Android 14+ `GnssCapabilities` flags beyond the booleans of `GnssInfo` (the last one: Android 17). */
export type GnssCapability =
  | 'scheduling'
  | 'msb'
  | 'msa'
  | 'singleShotFix'
  | 'onDemandTime'
  | 'geofencing'
  | 'measurementCorrelationVectors'
  | 'measurementCorrectionsForDriving'
  | 'measurementCorrectionsLosSats'
  | 'measurementCorrectionsExcessPathLength'
  | 'measurementCorrectionsReflectingPlane'
  | 'powerTotal'
  | 'powerSinglebandTracking'
  | 'powerMultibandTracking'
  | 'powerSinglebandAcquisition'
  | 'powerMultibandAcquisition'
  | 'powerOtherModes'
  | 'engineRestartAfterPowerModeChange'

/** A signal the GNSS chipset can track (Android 14+). */
export interface GnssSignalType {
  /** `gps`, `galileo`, `glonass`, `beidou`, `qzss`, `irnss`, `sbas`, or `unknown`. */
  constellation: string
  carrierFrequencyHz: number
  /** RINEX tracking code, such as `C` or `Q`. */
  codeType: string
}

export interface GnssInfo {
  supported: boolean
  hardwareModelName?: string
  yearOfHardware?: number
  hasMeasurements: boolean
  hasNavigationMessages: boolean
  hasAntennaInfo: boolean
  hasSatelliteBlocklist: boolean
  hasMeasurementCorrections: boolean
  hasLowPowerMode: boolean
  hasSatellitePvt: boolean
  hasAccumulatedDeltaRange: boolean
  /** Android 14+: further supported capabilities (empty below). */
  capabilities: GnssCapability[]
  /** Android 14+: signals the chipset can track (empty when not reported). */
  signalTypes: GnssSignalType[]
}

// ========== Geocoding ==========

/** iOS geocoder backend. `auto` uses MapKit on iOS 26+ and CLGeocoder before, or when a region is given. */
export type GeocodingProvider = 'auto' | 'clgeocoder' | 'mapkit'

export interface GeocodeOptions {
  /** BCP-47 locale such as `en-US`, or empty for the device locale. */
  locale: string
  maxResults: number
  provider: GeocodingProvider
  /** Forward geocoding: centre of the area to search in. */
  regionLatitude: number
  regionLongitude: number
  /** Radius of that area in metres (0 = no area). */
  regionRadius: number
}

export interface Address {
  latitude?: number
  longitude?: number
  name?: string
  /** House number (iOS subThoroughfare / Android subThoroughfare). */
  streetNumber?: string
  /** Street name (thoroughfare). */
  street?: string
  subLocality?: string
  /** City. */
  locality?: string
  subAdministrativeArea?: string
  /** State or province. */
  administrativeArea?: string
  postalCode?: string
  country?: string
  isoCountryCode?: string
  timeZone?: string
  formattedAddress?: string
  shortAddress?: string
  areasOfInterest?: string[]
  inlandWater?: string
  ocean?: string
  phone?: string
  url?: string
}

// ========== Altitude conversion ==========

export interface MslAltitude {
  /** Metres above mean sea level. */
  altitude: number
  /** Accuracy in metres, when the vertical accuracy is known. */
  accuracy?: number
}

// ========== Mock locations ==========

export interface MockLocation {
  latitude: number
  longitude: number
  altitude: number
  accuracy: number
  speed: number
  bearing: number
}

// ========== Capabilities ==========

export interface LocationCapabilities {
  platform: string
  osVersion: string
  locationServicesEnabled: boolean
  headingAvailable: boolean
  significantChangeAvailable: boolean
  visitsAvailable: boolean
  regionMonitoringAvailable: boolean
  maxMonitoredRegions: number
  /** `clmonitor`, `regionMonitoring`, `geofencingClient`, or `none`. */
  geofencingEngine: string
  beaconRangingAvailable: boolean
  beaconMonitoringAvailable: boolean
  liveUpdatesAvailable: boolean
  serviceSessionAvailable: boolean
  backgroundActivitySessionAvailable: boolean
  temporaryFullAccuracyAvailable: boolean
  altimeterAvailable: boolean
  absoluteAltitudeAvailable: boolean
  gnssStatusAvailable: boolean
  nmeaAvailable: boolean
  gnssMeasurementsAvailable: boolean
  gnssNavigationMessagesAvailable: boolean
  fusedLocationAvailable: boolean
  fusedOrientationAvailable: boolean
  geocoderAvailable: boolean
  mockLocationAvailable: boolean
  backgroundLocationModeEnabled: boolean
  /** iOS 15+: CLLocationManager.startMonitoringLocationPushes is available. */
  locationPushAvailable: boolean
  /** iOS CMMotionActivityManager / Android Activity Recognition transitions. */
  motionActivityAvailable: boolean
  /** Android 11+: the GNSS chipset reports antenna info. */
  gnssAntennaInfoAvailable: boolean
  /** iOS: past activities can be queried (`getMotionActivityHistory()`). */
  motionActivityHistoryAvailable: boolean
  /** Android 14+: `getMslAltitude()` can convert ellipsoidal altitudes. */
  mslAltitudeConversionAvailable: boolean
  /** `LocationButton` is drawn by the system (iOS 15+, Android 17+). */
  systemLocationButtonAvailable: boolean
  /** iOS 14+: the app's widgets may receive location updates. */
  widgetUpdatesAuthorized: boolean
  /** iOS: largest region radius in metres; larger geofences are clamped (-1 = no documented limit). */
  maxGeofenceRadius: number
}

export interface MunimLocation
  extends HybridObject<{ ios: 'swift'; android: 'kotlin' }> {
  // ---------- Events ----------
  /**
   * Single native event channel: `name` plus a JSON payload. Events raised
   * while no listener is attached (iOS background relaunch, Android headless
   * receivers) are persisted and delivered on the next attach.
   */
  setEventListener(listener: (name: string, payload: string) => void): void
  removeEventListener(): void
  /** JSON array of `{ name, payload, timestamp }` persisted background events. */
  getPendingBackgroundEvents(): string
  clearPendingBackgroundEvents(): void
  /**
   * Typed location channel: watch, background, and significant-change fixes
   * arrive here as structs, one call per (possibly batched) delivery, with
   * no JSON in between. While it is set those fixes skip the JSON channel.
   * `watchId` is 0 for background and significant-change batches.
   */
  setLocationListener(
    listener: (
      source: LocationBatchSource,
      watchId: number,
      locations: Location[]
    ) => void
  ): void
  removeLocationListener(): void
  /**
   * Delivers buffered (`batchSize` / `batchIntervalMs`) fixes now. Android
   * also asks the Fused Location Provider to flush `maxUpdateDelayMs` batches.
   */
  flushLocations(): Promise<void>

  // ---------- Permissions ----------
  getPermissionStatus(): Promise<PermissionStatus>
  requestForegroundPermission(precise: boolean): Promise<PermissionStatus>
  requestBackgroundPermission(): Promise<PermissionStatus>
  requestTemporaryFullAccuracy(purposeKey: string): Promise<AccuracyAuthorization>
  shouldShowRationale(permission: AndroidLocationPermission): boolean
  openAppSettings(): Promise<boolean>
  openLocationSettings(): Promise<boolean>

  // ---------- Services ----------
  isLocationServicesEnabled(): Promise<boolean>
  getProviderStatus(): Promise<ProviderStatus>
  /** Android: every LocationManager provider with its properties; empty on iOS. */
  getProviderDetails(): Promise<ProviderDetails[]>
  checkLocationSettings(
    priority: LocationPriority,
    needBle: boolean
  ): Promise<LocationSettingsResult>
  requestLocationSettingsResolution(
    priority: LocationPriority,
    needBle: boolean
  ): Promise<boolean>
  /** iOS 18+ CLServiceSession; returns a session id, or '' when unsupported. */
  startServiceSession(
    authorization: ServiceSessionAuthorization,
    fullAccuracyPurposeKey: string
  ): string
  stopServiceSession(sessionId: string): void
  /** iOS 17+ CLBackgroundActivitySession; returns an id, or '' when unsupported. */
  startBackgroundActivitySession(): string
  stopBackgroundActivitySession(sessionId: string): void

  // ---------- Positions ----------
  getCurrentPosition(options: CurrentPositionOptions): Promise<Location>
  getLastKnownPosition(
    options: LastKnownPositionOptions
  ): Promise<Location | undefined>
  watchPosition(options: WatchOptions): number
  clearWatch(watchId: number): void
  clearAllWatches(): void

  // ---------- Background ----------
  startBackgroundUpdates(
    options: WatchOptions,
    android: AndroidBackgroundOptions
  ): Promise<boolean>
  stopBackgroundUpdates(): Promise<void>
  startSignificantLocationChanges(): Promise<boolean>
  stopSignificantLocationChanges(): void
  startVisitMonitoring(): Promise<boolean>
  stopVisitMonitoring(): void
  getBackgroundStatus(): BackgroundStatus

  // ---------- Geofencing ----------
  addGeofence(region: GeofenceRegion): Promise<void>
  removeGeofence(identifier: string): Promise<void>
  removeAllGeofences(): Promise<void>
  getMonitoredGeofences(): Promise<GeofenceRegion[]>
  requestGeofenceState(identifier: string): Promise<GeofenceState>
  getMaxMonitoredGeofences(): number

  // ---------- Beacons (iOS) ----------
  startBeaconRanging(constraint: BeaconConstraint): void
  stopBeaconRanging(identifier: string): void
  startBeaconMonitoring(
    constraint: BeaconConstraint,
    notifyEntryStateOnDisplay: boolean
  ): Promise<void>
  stopBeaconMonitoring(identifier: string): void

  // ---------- Heading and altitude ----------
  startHeadingUpdates(options: HeadingOptions): void
  stopHeadingUpdates(): void
  getCurrentHeading(timeoutMs: number): Promise<Heading>
  dismissHeadingCalibrationDisplay(): void
  startAltitudeUpdates(absolute: boolean): void
  stopAltitudeUpdates(): void

  /**
   * Android 14+ AltitudeConverter: WGS84 ellipsoidal altitude to mean sea
   * level. `verticalAccuracy` is -1 when unknown. iOS rejects with
   * E_UNSUPPORTED (Core Location reports both altitudes itself).
   */
  getMslAltitude(
    latitude: number,
    longitude: number,
    ellipsoidalAltitude: number,
    verticalAccuracy: number
  ): Promise<MslAltitude>

  // ---------- Motion activity ----------
  getMotionPermission(): Promise<MotionPermission>
  /** iOS: shows the Motion & Fitness prompt; Android 10+: ACTIVITY_RECOGNITION. */
  requestMotionPermission(): Promise<MotionPermission>
  /** `motionActivity` events. Rejects with E_MOTION_PERMISSION_DENIED / E_UNSUPPORTED. */
  startMotionActivityUpdates(): Promise<void>
  stopMotionActivityUpdates(): void
  getLastMotionActivity(): Promise<MotionActivity | undefined>
  /** One activity reading now (iOS Core Motion, Android activity sampling). */
  getCurrentMotionActivity(timeoutMs: number): Promise<MotionActivity>
  /** iOS: activities recorded between two epoch-ms times (kept for 7 days). */
  getMotionActivityHistory(
    fromMs: number,
    toMs: number
  ): Promise<MotionActivity[]>

  // ---------- GNSS (Android) ----------
  getGnssInfo(): Promise<GnssInfo>
  startGnssUpdates(options: GnssOptions): Promise<void>
  stopGnssUpdates(): void

  // ---------- Geocoding ----------
  isGeocoderAvailable(): boolean
  geocode(address: string, options: GeocodeOptions): Promise<Address[]>
  reverseGeocode(
    latitude: number,
    longitude: number,
    options: GeocodeOptions
  ): Promise<Address[]>

  // ---------- Mock locations (Android) ----------
  setMockLocationEnabled(enabled: boolean): Promise<boolean>
  setMockLocation(location: MockLocation): Promise<void>

  // ---------- Location push (iOS 15+) ----------
  /**
   * iOS 15+: starts monitoring APNs `location` pushes and resolves with the
   * hex APNs token. Rejects with E_UNSUPPORTED on Android and older iOS.
   */
  startMonitoringLocationPushes(): Promise<string>
  stopMonitoringLocationPushes(): void

  // ---------- Utilities ----------
  isLocationAvailable(): Promise<boolean>
  getCapabilities(): Promise<LocationCapabilities>
}
