import { NitroModules } from 'react-native-nitro-modules'
import { AppRegistry, Platform } from 'react-native'
import { LocationError, toLocationError, type LocationErrorCode } from './errors'
import { createGeolocation, type Geolocation } from './geolocation'
import { createPermissionHook } from './hooks'
import type {
  MunimLocation as MunimLocationSpec,
  AccuracyAuthorization,
  ActivityType,
  Address,
  AndroidBackgroundMode,
  AndroidBackgroundOptions,
  AndroidLocationPermission,
  AuthorizationStatus,
  BackgroundStatus,
  BeaconConstraint,
  CurrentPositionOptions,
  GeocodeOptions,
  GeocodingProvider,
  GeofenceRegion,
  GeofenceState,
  GnssCapability,
  GnssInfo,
  GnssOptions,
  GnssSignalType,
  Heading,
  HeadingOptions,
  HeadingOrientation,
  LastKnownPositionOptions,
  Location,
  LocationAccuracy,
  LocationBatchSource,
  LocationCapabilities,
  LocationGranularity,
  LocationPriority,
  LocationProviderChoice,
  LocationSettingsResult,
  MockLocation,
  MotionActivity,
  MotionActivityType,
  MotionConfidence,
  MotionPermission,
  MslAltitude,
  PermissionStatus,
  ProviderAccuracy,
  ProviderDetails,
  ProviderPowerUsage,
  ProviderStatus,
  ServiceSessionAuthorization,
  WatchOptions,
} from './specs/munim-location.nitro'

export type {
  AccuracyAuthorization,
  ActivityType,
  Address,
  AndroidBackgroundMode,
  AndroidBackgroundOptions,
  AndroidLocationPermission,
  AuthorizationStatus,
  BackgroundStatus,
  BeaconConstraint,
  CurrentPositionOptions,
  GeocodeOptions,
  GeocodingProvider,
  GeofenceRegion,
  GeofenceState,
  GnssCapability,
  GnssInfo,
  GnssOptions,
  GnssSignalType,
  Heading,
  HeadingOptions,
  HeadingOrientation,
  LastKnownPositionOptions,
  Location,
  LocationAccuracy,
  LocationBatchSource,
  LocationCapabilities,
  LocationGranularity,
  LocationPriority,
  LocationProviderChoice,
  LocationSettingsResult,
  MockLocation,
  MotionActivity,
  MotionActivityType,
  MotionConfidence,
  MotionPermission,
  MslAltitude,
  PermissionStatus,
  ProviderAccuracy,
  ProviderDetails,
  ProviderPowerUsage,
  ProviderStatus,
  ServiceSessionAuthorization,
  WatchOptions,
}

export {
  LocationButton,
  type LocationButtonIcon,
  type LocationButtonLabel,
  type LocationButtonProps,
} from './LocationButton'
export type { PermissionHookOptions, PermissionHookResult } from './hooks'
export type {
  Geolocation,
  GeolocationConfiguration,
  GeolocationOptions,
  GeolocationPosition,
  GeolocationPositionError,
} from './geolocation'

const MunimLocation =
  NitroModules.createHybridObject<MunimLocationSpec>('MunimLocation')

/** Name of the Android Headless JS task that delivers background events. */
export const HEADLESS_TASK_NAME = 'MunimLocationHeadlessTask'

// ========== Errors ==========

export { LocationError, toLocationError, type LocationErrorCode }

async function call<T>(promise: () => Promise<T>): Promise<T> {
  try {
    return await promise()
  } catch (error) {
    throw toLocationError(error)
  }
}

// ========== Events ==========

/** A geofence or beacon-region transition. */
export interface GeofenceTransitionEvent {
  identifier: string
  transition: 'enter' | 'exit' | 'dwell'
  kind: 'circle' | 'beacon'
  timestamp: number
  location?: Location
  /**
   * iOS 17+, `kind: 'beacon'`: the beacon that was seen, also when the region
   * was added with any `major` / `minor`.
   */
  beacon?: { uuid: string; major?: number; minor?: number }
}

export interface BeaconReading {
  uuid: string
  major: number
  minor: number
  proximity: 'immediate' | 'near' | 'far' | 'unknown'
  /** Estimated distance in metres (-1 when unknown). */
  accuracy: number
  rssi: number
  timestamp: number
}

export interface VisitEvent {
  latitude: number
  longitude: number
  horizontalAccuracy: number
  arrivalTimestamp?: number
  departureTimestamp?: number
}

export interface GnssSatellite {
  svid: number
  constellation:
    | 'gps'
    | 'sbas'
    | 'glonass'
    | 'qzss'
    | 'beidou'
    | 'galileo'
    | 'irnss'
    | 'unknown'
  cn0DbHz: number
  elevationDegrees: number
  azimuthDegrees: number
  usedInFix: boolean
  hasAlmanac: boolean
  hasEphemeris: boolean
  carrierFrequencyHz?: number
  basebandCn0DbHz?: number
  /** Android 17: RINEX tracking code of the signal. */
  codeType?: string
  /** Android 17: SystemClock.elapsedRealtimeNanos of this satellite's status. */
  elapsedRealtimeNanos?: number
  elapsedRealtimeUncertaintyNanos?: number
}

/** Android GnssClock. Fields the chipset does not report are left out. */
export interface GnssClock {
  timeNanos: number
  /** `timeNanos` as text: a JavaScript number cannot hold every nanosecond. */
  timeNanosExact: string
  timeUncertaintyNanos?: number
  fullBiasNanos?: number
  /** `fullBiasNanos` as text (`BigInt()` it for pseudoranges). */
  fullBiasNanosExact?: string
  biasNanos?: number
  biasUncertaintyNanos?: number
  driftNanosPerSecond?: number
  driftUncertaintyNanosPerSecond?: number
  hardwareClockDiscontinuityCount: number
  leapSecond?: number
  /** Android 10+. */
  elapsedRealtimeNanos?: number
  elapsedRealtimeUncertaintyNanos?: number
  /** Android 11+: reference signal of the inter-signal biases. */
  referenceConstellationForIsb?: string
  referenceCarrierFrequencyHzForIsb?: number
  referenceCodeTypeForIsb?: string
  [key: string]: number | string | boolean | undefined
}

/** Android GnssMeasurement. Fields the chipset does not report are left out. */
export interface GnssMeasurement {
  svid: number
  constellation: GnssSatellite['constellation']
  cn0DbHz: number
  timeOffsetNanos: number
  /** GnssMeasurement.STATE_* bits. */
  state: number
  receivedSvTimeNanos: number
  receivedSvTimeUncertaintyNanos: number
  pseudorangeRateMetersPerSecond: number
  pseudorangeRateUncertaintyMetersPerSecond: number
  /** GnssMeasurement.ADR_STATE_* bits. */
  accumulatedDeltaRangeState: number
  accumulatedDeltaRangeMeters: number
  accumulatedDeltaRangeUncertaintyMeters: number
  multipathIndicator: number
  carrierFrequencyHz?: number
  basebandCn0DbHz?: number
  snrInDb?: number
  /** Android 8 to 12; later in `automaticGainControls`. */
  automaticGainControlLevelDb?: number
  /** Android 10+: RINEX tracking code. */
  codeType?: string
  /** Android 11+. */
  fullInterSignalBiasNanos?: number
  fullInterSignalBiasUncertaintyNanos?: number
  satelliteInterSignalBiasNanos?: number
  satelliteInterSignalBiasUncertaintyNanos?: number
  [key: string]: number | string | boolean | undefined
}

