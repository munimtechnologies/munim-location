package com.margelo.nitro.munimlocation

import android.graphics.Color
import android.view.View
import com.facebook.react.uimanager.ThemedReactContext
import com.munimlocation.LocationButtonStyle
import com.munimlocation.LocationButtonView

/**
 * React Native `LocationButton` on Android (see [LocationButtonView]). It
 * lives in the generated package because nitrogen's view manager creates it
 * from there.
 */
class HybridMunimLocationButton(context: ThemedReactContext) : HybridMunimLocationButtonSpec() {
  private val button = LocationButtonView(context) { context.currentActivity }
  private val density = context.resources.displayMetrics.density
  override val view: View get() = button

  override var label = LocationButtonLabel.CURRENTLOCATION
  // iOS only: Android draws its own icon.
  override var icon = LocationButtonIcon.ARROWFILLED
  override var backgroundColor = ""
  override var textColor = ""
  override var iconColor = ""
  override var strokeColor = ""
  override var strokeWidth = 0.0
  override var cornerRadius = 0.0
  override var pressedCornerRadius = 0.0
  override var fontSize = 0.0
  override var fallbackLabel = ""

  override var onPermissionResult: ((granted: Boolean) -> Unit)? = null
    set(value) {
      field = value
      button.onPermissionResult = value
    }

  override var onError: ((message: String) -> Unit)? = null
    set(value) {
      field = value
      button.onError = value
    }

  override fun afterUpdate() {
    val text = color(textColor, Color.WHITE)
    button.apply(
      LocationButtonStyle(
        textType = when (label) {
          LocationButtonLabel.NONE -> "TEXT_TYPE_NONE"
          LocationButtonLabel.CURRENTLOCATION -> "TEXT_TYPE_PRECISE_LOCATION"
          LocationButtonLabel.USECURRENTLOCATION -> "TEXT_TYPE_USE_PRECISE_LOCATION"
          LocationButtonLabel.NEARMYLOCATION -> "TEXT_TYPE_NEAR_MY_PRECISE_LOCATION"
          LocationButtonLabel.NEARYOURLOCATION -> "TEXT_TYPE_NEAR_YOUR_PRECISE_LOCATION"
          else -> "TEXT_TYPE_SHARE_PRECISE_LOCATION"
        },
        backgroundColor = color(backgroundColor, DEFAULT_BACKGROUND),
        textColor = text,
        iconColor = color(iconColor, text),
        strokeColor = color(strokeColor, text),
        strokeWidth = (strokeWidth.coerceIn(0.0, MAX_STROKE_WIDTH) * density).toInt(),
        cornerRadius = (cornerRadius * density).toFloat(),
        pressedCornerRadius = (pressedCornerRadius * density).toFloat()
      ),
      fallbackLabel,
      fontSize
    )
  }

  override fun onDropView() = button.closeSession()

  private fun color(value: String, default: Int): Int =
    if (value.isEmpty()) default else runCatching { Color.parseColor(value) }.getOrDefault(default)

  companion object {
    /** The system button allows no wider border (dp). */
    private const val MAX_STROKE_WIDTH = 3.0
    private val DEFAULT_BACKGROUND = Color.rgb(0x00, 0x7a, 0xff)
  }
}
