import * as React from 'react'
import { useRef } from 'react'
import {
  Platform,
  processColor,
  StyleSheet,
  type ColorValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { callback, getHostComponent } from 'react-native-nitro-modules'
import { toLocationError, type LocationError } from './errors'
import LocationButtonConfig from './specs/MunimLocationButtonConfig.json'
import type {
  LocationButtonIcon,
  LocationButtonLabel,
  MunimLocationButtonMethods,
  MunimLocationButtonProps,
} from './specs/MunimLocationButton.nitro'

export type { LocationButtonIcon, LocationButtonLabel }

// Created on first use: apps on the old architecture can still import the
// package as long as they do not render the button.
let nativeButton:
  | ReturnType<
      typeof getHostComponent<
        MunimLocationButtonProps,
        MunimLocationButtonMethods
      >
    >
  | undefined

function getNativeButton() {
  nativeButton ??= getHostComponent<
    MunimLocationButtonProps,
    MunimLocationButtonMethods
  >('MunimLocationButton', () => LocationButtonConfig)
  return nativeButton
}

export interface LocationButtonProps {
  /** Which system text to show (translated by the system). Default `currentLocation`. */
  label?: LocationButtonLabel
  /** iOS arrow style. Default `arrowFilled`; Android always shows its own icon. */
  icon?: LocationButtonIcon
  /** Default system blue. */
  backgroundColor?: ColorValue
  /** Text colour, and on iOS the arrow's too. Default white. */
  textColor?: ColorValue
  /** Android 17: icon colour. Default `textColor`. */
  iconColor?: ColorValue
  /** Android: border colour. Default `textColor`. */
  strokeColor?: ColorValue
  /** Android: border width in dp, at most 3. Default 0. */
  strokeWidth?: number
  /** Default 12. */
  cornerRadius?: number
  /** Android: corner radius while pressed. Default `cornerRadius`. */
  pressedCornerRadius?: number
  /** iOS and Android below 17 (Android 17 sizes the text itself). Default: the system's size. */
  fontSize?: number
  /**
   * Android below 17 has no system button, so the package draws a plain one
   * with this text. Default: the English text for `label`.
   */
  fallbackLabel?: string
  /** After a tap: whether the app may use location now. */
  onPermissionResult?: (granted: boolean) => void
  /** Android: the system button could not be shown (a plain one replaces it). */
  onError?: (error: LocationError) => void
  /** Give it at least 48 × 48; the system ignores taps on smaller buttons. */
  style?: StyleProp<ViewStyle>
}

const FALLBACK_LABELS: Record<LocationButtonLabel, string> = {
  none: '',
  currentLocation: 'Precise location',
  useCurrentLocation: 'Use precise location',
  sendCurrentLocation: 'Share precise location',
  sendMyCurrentLocation: 'Share precise location',
  shareCurrentLocation: 'Share precise location',
  shareMyCurrentLocation: 'Share precise location',
  nearMyLocation: 'Near my precise location',
  nearYourLocation: 'Near your precise location',
}

/** `#AARRGGBB` for the native side; empty (its default) for no or a platform colour. */
export function toNativeColor(color: ColorValue | undefined): string {
  const processed = color === undefined ? undefined : processColor(color)
  if (typeof processed !== 'number') return ''
  // Android's processColor returns a signed number.
  return `#${(processed >>> 0).toString(16).padStart(8, '0')}`
}

type Callback<A extends unknown[]> = ReturnType<
  typeof callback<(...args: A) => void>
>

/**
 * One wrapper for the life of the view that calls the latest function:
 * Fabric cannot change a function prop back to `undefined`, and a new inline
 * function would send the prop to the view on every render.
 */
function useStableCallback<A extends unknown[]>(
  fn: ((...args: A) => void) | undefined
): Callback<A> {
  const latest = useRef(fn)
  latest.current = fn
  const wrapper = useRef<Callback<A> | undefined>(undefined)
  wrapper.current ??= callback((...args: A) => latest.current?.(...args))
  return wrapper.current
}

/**
 * The system's own location button. A tap gives the app location access for
 * this session without the usual permission dialog, because the system draws
 * the button and knows what it says:
 *
 * - iOS 15+: `CLLocationButton` (when-in-use access until the app is no
 *   longer in use; an alert confirms the first tap ever).
 * - Android 17+: the system location button (precise location; needs the
 *   `USE_LOCATION_BUTTON` permission in the manifest).
 * - Android below 17: a plain button that shows the permission dialog.
 *
 * Take the fix in `onPermissionResult`. The system ignores taps while the
 * button is covered, clipped, too small, or low in contrast.
 */
export function LocationButton(props: LocationButtonProps) {
  const label = props.label ?? 'currentLocation'
  const cornerRadius = props.cornerRadius ?? 12
  const onPermissionResult = useStableCallback(props.onPermissionResult)
  const onError = useStableCallback((message: string) =>
    props.onError?.(toLocationError(message))
  )
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return null
  const NativeButton = getNativeButton()
  return (
    <NativeButton
      style={[styles.button, props.style]}
      label={label}
      icon={props.icon ?? 'arrowFilled'}
      backgroundColor={toNativeColor(props.backgroundColor)}
      textColor={toNativeColor(props.textColor)}
      iconColor={toNativeColor(props.iconColor)}
      strokeColor={toNativeColor(props.strokeColor)}
      strokeWidth={props.strokeWidth ?? 0}
      cornerRadius={cornerRadius}
      pressedCornerRadius={props.pressedCornerRadius ?? cornerRadius}
      fontSize={props.fontSize ?? 0}
      fallbackLabel={props.fallbackLabel ?? FALLBACK_LABELS[label]}
      onPermissionResult={onPermissionResult}
      onError={onError}
    />
  )
}

const styles = StyleSheet.create({
  button: { height: 48, minWidth: 48 },
})