/** Antenna corrections on a grid over the sky (rows: theta, columns: phi). */
export interface GnssSphericalCorrections {
  /** Degrees between rows / columns. */
  deltaTheta: number
  deltaPhi: number
  /** Millimetres (phase centre variation) or dBi (signal gain). */
  corrections: number[][]
  uncertainties: number[][]
}

export interface LocationErrorEvent {
  code: LocationErrorCode | string
  message: string
  watchId?: number
  source?: string
  identifier?: string
}

export type LocationEventMap = {
  /** Locations for a `watchPosition()` subscription. */
  location: { watchId: number; locations: Location[] }
  locationError: LocationErrorEvent
  /** Android LocationCallback.onLocationAvailability. */
  locationAvailability: { watchId?: number; available: boolean }
  /** iOS pausesLocationUpdatesAutomatically. */
  locationUpdatesPaused: { watchId?: number; source?: string }
  locationUpdatesResumed: { watchId?: number; source?: string }
  /** iOS 17+ CLLocationUpdate diagnostics (iOS 18 adds most flags). */
  liveUpdateDiagnostic: {
    watchId: number
    stationary?: boolean
    insufficientlyInUse?: boolean
    locationUnavailable?: boolean
    accuracyLimited?: boolean
    authorizationDenied?: boolean
    authorizationDeniedGlobally?: boolean
    authorizationRestricted?: boolean
    authorizationRequestInProgress?: boolean
    serviceSessionRequired?: boolean
  }
  authorizationChanged: PermissionStatus
  providerChanged: {
    locationServicesEnabled: boolean
    gpsEnabled?: boolean
    networkEnabled?: boolean
  }
  airplaneModeChanged: { airplaneModeOn: boolean }
  /** Locations from startBackgroundUpdates(). */
  backgroundLocation: { locations: Location[] }
  significantLocationChange: { locations: Location[] }
  visit: VisitEvent
  /** iOS relaunched the app for a location event. */
  backgroundLaunch: { reason: string; timestamp: number }
  geofenceTransition: GeofenceTransitionEvent
  geofenceState: {
    identifier: string
    state: GeofenceState
    kind: 'circle' | 'beacon'
    /** iOS 17+: when Core Location determined it (epoch ms). */
    timestamp?: number
    /** iOS 17+, `kind: 'beacon'`: the beacon that was seen. */
    beacon?: { uuid: string; major?: number; minor?: number }
    // iOS 18 CLMonitor diagnostics: why a region is not (fully) monitored.
    authorizationDenied?: boolean
    authorizationDeniedGlobally?: boolean
    authorizationRestricted?: boolean
    authorizationRequestInProgress?: boolean
    insufficientlyInUse?: boolean
    accuracyLimited?: boolean
    conditionLimitExceeded?: boolean
    conditionUnsupported?: boolean
    persistenceUnavailable?: boolean
    serviceSessionRequired?: boolean
  }
  geofenceError: LocationErrorEvent
  geofenceExpired: { identifier: string }
  beaconsRanged: { identifier: string; beacons: BeaconReading[] }
  beaconRangingError: LocationErrorEvent
  heading: Heading
  headingCalibrationNeeded: { timestamp: number }
  altitude: {
    kind: 'relative' | 'absolute' | 'pressure'
    /** Metres relative to the first sample (relative / pressure). */
    relativeAltitude?: number
    /** Kilopascals. */
    pressure?: number
    /** Metres above sea level (iOS 15 absolute altitude, Android pressure estimate). */
    altitude?: number
    accuracy?: number
    precision?: number
    timestamp: number
  }
  altitudeError: LocationErrorEvent
  gnssStatus: {
    satellites: GnssSatellite[]
    satelliteCount: number
    usedInFixCount: number
    timestamp: number
  }
  gnssStarted: Record<string, never>
  gnssStopped: Record<string, never>
  gnssFirstFix: { ttffMs: number }
  nmea: { message: string; timestamp: number }
  gnssMeasurements: {
    clock: GnssClock
    measurements: GnssMeasurement[]
    /** Android 13+: receiver gain per band. */
    automaticGainControls?: Array<{
      levelDb: number
      constellation: GnssSatellite['constellation']
      carrierFrequencyHz: number
    }>
    /** Android 14+: the chipset ran without duty cycling. */
    isFullTracking?: boolean
  }
  gnssNavigationMessage: {
    svid: number
    type: number
    status: number
    messageId: number
    submessageId: number
    data: string
  }
  /** Android 11+ GNSS antenna phase-centre info (`startGnssUpdates({ antennaInfo: true })`). */
  gnssAntennaInfo: { antennas: GnssAntennaInfo[]; timestamp: number }
  serviceSessionDiagnostic: Record<string, boolean | string>
  backgroundActivitySessionDiagnostic: Record<string, boolean | string>
  locationSettingsResolved: { satisfied: boolean }
  /** Motion activity changes (`startMotionActivityUpdates()` / `subscribeToMotionActivity()`). */
  motionActivity: MotionActivity
  motionActivityError: LocationErrorEvent
}

export interface GnssAntennaInfo {
  carrierFrequencyMHz: number
  /** Phase-centre offset from the antenna reference point, millimetres. */
  phaseCenterOffset: {
    x: number
    xUncertainty: number
    y: number
    yUncertainty: number
    z: number
    zUncertainty: number
  }
  hasPhaseCenterVariationCorrections: boolean
  hasSignalGainCorrections: boolean
  phaseCenterVariationCorrections?: GnssSphericalCorrections
  signalGainCorrections?: GnssSphericalCorrections
}

export type LocationEventName = keyof LocationEventMap

type AnyListener = (payload: unknown) => void

const listeners = new Map<string, Set<AnyListener>>()

interface WatchHandler {
  onLocation?: (location: Location) => void
  onLocations?: (locations: Location[]) => void
  onError?: (error: LocationError) => void
}

const watchHandlers = new Map<number, WatchHandler>()

function notify(name: string, payload: unknown) {
  const set = listeners.get(name)
  if (!set) return
  set.forEach((listener) => {
    try {
      listener(payload)
    } catch (error) {
      console.error(`[munim-location] ${name} listener threw:`, error)
    }
  })
}

function deliverToWatch(watchId: number, locations: Location[]) {
  const handler = watchHandlers.get(watchId)
  if (!handler) return
  try {
    handler.onLocations?.(locations)
    if (handler.onLocation) {
      for (const location of locations) handler.onLocation(location)
    }
  } catch (error) {
    console.error('[munim-location] location callback threw:', error)
  }
}

const BATCH_EVENT_NAMES: Record<LocationBatchSource, LocationEventName> = {
  watch: 'location',
  background: 'backgroundLocation',
  significantChange: 'significantLocationChange',
}

