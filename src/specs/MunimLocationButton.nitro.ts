import type {
  HybridView,
  HybridViewMethods,
  HybridViewProps,
} from 'react-native-nitro-modules'

/**
 * Button text. The system writes and translates it; an app can only pick one.
 * iOS has no "use" / "near" wording and Android no "send" wording, so those
 * map to the closest text there.
 */
export type LocationButtonLabel =
  | 'none'
  | 'currentLocation'
  | 'useCurrentLocation'
  | 'sendCurrentLocation'
  | 'sendMyCurrentLocation'
  | 'shareCurrentLocation'
  | 'shareMyCurrentLocation'
  | 'nearMyLocation'
  | 'nearYourLocation'

/** iOS arrow style; Android always draws its own location icon. */
export type LocationButtonIcon = 'none' | 'arrowFilled' | 'arrowOutline'

/**
 * Native props of the system location button (iOS CLLocationButton, Android
 * 17 LocationButtonProvider). `src/LocationButton.tsx` fills the defaults:
 * colours are `#AARRGGBB` or empty, sizes are in points / dp.
 */
export interface MunimLocationButtonProps extends HybridViewProps {
  label: LocationButtonLabel
  icon: LocationButtonIcon
  backgroundColor: string
  textColor: string
  iconColor: string
  strokeColor: string
  strokeWidth: number
  cornerRadius: number
  pressedCornerRadius: number
  fontSize: number
  /** Text below Android 17, where the button is not a system one. */
  fallbackLabel: string
  onPermissionResult?: (granted: boolean) => void
  onError?: (message: string) => void
}

// Nitrogen needs an interface here, even an empty one.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface MunimLocationButtonMethods extends HybridViewMethods {}

export type MunimLocationButton = HybridView<
  MunimLocationButtonProps,
  MunimLocationButtonMethods,
  { ios: 'swift'; android: 'kotlin' }
>
