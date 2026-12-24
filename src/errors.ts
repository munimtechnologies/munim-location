export type LocationErrorCode =
  | 'E_LOCATION_PERMISSION_DENIED'
  | 'E_LOCATION_SERVICES_DISABLED'
  | 'E_LOCATION_TIMEOUT'
  | 'E_LOCATION_UNAVAILABLE'
  | 'E_LOCATION_SETTINGS'
  | 'E_BACKGROUND_MODE_MISSING'
  | 'E_FOREGROUND_SERVICE'
  | 'E_GEOFENCE_LIMIT'
  | 'E_GEOFENCE'
  | 'E_GEOCODE'
  | 'E_GEOCODE_NO_RESULT'
  | 'E_TEMPORARY_FULL_ACCURACY'
  | 'E_INVALID_UUID'
  | 'E_MOCK_LOCATION'
  | 'E_NO_ACTIVITY'
  | 'E_MOTION_PERMISSION_DENIED'
  | 'E_MOTION_PERMISSION_PENDING'
  | 'E_LOCATION_PUSH'
  | 'E_UNSUPPORTED'
  | 'E_LOCATION_ERROR'

/** Error thrown by every Promise in this package; `code` is stable. */
export class LocationError extends Error {
  readonly code: LocationErrorCode

  constructor(code: LocationErrorCode, message: string) {
    super(message)
    this.name = 'LocationError'
    this.code = code
  }
}

const ERROR_PATTERN = /(E_[A-Z_]+): ([\s\S]*)$/

export function toLocationError(error: unknown): LocationError {
  if (error instanceof LocationError) return error
  const raw =
    error instanceof Error ? error.message : String(error ?? 'Unknown error')
  // Kotlin exceptions arrive with their Java stack trace appended.
  const message = raw.split(/\n\s+at /)[0] ?? raw
  const match = ERROR_PATTERN.exec(message)
  if (match) {
    return new LocationError(
      match[1] as LocationErrorCode,
      (match[2] ?? '').trim()
    )
  }
  return new LocationError('E_LOCATION_ERROR', message)
}