/**
 * Typed location channel: Nitro hands the fixes over as structs, one call
 * per native delivery (a batch when `batchSize` / `batchIntervalMs` or
 * Android's `maxUpdateDelayMs` group them), so no JSON is built or parsed.
 */
function dispatchLocations(
  source: LocationBatchSource,
  watchId: number,
  locations: Location[]
) {
  if (source === 'watch') {
    deliverToWatch(watchId, locations)
    if (listeners.has('location')) notify('location', { watchId, locations })
    return
  }
  notify(BATCH_EVENT_NAMES[source], { locations })
}

/** Parses a JSON event payload; empty or malformed text becomes `{}`. */
function parsePayload(text: string | undefined): unknown {
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    return {}
  }
}

function dispatch(name: string, payloadText: string) {
  const payload = parsePayload(payloadText)
  if (name === 'location') {
    const event = payload as LocationEventMap['location']
    deliverToWatch(event.watchId, event.locations)
  } else if (name === 'locationError') {
    const event = payload as LocationErrorEvent
    if (event.watchId !== undefined) {
      watchHandlers
        .get(event.watchId)
        ?.onError?.(
          new LocationError(event.code as LocationErrorCode, event.message)
        )
    }
  }
  notify(name, payload)
}

let nativeListenerAttached = false
function ensureNativeListener() {
  if (nativeListenerAttached) return
  nativeListenerAttached = true
  MunimLocation.setLocationListener(dispatchLocations)
  MunimLocation.setEventListener(dispatch)
}
ensureNativeListener()

/**
 * Subscribes to a location event. Returns an unsubscribe function.
 */
export function addEventListener<EventName extends LocationEventName>(
  eventName: EventName,
  callback: (payload: LocationEventMap[EventName]) => void
): () => void {
  ensureNativeListener()
  let set = listeners.get(eventName)
  if (!set) {
    set = new Set()
    listeners.set(eventName, set)
  }
  const listener = callback as AnyListener
  set.add(listener)
  return () => {
    listeners.get(eventName)?.delete(listener)
  }
}

// ========== Background handler ==========

/** Events persisted while no JavaScript was running. */
export const BACKGROUND_EVENT_NAMES = [
  'backgroundLocation',
  'significantLocationChange',
  'visit',
  'geofenceTransition',
  'geofenceExpired',
  'geofenceError',
  'backgroundLaunch',
  'locationUpdatesPaused',
  'locationUpdatesResumed',
] as const

export type BackgroundEventName = (typeof BACKGROUND_EVENT_NAMES)[number]

export type BackgroundEvent = {
  [K in BackgroundEventName]: {
    name: K
    payload: LocationEventMap[K]
    timestamp: number
    /** True when the event was replayed from the persisted queue. */
    replayed: boolean
    /** True when Android delivered it through the Headless JS task. */
    headless: boolean
  }
}[BackgroundEventName]

export type BackgroundHandler = (event: BackgroundEvent) => void | Promise<void>

let backgroundHandler: BackgroundHandler | null = null
let backgroundUnsubscribers: Array<() => void> = []
let headlessRegistered = false

async function runBackgroundHandler(event: BackgroundEvent) {
  const handler = backgroundHandler
  if (!handler) return
  try {
    await handler(event)
  } catch (error) {
    console.error('[munim-location] background handler threw:', error)
  }
}

/**
 * Registers the handler for background-origin events (background updates,
 * significant changes, visits, geofence transitions).
 *
 * Call it at the top level of your entry file (`index.js`), not inside a
 * component: on Android it also registers the Headless JS task that runs
 * when the app process was started only to deliver an event, and on iOS it
 * replays events persisted while the app was relaunched in the background.
 */
export function registerBackgroundHandler(handler: BackgroundHandler): () => void {
  backgroundHandler = handler
  backgroundUnsubscribers.forEach((unsubscribe) => unsubscribe())
  backgroundUnsubscribers = BACKGROUND_EVENT_NAMES.map((name) =>
    addEventListener(name, (payload) => {
      runBackgroundHandler({
        name,
        payload,
        timestamp: Date.now(),
        replayed: false,
        headless: false,
      } as BackgroundEvent)
    })
  )

  if (Platform.OS === 'android' && !headlessRegistered) {
    headlessRegistered = true
    AppRegistry.registerHeadlessTask(
      HEADLESS_TASK_NAME,
      () => async (data: { name?: string; payload?: string; timestamp?: number }) => {
        if (!data?.name) return
        await runBackgroundHandler({
          name: data.name,
          payload: parsePayload(data.payload),
          timestamp: data.timestamp ?? Date.now(),
          replayed: false,
          headless: true,
        } as BackgroundEvent)
      }
    )
  }

  replayPendingBackgroundEvents().catch(() => {})

  return () => {
    if (backgroundHandler === handler) backgroundHandler = null
    backgroundUnsubscribers.forEach((unsubscribe) => unsubscribe())
    backgroundUnsubscribers = []
  }
}

async function replayPendingBackgroundEvents() {
  const pending = getPendingBackgroundEvents()
  if (pending.length === 0) return
  MunimLocation.clearPendingBackgroundEvents()
  for (const event of pending) {
    await runBackgroundHandler({ ...event, replayed: true, headless: false } as BackgroundEvent)
  }
}

/** Events persisted while no JavaScript listener was attached. */
export function getPendingBackgroundEvents(): Array<{
  name: BackgroundEventName
  payload: unknown
  timestamp: number
}> {
  try {
    const raw = JSON.parse(MunimLocation.getPendingBackgroundEvents()) as Array<{
      name: BackgroundEventName
      payload: string
      timestamp: number
    }>
    return raw.map((event) => ({
      name: event.name,
      payload: parsePayload(event.payload),
      timestamp: event.timestamp,
    }))
  } catch {
    return []
  }
}

export function clearPendingBackgroundEvents(): void {
  MunimLocation.clearPendingBackgroundEvents()
}

// ========== Permissions ==========

export function getPermissionStatus(): Promise<PermissionStatus> {
  return call(() => MunimLocation.getPermissionStatus())
}

/**
 * Requests foreground ("when in use") location access. On Android
 * `precise: false` asks for ACCESS_COARSE_LOCATION only.
 */
export function requestForegroundPermission(
  options: { precise?: boolean } = {}
): Promise<PermissionStatus> {
  return call(() =>
    MunimLocation.requestForegroundPermission(options.precise ?? true)
  )
}

/**
 * Requests background ("always") access. iOS: the provisional-always flow
 * when nothing was granted yet, otherwise the one-time upgrade prompt.
 * Android 10: the system dialog; Android 11+: the app's location settings
 * page (the system shows it for this request). Grant foreground access first.
 * Resolves right away with the current status when `canAskAgainBackground`
 * is false (only Settings can grant background access then).
 */
export function requestBackgroundPermission(): Promise<PermissionStatus> {
  return call(() => MunimLocation.requestBackgroundPermission())
}

/** Requests foreground access and then, if asked for, background access. */
export async function requestPermission(
  options: { background?: boolean; precise?: boolean } = {}
): Promise<PermissionStatus> {
  const foreground = await requestForegroundPermission(options)
  if (!options.background || !foreground.foreground || foreground.background) {
    return foreground
  }
  return requestBackgroundPermission()
}

