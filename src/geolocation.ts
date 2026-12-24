import { LocationError, toLocationError } from './errors'
import type {
  CurrentPositionOptions,
  Location,
  LocationProviderChoice,
  PermissionStatus,
  WatchOptions,
} from './specs/munim-location.nitro'

/** Position in the shape of the web Geolocation API. */
export interface GeolocationPosition {
  coords: {
    latitude: number
    longitude: number
    altitude: number | null
    accuracy: number
    altitudeAccuracy: number | null
    /** Direction of travel in degrees. */
    heading: number | null
    speed: number | null
  }
  /** Epoch ms. */
  timestamp: number
  mocked: boolean
}

export interface GeolocationPositionError {
  /** 1 permission denied, 2 position unavailable, 3 timeout. */
  code: number
  message: string
  PERMISSION_DENIED: 1
  POSITION_UNAVAILABLE: 2
  TIMEOUT: 3
}

export interface GeolocationOptions {
  /** Milliseconds; default 10 minutes. */
  timeout?: number
  /** Accept a cached fix this fresh (ms, `Infinity` = any). Default 0. */
  maximumAge?: number
  /** Default false (about 100 m). */
  enableHighAccuracy?: boolean
  /** `watchPosition`: metres between updates. Default 0. */
  distanceFilter?: number
  /** `watchPosition`: use significant-change monitoring instead. */
  useSignificantChanges?: boolean
  /** Android `watchPosition`: desired interval in ms. */
  interval?: number
  /** Android `watchPosition`: shortest interval in ms. */
  fastestInterval?: number
}

export interface GeolocationConfiguration {
  /** Do not ask for permission; the app does it. Default false. */
  skipPermissionRequests?: boolean
  /** `always` also asks for background access. Default `whenInUse`. */
  authorizationLevel?: 'always' | 'whenInUse' | 'auto'
  /** Android location source. Default `auto`. */
  locationProvider?: 'playServices' | 'android' | 'auto'
  /** iOS: watches keep running in the background. Default false. */
  enableBackgroundLocationUpdates?: boolean
}

type Success = (position: GeolocationPosition) => void
type Failure = (error: GeolocationPositionError) => void

/** The web Geolocation API plus the extras of @react-native-community/geolocation. */
export interface Geolocation {
  getCurrentPosition(
    success: Success,
    error?: Failure,
    options?: GeolocationOptions
  ): void
  watchPosition(
    success: Success,
    error?: Failure,
    options?: GeolocationOptions
  ): number
  clearWatch(watchId: number): void
  /** Ends every watch started through this object. */
  stopObserving(): void
  requestAuthorization(success?: () => void, error?: Failure): void
  setRNConfiguration(configuration: GeolocationConfiguration): void
}

/** What the adapter needs from the package. */
export interface GeolocationBackend {
  requestPermission(options: { background?: boolean }): Promise<PermissionStatus>
  getCurrentPosition(options: Partial<CurrentPositionOptions>): Promise<Location>
  watchPosition(
    onLocation: (location: Location) => void,
    onError: (error: LocationError) => void,
    options: Partial<WatchOptions>
  ): number
  clearWatch(watchId: number): void
  /** Starts significant changes; returns a function that ends them. */
  watchSignificantChanges(
    onLocation: (location: Location) => void,
    onError: (error: LocationError) => void
  ): () => void
}

const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000
/** Stands in for `Infinity`, which native integers cannot hold (about 31 years). */
const ANY_AGE_MS = 1e12

export function toGeolocationPosition(location: Location): GeolocationPosition {
  return {
    coords: {
      latitude: location.latitude,
      longitude: location.longitude,
      altitude: location.altitude ?? null,
      accuracy: location.horizontalAccuracy,
      altitudeAccuracy: location.verticalAccuracy ?? null,
      heading: location.course ?? null,
      speed: location.speed ?? null,
    },
    timestamp: location.timestamp,
    mocked: location.isMock,
  }
}