/**
 * iOS 14+: temporarily upgrade reduced accuracy to full accuracy for this
 * session. `purposeKey` is a key of `NSLocationTemporaryUsageDescriptionDictionary`.
 * Android resolves with the current accuracy.
 */
export function requestTemporaryFullAccuracy(
  purposeKey: string
): Promise<AccuracyAuthorization> {
  return call(() => MunimLocation.requestTemporaryFullAccuracy(purposeKey))
}

/** Android shouldShowRequestPermissionRationale; always false on iOS. */
export function shouldShowRationale(
  permission: AndroidLocationPermission = 'fine'
): boolean {
  return MunimLocation.shouldShowRationale(permission)
}

export function openAppSettings(): Promise<boolean> {
  return call(() => MunimLocation.openAppSettings())
}

/** Android: system Location settings. iOS: the app's Settings page. */
export function openLocationSettings(): Promise<boolean> {
  return call(() => MunimLocation.openLocationSettings())
}

// ========== Services ==========

export function isLocationServicesEnabled(): Promise<boolean> {
  return call(() => MunimLocation.isLocationServicesEnabled())
}

export function getProviderStatus(): Promise<ProviderStatus> {
  return call(() => MunimLocation.getProviderStatus())
}

/**
 * Android: every LocationManager provider with its accuracy, power use, and
 * what it can report. An empty array on iOS.
 */
export function getProviderDetails(): Promise<ProviderDetails[]> {
  return call(() => MunimLocation.getProviderDetails())
}

export interface LocationSettingsOptions {
  priority?: LocationPriority
  needBle?: boolean
}

/** Android SettingsClient.checkLocationSettings; iOS reports services + permission. */
export function checkLocationSettings(
  options: LocationSettingsOptions = {}
): Promise<LocationSettingsResult> {
  return call(() =>
    MunimLocation.checkLocationSettings(
      options.priority ?? 'highAccuracy',
      options.needBle ?? false
    )
  )
}

/**
 * Android: shows the Google Play services "turn on location / improve
 * accuracy" dialog and resolves whether the settings are now satisfied.
 * iOS: resolves whether location is usable (iOS has no resolution dialog).
 */
export function requestLocationSettingsResolution(
  options: LocationSettingsOptions = {}
): Promise<boolean> {
  return call(() =>
    MunimLocation.requestLocationSettingsResolution(
      options.priority ?? 'highAccuracy',
      options.needBle ?? false
    )
  )
}

export interface ServiceSession {
  /** Empty when the platform does not support the session type. */
  id: string
  supported: boolean
  stop(): void
}

/**
 * iOS 18+ CLServiceSession: declares that the app needs location now
 * (`whenInUse`/`always`), optionally with full accuracy. Android returns an
 * unsupported session.
 */
export function startServiceSession(
  options: {
    authorization?: ServiceSessionAuthorization
    fullAccuracyPurposeKey?: string
  } = {}
): ServiceSession {
  const id = MunimLocation.startServiceSession(
    options.authorization ?? 'whenInUse',
    options.fullAccuracyPurposeKey ?? ''
  )
  return {
    id,
    supported: id !== '',
    stop: () => {
      if (id) MunimLocation.stopServiceSession(id)
    },
  }
}

/**
 * iOS 17+ CLBackgroundActivitySession: keeps location sessions alive in the
 * background with the blue indicator. Start it while the app is in the
 * foreground. Android returns an unsupported session (use background updates).
 */
export function startBackgroundActivitySession(): ServiceSession {
  const id = MunimLocation.startBackgroundActivitySession()
  return {
    id,
    supported: id !== '',
    stop: () => {
      if (id) MunimLocation.stopBackgroundActivitySession(id)
    },
  }
}

// ========== Positions ==========

/**
 * Accuracy presets with the same meaning as expo-location's `Accuracy`
 * enum. Each is a `LocationAccuracy` value, so it works anywhere an
 * `accuracy` option does. On Android `priority: 'auto'` (the default) maps
 * them to the same Fused Location Provider priorities Expo uses.
 */
export const Accuracy = {
  /** ~3 km (Android low power). */
  Lowest: 'threeKilometers',
  /** ~1 km (Android low power). */
  Low: 'kilometer',
  /** ~100 m (Android balanced power). */
  Balanced: 'hundredMeters',
  /** ~10 m (Android high accuracy). */
  High: 'nearestTenMeters',
  /** Best the device can do (Android high accuracy). */
  Highest: 'best',
  /** Best plus sensor fusion, for navigation (Android high accuracy). */
  BestForNavigation: 'bestForNavigation',
} as const satisfies Record<string, LocationAccuracy>

export type AccuracyPreset = keyof typeof Accuracy

/** A running subscription. `remove()` stops it; calling it twice is safe. */
export interface LocationSubscription {
  remove(): void
}

const DEFAULT_CURRENT: CurrentPositionOptions = {
  accuracy: 'best',
  priority: 'auto',
  timeoutMs: 30000,
  maximumAgeMs: 0,
  granularity: 'permissionLevel',
  durationMs: 0,
  provider: 'auto',
}

/** One-shot position. Rejects with `E_LOCATION_TIMEOUT` when nothing arrives. */
export function getCurrentPosition(
  options: Partial<CurrentPositionOptions> = {}
): Promise<Location> {
  const merged = { ...DEFAULT_CURRENT, ...options }
  if (!merged.durationMs) merged.durationMs = merged.timeoutMs
  return call(() => MunimLocation.getCurrentPosition(merged))
}

/** The most recent cached fix, or `undefined`. Never turns on GPS. */
export function getLastKnownPosition(
  options: Partial<LastKnownPositionOptions> = {}
): Promise<Location | undefined> {
  return call(() =>
    MunimLocation.getLastKnownPosition({
      maximumAgeMs: options.maximumAgeMs ?? 0,
      requiredAccuracy: options.requiredAccuracy ?? 0,
    })
  )
}

const DEFAULT_WATCH: WatchOptions = {
  accuracy: 'best',
  priority: 'auto',
  distanceFilter: 0,
  intervalMs: 5000,
  fastestIntervalMs: 0,
  maxUpdateDelayMs: 0,
  minUpdateAgeMs: 0,
  maxUpdates: 0,
  waitForAccurateLocation: false,
  granularity: 'permissionLevel',
  activityType: 'other',
  pausesLocationUpdatesAutomatically: false,
  useLiveUpdates: false,
  allowsBackgroundLocationUpdates: false,
  showsBackgroundLocationIndicator: true,
  batchSize: 0,
  batchIntervalMs: 0,
  batchDistance: 0,
  provider: 'auto',
  pauseWhenStationary: false,
}

function startWatch(handler: WatchHandler, options: Partial<WatchOptions>): number {
  ensureNativeListener()
  const id = MunimLocation.watchPosition({ ...DEFAULT_WATCH, ...options })
  watchHandlers.set(id, handler)
  return id
}

/**
 * Continuous updates. Returns a watch id for `clearWatch()`.
 * `onLocation` runs once per fix, also when the fixes arrived as a batch.
 */
export function watchPosition(
  onLocation: (location: Location) => void,
  onError?: (error: LocationError) => void,
  options: Partial<WatchOptions> = {}
): number {
  return startWatch({ onLocation, onError }, options)
}

export function clearWatch(watchId: number): void {
  watchHandlers.delete(watchId)
  MunimLocation.clearWatch(watchId)
}

/**
 * `watchPosition()` with a subscription handle instead of a watch id, like
 * expo-location's `watchPositionAsync`: call `remove()` to stop.
 */
export function subscribeToPosition(
  onLocation: (location: Location) => void,
  options: Partial<WatchOptions> = {},
  onError?: (error: LocationError) => void
): LocationSubscription & { watchId: number } {
  const watchId = watchPosition(onLocation, onError, options)
  let removed = false
  return {
    watchId,
    remove: () => {
      if (removed) return
      removed = true
      clearWatch(watchId)
    },
  }
}

/**
 * Battery-friendly continuous updates: the native side buffers fixes and
 * wakes JavaScript once per batch, when `batchSize` fixes are buffered or
 * `batchIntervalMs` passed since the first one (defaults: 10 fixes / 30 s),
 * or once they cover `batchDistance` metres of travel.
 * `onLocations` gets every fix of the batch, oldest first. On Android, set
 * `maxUpdateDelayMs` as well to let the GNSS chip batch while the CPU sleeps.
 */
export function subscribeToPositionBatches(
  onLocations: (locations: Location[]) => void,
  options: Partial<WatchOptions> = {},
  onError?: (error: LocationError) => void
): LocationSubscription & { watchId: number } {
  const watchId = startWatch(
    { onLocations, onError },
    { batchSize: 10, batchIntervalMs: 30000, ...options }
  )
  let removed = false
  return {
    watchId,
    remove: () => {
      if (removed) return
      removed = true
      clearWatch(watchId)
    },
  }
}

export function clearAllWatches(): void {
  watchHandlers.clear()
  MunimLocation.clearAllWatches()
}

/**
 * Delivers fixes buffered by `batchSize` / `batchIntervalMs` right away (for
 * example before the app goes to the background). Android also flushes
 * Fused Location Provider batches (`maxUpdateDelayMs`).
 */
export function flushLocations(): Promise<void> {
  return call(() => MunimLocation.flushLocations())
}

// ========== Background ==========

export interface BackgroundUpdateOptions extends Partial<WatchOptions> {
  android?: Partial<AndroidBackgroundOptions>
}

// Empty notification fields fall back to the manifest meta-data written by
// the Expo config plugin, then to built-in defaults ("Location tracking").
const DEFAULT_ANDROID_BACKGROUND: AndroidBackgroundOptions = {
  mode: 'foregroundService',
  notificationTitle: '',
  notificationText: '',
  notificationChannelId: '',
  notificationChannelName: '',
  notificationIconResourceName: '',
  notificationColor: '',
  restartOnBoot: false,
  stopOnTaskRemoved: false,
}

/**
 * Starts location updates that continue while the app is backgrounded and
 * deliver `backgroundLocation` events (and the background handler).
 * iOS: needs the `location` UIBackgroundModes entry. Android: a `location`
 * foreground service with a notification, or PendingIntent delivery.
 */
export function startBackgroundUpdates(
  options: BackgroundUpdateOptions = {}
): Promise<boolean> {
  const { android, ...watch } = options
  return call(() =>
    MunimLocation.startBackgroundUpdates(
      {
        ...DEFAULT_WATCH,
        allowsBackgroundLocationUpdates: true,
        intervalMs: 10000,
        ...watch,
      },
      { ...DEFAULT_ANDROID_BACKGROUND, ...android }
    )
  )
}

export function stopBackgroundUpdates(): Promise<void> {
  return call(() => MunimLocation.stopBackgroundUpdates())
}

/**
 * iOS significant-change monitoring (relaunches a terminated app). Android
 * uses a low-power PendingIntent request (~500 m / 5 min) as the equivalent.
 */
export function startSignificantLocationChanges(): Promise<boolean> {
  return call(() => MunimLocation.startSignificantLocationChanges())
}

export function stopSignificantLocationChanges(): void {
  MunimLocation.stopSignificantLocationChanges()
}

/** iOS CLVisit monitoring. Android rejects with `E_UNSUPPORTED`. */
export function startVisitMonitoring(): Promise<boolean> {
  return call(() => MunimLocation.startVisitMonitoring())
}

export function stopVisitMonitoring(): void {
  MunimLocation.stopVisitMonitoring()
}

export function getBackgroundStatus(): BackgroundStatus {
  return MunimLocation.getBackgroundStatus()
}

// ========== Geofencing ==========

export interface GeofenceInput
  extends Pick<GeofenceRegion, 'identifier' | 'latitude' | 'longitude' | 'radius'>,
    Partial<Omit<GeofenceRegion, 'identifier' | 'latitude' | 'longitude' | 'radius'>> {}

/** Starts monitoring a circular region. Re-adding an identifier replaces it. */
export function addGeofence(region: GeofenceInput): Promise<void> {
  return call(() =>
    MunimLocation.addGeofence({
      notifyOnEntry: true,
      notifyOnExit: true,
      notifyOnDwell: false,
      loiteringDelayMs: 30000,
      expirationMs: 0,
      notifyOnStartIfInside: false,
      notificationResponsivenessMs: 0,
      ...region,
    })
  )
}

export async function addGeofences(regions: GeofenceInput[]): Promise<void> {
  for (const region of regions) {
    await addGeofence(region)
  }
}

export function removeGeofence(identifier: string): Promise<void> {
  return call(() => MunimLocation.removeGeofence(identifier))
}

export function removeAllGeofences(): Promise<void> {
  return call(() => MunimLocation.removeAllGeofences())
}

export function getMonitoredGeofences(): Promise<GeofenceRegion[]> {
  return call(() => MunimLocation.getMonitoredGeofences())
}

export function requestGeofenceState(identifier: string): Promise<GeofenceState> {
  return call(() => MunimLocation.requestGeofenceState(identifier))
}

/** iOS 20 (shared with beacon regions), Android 100. */
export function getMaxMonitoredGeofences(): number {
  return MunimLocation.getMaxMonitoredGeofences()
}

// ========== Beacons (iOS) ==========

export interface BeaconInput {
  identifier: string
  uuid: string
  major?: number
  minor?: number
}

function beaconConstraint(input: BeaconInput): BeaconConstraint {
  return {
    identifier: input.identifier,
    uuid: input.uuid,
    major: input.major ?? -1,
    minor: input.minor ?? -1,
  }
}

/** iOS iBeacon ranging; results arrive as `beaconsRanged` events. */
export function startBeaconRanging(beacon: BeaconInput): void {
  MunimLocation.startBeaconRanging(beaconConstraint(beacon))
}

export function stopBeaconRanging(identifier: string): void {
  MunimLocation.stopBeaconRanging(identifier)
}