export function toGeolocationError(error: unknown): GeolocationPositionError {
  const { code, message } = toLocationError(error)
  return {
    code:
      code === 'E_LOCATION_PERMISSION_DENIED'
        ? 1
        : code === 'E_LOCATION_TIMEOUT'
          ? 3
          : 2,
    message,
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
  }
}

export function createGeolocation(backend: GeolocationBackend): Geolocation {
  let configuration: GeolocationConfiguration = {}
  let nextId = 1
  /** Ends the watch; there from the moment `watchPosition` returns. */
  const watches = new Map<number, () => void>()

  async function authorize() {
    if (configuration.skipPermissionRequests) return
    const permission = await backend.requestPermission({
      background: configuration.authorizationLevel === 'always',
    })
    if (!permission.foreground) {
      throw new LocationError(
        'E_LOCATION_PERMISSION_DENIED',
        'Location permission has not been granted'
      )
    }
  }

  function provider(): LocationProviderChoice {
    if (configuration.locationProvider === 'android') return 'platform'
    return configuration.locationProvider ?? 'auto'
  }

  const accuracy = (options: GeolocationOptions) =>
    options.enableHighAccuracy ? ('best' as const) : ('hundredMeters' as const)

  function clearWatch(watchId: number) {
    const stop = watches.get(watchId)
    watches.delete(watchId)
    stop?.()
  }

  return {
    getCurrentPosition(success, error, options = {}) {
      authorize()
        .then(() =>
          backend.getCurrentPosition({
            accuracy: accuracy(options),
            timeoutMs: Math.min(options.timeout ?? DEFAULT_TIMEOUT_MS, DEFAULT_TIMEOUT_MS),
            maximumAgeMs: Math.min(options.maximumAge ?? 0, ANY_AGE_MS),
            provider: provider(),
          })
        )
        .then(
          (location) => success(toGeolocationPosition(location)),
          (reason) => error?.(toGeolocationError(reason))
        )
    },

    watchPosition(success, error, options = {}) {
      const id = nextId++
      let stop: (() => void) | undefined
      watches.set(id, () => stop?.())
      const onLocation = (location: Location) => {
        if (watches.has(id)) success(toGeolocationPosition(location))
      }
      const onError = (reason: unknown) => {
        if (watches.has(id)) error?.(toGeolocationError(reason))
      }
      authorize()
        .then(() => {
          // Cleared while the permission prompt was up.
          if (!watches.has(id)) return
          if (options.useSignificantChanges) {
            stop = backend.watchSignificantChanges(onLocation, onError)
            return
          }
          const watch: Partial<WatchOptions> = {
            accuracy: accuracy(options),
            distanceFilter: options.distanceFilter ?? 0,
            allowsBackgroundLocationUpdates:
              configuration.enableBackgroundLocationUpdates ?? false,
            provider: provider(),
          }
          if (options.interval !== undefined) watch.intervalMs = options.interval
          if (options.fastestInterval !== undefined) {
            watch.fastestIntervalMs = options.fastestInterval
          }
          if (options.maximumAge) {
            watch.minUpdateAgeMs = Math.min(options.maximumAge, ANY_AGE_MS)
          }
          const nativeId = backend.watchPosition(onLocation, onError, watch)
          stop = () => backend.clearWatch(nativeId)
        })
        .catch(onError)
      return id
    },

    clearWatch,

    stopObserving() {
      Array.from(watches.keys()).forEach(clearWatch)
    },

    requestAuthorization(success, error) {
      backend
        .requestPermission({
          background: configuration.authorizationLevel === 'always',
        })
        .then((permission) => {
          if (permission.foreground) {
            success?.()
          } else {
            error?.(
              toGeolocationError(
                new LocationError(
                  'E_LOCATION_PERMISSION_DENIED',
                  'Location permission has not been granted'
                )
              )
            )
          }
        })
        .catch((reason) => error?.(toGeolocationError(reason)))
    },

    setRNConfiguration(next) {
      configuration = { ...next }
    },
  }
}