/** iOS beacon-region monitoring; transitions arrive as `geofenceTransition` with `kind: 'beacon'`. */
export function startBeaconMonitoring(
  beacon: BeaconInput & { notifyEntryStateOnDisplay?: boolean }
): Promise<void> {
  return call(() =>
    MunimLocation.startBeaconMonitoring(
      beaconConstraint(beacon),
      beacon.notifyEntryStateOnDisplay ?? false
    )
  )
}

export function stopBeaconMonitoring(identifier: string): void {
  MunimLocation.stopBeaconMonitoring(identifier)
}

// ========== Heading and altitude ==========

const DEFAULT_HEADING: HeadingOptions = {
  headingFilter: 1,
  orientation: 'portrait',
  showsCalibrationDisplay: true,
  useFusedOrientation: true,
  samplingPeriodMs: 100,
}

/** Compass updates as `heading` events. */
export function startHeadingUpdates(options: Partial<HeadingOptions> = {}): void {
  MunimLocation.startHeadingUpdates({ ...DEFAULT_HEADING, ...options })
}

export function stopHeadingUpdates(): void {
  MunimLocation.stopHeadingUpdates()
}

let headingSubscribers = 0

/**
 * Compass updates with a subscription handle, like expo-location's
 * `watchHeadingAsync`. Heading updates run while at least one subscription
 * is active; the last `remove()` stops them (including updates started with
 * `startHeadingUpdates()`). `trueHeading` is -1 until a location fix is
 * known, so fall back to `magneticHeading`.
 */
export function subscribeToHeading(
  onHeading: (heading: Heading) => void,
  options: Partial<HeadingOptions> = {}
): LocationSubscription {
  const unsubscribe = addEventListener('heading', onHeading)
  headingSubscribers += 1
  startHeadingUpdates(options)
  let removed = false
  return {
    remove: () => {
      if (removed) return
      removed = true
      unsubscribe()
      headingSubscribers = Math.max(0, headingSubscribers - 1)
      if (headingSubscribers === 0) stopHeadingUpdates()
    },
  }
}

export function getCurrentHeading(timeoutMs = 5000): Promise<Heading> {
  return call(() => MunimLocation.getCurrentHeading(timeoutMs))
}

/** iOS: hide the compass-calibration overlay. */
export function dismissHeadingCalibrationDisplay(): void {
  MunimLocation.dismissHeadingCalibrationDisplay()
}

/**
 * Barometric altitude as `altitude` events. iOS CMAltimeter (relative, plus
 * absolute on iOS 15+ when `absolute` is true; needs NSMotionUsageDescription);
 * Android pressure sensor.
 */
export function startAltitudeUpdates(options: { absolute?: boolean } = {}): void {
  MunimLocation.startAltitudeUpdates(options.absolute ?? false)
}

export function stopAltitudeUpdates(): void {
  MunimLocation.stopAltitudeUpdates()
}

/**
 * Altitude above mean sea level for a location. Returns the location's own
 * `mslAltitude` when it has one (always on iOS); otherwise Android 14+
 * converts the ellipsoidal altitude with the system's geoid model. Rejects
 * with `E_UNSUPPORTED` on older Android versions and with
 * `E_LOCATION_UNAVAILABLE` when the location has no altitude.
 */
export async function getMslAltitude(
  location: Pick<Location, 'latitude' | 'longitude'> &
    Partial<
      Pick<
        Location,
        | 'altitude'
        | 'ellipsoidalAltitude'
        | 'verticalAccuracy'
        | 'mslAltitude'
        | 'mslAltitudeAccuracy'
      >
    >
): Promise<MslAltitude> {
  if (location.mslAltitude !== undefined) {
    return {
      altitude: location.mslAltitude,
      accuracy: location.mslAltitudeAccuracy,
    }
  }
  // Android's plain `altitude` is the ellipsoidal one.
  const ellipsoidal = location.ellipsoidalAltitude ?? location.altitude
  if (ellipsoidal === undefined) {
    throw new LocationError(
      'E_LOCATION_UNAVAILABLE',
      'The location has no altitude'
    )
  }
  return call(() =>
    MunimLocation.getMslAltitude(
      location.latitude,
      location.longitude,
      ellipsoidal,
      location.verticalAccuracy ?? -1
    )
  )
}

// ========== GNSS (Android) ==========

export function getGnssInfo(): Promise<GnssInfo> {
  return call(() => MunimLocation.getGnssInfo())
}

/**
 * Android GNSS status (`gnssStatus`, `gnssFirstFix`), NMEA (`nmea`), and the
 * opt-in raw measurement / navigation message streams. Needs fine location.
 */
export function startGnssUpdates(options: Partial<GnssOptions> = {}): Promise<void> {
  return call(() =>
    MunimLocation.startGnssUpdates({
      status: options.status ?? true,
      nmea: options.nmea ?? false,
      measurements: options.measurements ?? false,
      navigationMessages: options.navigationMessages ?? false,
      antennaInfo: options.antennaInfo ?? false,
      fullTracking: options.fullTracking ?? false,
      measurementIntervalMs: options.measurementIntervalMs ?? 0,
    })
  )
}

export function stopGnssUpdates(): void {
  MunimLocation.stopGnssUpdates()
}

// ========== Motion activity ==========

/** Motion & Fitness (iOS) / ACTIVITY_RECOGNITION (Android 10+) permission. */
export function getMotionPermission(): Promise<MotionPermission> {
  return call(() => MunimLocation.getMotionPermission())
}

/**
 * iOS shows the Motion & Fitness prompt (needs NSMotionUsageDescription);
 * Android 10+ asks for ACTIVITY_RECOGNITION (declare it in the manifest, or
 * set `isAndroidActivityRecognitionEnabled` in the Expo plugin).
 */
export function requestMotionPermission(): Promise<MotionPermission> {
  return call(() => MunimLocation.requestMotionPermission())
}

/**
 * `motionActivity` events: iOS CMMotionActivityManager (every change, with a
 * confidence), Android Activity Recognition transitions (on each confident
 * transition; nothing is reported until the first one). Prefer
 * `subscribeToMotionActivity()`, which also stops the updates.
 */
export function startMotionActivityUpdates(): Promise<void> {
  ensureNativeListener()
  return call(() => MunimLocation.startMotionActivityUpdates())
}

export function stopMotionActivityUpdates(): void {
  MunimLocation.stopMotionActivityUpdates()
}

/** The most recent activity seen by this process, or `undefined`. */
export function getLastMotionActivity(): Promise<MotionActivity | undefined> {
  return call(() => MunimLocation.getLastMotionActivity())
}

/**
 * What the device is doing now, like expo-location's
 * `getMotionActivityAsync()`: one reading with its confidence. Works without
 * running updates. Rejects with `E_LOCATION_TIMEOUT` when none arrives.
 */
export function getCurrentMotionActivity(
  options: { timeoutMs?: number } = {}
): Promise<MotionActivity> {
  return call(() =>
    MunimLocation.getCurrentMotionActivity(options.timeoutMs ?? 15000)
  )
}

/**
 * iOS: activities between two times, oldest first. Core Motion records them
 * for seven days, also while the app is not running. Android rejects with
 * `E_UNSUPPORTED` (it keeps no history).
 */
export function getMotionActivityHistory(range: {
  /** Epoch ms or a `Date`. */
  from: number | Date
  /** Default: now. */
  to?: number | Date
}): Promise<MotionActivity[]> {
  return call(() =>
    MunimLocation.getMotionActivityHistory(
      Number(range.from),
      Number(range.to ?? Date.now())
    )
  )
}

let motionSubscribers = 0

/**
 * Motion activity changes with a subscription handle. Updates run while at
 * least one subscription is active. Failures (no permission, no hardware)
 * reach `onError`.
 */
export function subscribeToMotionActivity(
  onActivity: (activity: MotionActivity) => void,
  onError?: (error: LocationError) => void
): LocationSubscription {
  const unsubscribe = addEventListener('motionActivity', onActivity)
  const unsubscribeError = addEventListener('motionActivityError', (event) =>
    onError?.(new LocationError(event.code as LocationErrorCode, event.message))
  )
  motionSubscribers += 1
  startMotionActivityUpdates().catch((error: LocationError) => onError?.(error))
  let removed = false
  return {
    remove: () => {
      if (removed) return
      removed = true
      unsubscribe()
      unsubscribeError()
      motionSubscribers = Math.max(0, motionSubscribers - 1)
      if (motionSubscribers === 0) stopMotionActivityUpdates()
    },
  }
}

// ========== Geocoding ==========

/** Options of `geocode()` and `reverseGeocode()`. */
export interface GeocodeRequestOptions
  extends Partial<Pick<GeocodeOptions, 'locale' | 'maxResults' | 'provider'>> {
  /**
   * `geocode()` only: the area to search in, centre and radius in metres.
   * iOS prefers results there; Android returns only those.
   */
  region?: { latitude: number; longitude: number; radius: number }
}

function geocodeOptions(options: GeocodeRequestOptions): GeocodeOptions {
  return {
    locale: options.locale ?? '',
    maxResults: options.maxResults ?? 5,
    provider: options.provider ?? 'auto',
    regionLatitude: options.region?.latitude ?? 0,
    regionLongitude: options.region?.longitude ?? 0,
    regionRadius: options.region?.radius ?? 0,
  }
}

export function isGeocoderAvailable(): boolean {
  return MunimLocation.isGeocoderAvailable()
}

/** Forward geocoding: address text to structured results with coordinates. */
export function geocode(
  address: string,
  options: GeocodeRequestOptions = {}
): Promise<Address[]> {
  return call(() => MunimLocation.geocode(address, geocodeOptions(options)))
}

export function reverseGeocode(
  coordinate: { latitude: number; longitude: number },
  options: GeocodeRequestOptions = {}
): Promise<Address[]> {
  return call(() =>
    MunimLocation.reverseGeocode(
      coordinate.latitude,
      coordinate.longitude,
      geocodeOptions(options)
    )
  )
}

// ========== Mock locations (Android) ==========

/**
 * Android development builds: turn the app's test provider on or off.
 * Needs the app selected as the mock location app in Developer options
 * (or `adb shell appops set <package> android:mock_location allow`).
 */
export function setMockLocationEnabled(enabled: boolean): Promise<boolean> {
  return call(() => MunimLocation.setMockLocationEnabled(enabled))
}

export function setMockLocation(
  location: Pick<MockLocation, 'latitude' | 'longitude'> & Partial<MockLocation>
): Promise<void> {
  return call(() =>
    MunimLocation.setMockLocation({
      altitude: 0,
      accuracy: 5,
      speed: 0,
      bearing: 0,
      ...location,
    })
  )
}

// ========== Location push (iOS) ==========

/**
 * iOS 15+: starts monitoring APNs `location` pushes and resolves with the
 * hex APNs token your server sends them to (`apns-push-type: location`,
 * topic `<bundle id>.location-query`). A push wakes the app's Location Push
 * Service Extension, which takes a fix and reports it (see
 * docs/location-push.md). Pushes are delivered only once the person has
 * granted Always access. Needs the `com.apple.developer.location.push`
 * entitlement (Expo plugin option `iosLocationPushEntitlement`).
 *
 * Rejects with `E_UNSUPPORTED` on Android and before iOS 15, and with
 * `E_LOCATION_PUSH` when iOS refuses (for example a missing entitlement).
 */
export function startMonitoringLocationPushes(): Promise<string> {
  return call(() => MunimLocation.startMonitoringLocationPushes())
}

/** Stops location push monitoring. A no-op on Android. */
export function stopMonitoringLocationPushes(): void {
  MunimLocation.stopMonitoringLocationPushes()
}

// ========== Utilities ==========

/** Services on, permission granted, and (Android) a provider able to report. */
export function isLocationAvailable(): Promise<boolean> {
  return call(() => MunimLocation.isLocationAvailable())
}

export function getCapabilities(): Promise<LocationCapabilities> {
  return call(() => MunimLocation.getCapabilities())
}

export interface Coordinate {
  latitude: number
  longitude: number
}

const EARTH_RADIUS = 6371008.8
const WGS84_A = 6378137
const WGS84_F = 1 / 298.257223563
const WGS84_B = WGS84_A * (1 - WGS84_F)
const toRadians = (degrees: number) => (degrees * Math.PI) / 180
const toDegrees = (radians: number) => (radians * 180) / Math.PI

function haversine(from: Coordinate, to: Coordinate): number {
  const dLat = toRadians(to.latitude - from.latitude)
  const dLon = toRadians(to.longitude - from.longitude)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(a)))
}

/**
 * Distance in metres on the WGS84 ellipsoid (Vincenty inverse formula, the
 * same model as Android's Location.distanceBetween), falling back to the
 * haversine great-circle distance for nearly antipodal points.
 */
export function getDistance(from: Coordinate, to: Coordinate): number {
  const L = toRadians(to.longitude - from.longitude)
  const U1 = Math.atan((1 - WGS84_F) * Math.tan(toRadians(from.latitude)))
  const U2 = Math.atan((1 - WGS84_F) * Math.tan(toRadians(to.latitude)))
  const sinU1 = Math.sin(U1)
  const cosU1 = Math.cos(U1)
  const sinU2 = Math.sin(U2)
  const cosU2 = Math.cos(U2)
  let lambda = L
  for (let iteration = 0; iteration < 200; iteration++) {
    const sinLambda = Math.sin(lambda)
    const cosLambda = Math.cos(lambda)
    const sinSigma = Math.sqrt(
      (cosU2 * sinLambda) ** 2 + (cosU1 * sinU2 - sinU1 * cosU2 * cosLambda) ** 2
    )
    if (sinSigma === 0) return 0
    const cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosLambda
    const sigma = Math.atan2(sinSigma, cosSigma)
    const sinAlpha = (cosU1 * cosU2 * sinLambda) / sinSigma
    const cosSqAlpha = 1 - sinAlpha * sinAlpha
    const cos2SigmaM =
      cosSqAlpha !== 0 ? cosSigma - (2 * sinU1 * sinU2) / cosSqAlpha : 0
    const C = (WGS84_F / 16) * cosSqAlpha * (4 + WGS84_F * (4 - 3 * cosSqAlpha))
    const previous = lambda
    lambda =
      L +
      (1 - C) *
        WGS84_F *
        sinAlpha *
        (sigma +
          C *
            sinSigma *
            (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM)))
    if (Math.abs(lambda - previous) < 1e-12) {
      const uSq = (cosSqAlpha * (WGS84_A ** 2 - WGS84_B ** 2)) / WGS84_B ** 2
      const A = 1 + (uSq / 16384) * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)))
      const B = (uSq / 1024) * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)))
      const deltaSigma =
        B *
        sinSigma *
        (cos2SigmaM +
          (B / 4) *
            (cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM) -
              (B / 6) *
                cos2SigmaM *
                (-3 + 4 * sinSigma * sinSigma) *
                (-3 + 4 * cos2SigmaM * cos2SigmaM)))
      return WGS84_B * A * (sigma - deltaSigma)
    }
  }
  return haversine(from, to)
}

/** Initial great-circle bearing from `from` to `to`, degrees clockwise from true north. */
export function getBearing(from: Coordinate, to: Coordinate): number {
  const phi1 = toRadians(from.latitude)
  const phi2 = toRadians(to.latitude)
  const dLon = toRadians(to.longitude - from.longitude)
  const y = Math.sin(dLon) * Math.cos(phi2)
  const x =
    Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon)
  return (toDegrees(Math.atan2(y, x)) + 360) % 360
}

/** Point reached travelling `distance` metres from `from` on `bearing` (spherical model). */
export function getDestination(
  from: Coordinate,
  bearing: number,
  distance: number
): Coordinate {
  const delta = distance / EARTH_RADIUS
  const theta = toRadians(bearing)
  const phi1 = toRadians(from.latitude)
  const lambda1 = toRadians(from.longitude)
  const phi2 = Math.asin(
    Math.sin(phi1) * Math.cos(delta) + Math.cos(phi1) * Math.sin(delta) * Math.cos(theta)
  )
  const lambda2 =
    lambda1 +
    Math.atan2(
      Math.sin(theta) * Math.sin(delta) * Math.cos(phi1),
      Math.cos(delta) - Math.sin(phi1) * Math.sin(phi2)
    )
  return {
    latitude: toDegrees(phi2),
    longitude: ((toDegrees(lambda2) + 540) % 360) - 180,
  }
}

/** True when `point` lies within `radius` metres of `center`. */
export function isPointWithinRadius(
  point: Coordinate,
  center: Coordinate,
  radius: number
): boolean {
  return getDistance(point, center) <= radius
}

// ========== Permission hooks ==========

const onAuthorizationChanged = (
  onChange: (permission: PermissionStatus) => void
) => addEventListener('authorizationChanged', onChange)

/**
 * React hook for foreground permission: `[permission, request, get]`, like
 * expo-location's `useForegroundPermissions()`. Reads the status on mount
 * (`{ request: true }` asks for it instead) and follows later changes.
 */
export const useForegroundPermission = createPermissionHook(
  getPermissionStatus,
  () => requestForegroundPermission(),
  onAuthorizationChanged
)

/** The same for background permission; see `requestBackgroundPermission()`. */
export const useBackgroundPermission = createPermissionHook(
  getPermissionStatus,
  requestBackgroundPermission,
  onAuthorizationChanged
)

/** The same for motion activity permission. */
export const useMotionPermission = createPermissionHook(
  getMotionPermission,
  requestMotionPermission
)

// ========== Web Geolocation API ==========

let significantWatchers = 0

/**
 * The web Geolocation API (`getCurrentPosition(success, error, options)`,
 * `watchPosition`, `clearWatch`) with the extras of
 * @react-native-community/geolocation (`requestAuthorization`,
 * `setRNConfiguration`, `stopObserving`), for code written against either.
 * Like them it asks for permission by itself unless
 * `skipPermissionRequests` is set.
 */
export const geolocation: Geolocation = createGeolocation({
  requestPermission: (options) => requestPermission(options),
  getCurrentPosition,
  watchPosition,
  clearWatch,
  watchSignificantChanges(onLocation, onError) {
    const unsubscribe = addEventListener('significantLocationChange', (event) =>
      event.locations.forEach(onLocation)
    )
    significantWatchers += 1
    startSignificantLocationChanges().catch(onError)
    let stopped = false
    return () => {
      if (stopped) return
      stopped = true
      unsubscribe()
      significantWatchers -= 1
      if (significantWatchers === 0) stopSignificantLocationChanges()
    }
  },
})

/** Installs `geolocation` as `navigator.geolocation`, for web libraries. */
export function installGeolocationPolyfill(): void {
  const scope = globalThis as { navigator?: { geolocation?: unknown } }
  scope.navigator ??= {}
  Object.defineProperty(scope.navigator, 'geolocation', {
    value: geolocation,
    configurable: true,
    enumerable: true,
    writable: true,
  })
}

export default {
  Accuracy,
  addEventListener,
  registerBackgroundHandler,
  getPendingBackgroundEvents,
  clearPendingBackgroundEvents,
  getPermissionStatus,
  requestForegroundPermission,
  requestBackgroundPermission,
  requestPermission,
  requestTemporaryFullAccuracy,
  shouldShowRationale,
  openAppSettings,
  openLocationSettings,
  isLocationServicesEnabled,
  getProviderStatus,
  getProviderDetails,
  checkLocationSettings,
  requestLocationSettingsResolution,
  startServiceSession,
  startBackgroundActivitySession,
  getCurrentPosition,
  getLastKnownPosition,
  watchPosition,
  subscribeToPosition,
  subscribeToPositionBatches,
  clearWatch,
  clearAllWatches,
  flushLocations,
  startBackgroundUpdates,
  stopBackgroundUpdates,
  startSignificantLocationChanges,
  stopSignificantLocationChanges,
  startVisitMonitoring,
  stopVisitMonitoring,
  getBackgroundStatus,
  addGeofence,
  addGeofences,
  removeGeofence,
  removeAllGeofences,
  getMonitoredGeofences,
  requestGeofenceState,
  getMaxMonitoredGeofences,
  startBeaconRanging,
  stopBeaconRanging,
  startBeaconMonitoring,
  stopBeaconMonitoring,
  startHeadingUpdates,
  stopHeadingUpdates,
  subscribeToHeading,
  getCurrentHeading,
  dismissHeadingCalibrationDisplay,
  startAltitudeUpdates,
  stopAltitudeUpdates,
  getMslAltitude,
  getGnssInfo,
  startGnssUpdates,
  stopGnssUpdates,
  getMotionPermission,
  requestMotionPermission,
  startMotionActivityUpdates,
  stopMotionActivityUpdates,
  getLastMotionActivity,
  getCurrentMotionActivity,
  getMotionActivityHistory,
  subscribeToMotionActivity,
  isGeocoderAvailable,
  geocode,
  reverseGeocode,
  setMockLocationEnabled,
  setMockLocation,
  startMonitoringLocationPushes,
  stopMonitoringLocationPushes,
  isLocationAvailable,
  getCapabilities,
  geolocation,
  installGeolocationPolyfill,
  useForegroundPermission,
  useBackgroundPermission,
  useMotionPermission,
  getDistance,
  getBearing,
  getDestination,
  isPointWithinRadius,
}
