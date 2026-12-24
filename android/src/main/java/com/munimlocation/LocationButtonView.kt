package com.munimlocation

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.res.Configuration
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.StateListDrawable
import android.os.Build
import android.util.TypedValue
import android.view.Gravity
import android.view.SurfaceControlViewHost
import android.view.SurfaceView
import android.view.View
import android.view.ViewGroup
import android.widget.TextView

/**
 * Host of the location button: Android 17's system one in a SurfaceView
 * ([SystemLocationButton]), or, where the system has none, a plain button
 * that asks for the location permission the usual way.
 */
@SuppressLint("ViewConstructor")
class LocationButtonView(context: Context, private val activity: () -> Activity?) : ViewGroup(context) {
  var onPermissionResult: ((Boolean) -> Unit)? = null
  var onError: ((String) -> Unit)? = null

  private var style: LocationButtonStyle? = null
  private var session: SystemLocationButton? = null
  private var surface: SurfaceView? = null
  private var systemButton = Build.VERSION.SDK_INT >= 30 && SystemLocationButton.available(context)

  private val fallback = TextView(context).apply {
    gravity = Gravity.CENTER
    maxLines = 1
    isClickable = true
    isFocusable = true
    setOnClickListener { requestPermission() }
    visibility = if (systemButton) INVISIBLE else VISIBLE
  }

  init {
    if (systemButton) {
      surface = SurfaceView(context).apply {
        holder.setFormat(PixelFormat.TRANSPARENT)
        // The system ignores taps on a covered button, so it goes on top.
        setZOrderOnTop(true)
        visibility = INVISIBLE
      }
      addView(surface)
    }
    addView(fallback)
  }

  fun apply(style: LocationButtonStyle, text: String, fontSize: Double) {
    val changed = this.style != style
    this.style = style
    applyFallback(style, text, fontSize)
    if (changed && Build.VERSION.SDK_INT >= 30) session?.update(style)
    openSession()
  }

  private fun applyFallback(style: LocationButtonStyle, text: String, fontSize: Double) {
    fun shape(radius: Float) = GradientDrawable().apply {
      cornerRadius = radius
      setColor(style.backgroundColor)
      if (style.strokeWidth > 0) setStroke(style.strokeWidth, style.strokeColor)
    }
    fallback.background = StateListDrawable().apply {
      addState(intArrayOf(android.R.attr.state_pressed), shape(style.pressedCornerRadius).apply { alpha = 200 })
      addState(intArrayOf(), shape(style.cornerRadius))
    }
    fallback.setTextColor(style.textColor)
    fallback.setTextSize(TypedValue.COMPLEX_UNIT_SP, if (fontSize > 0) fontSize.toFloat() else 16f)
    fallback.text = text
    fallback.contentDescription = text.ifEmpty { "Location" }
    if (text.isEmpty()) {
      // Icon only: a compound drawable would sit at the edge.
      fallback.text = "\u2316"
    }
    relayout()
  }

  // ---------- System button ----------

  private fun openSession() {
    if (!systemButton || Build.VERSION.SDK_INT < 30) return
    val surface = surface ?: return
    val style = style ?: return
    if (session != null || !isAttachedToWindow || width == 0 || height == 0) return
    val host = activity() ?: return
    @Suppress("DEPRECATION")
    val token = surface.hostToken ?: return
    val opening = SystemLocationButton(object : SystemLocationButton.Listener {
      override fun onOpened(surface: SurfaceControlViewHost.SurfacePackage) {
        if (Build.VERSION.SDK_INT < 30) return
        this@LocationButtonView.surface?.let {
          it.visibility = VISIBLE
          it.setChildSurfacePackage(surface)
        }
        fallback.visibility = INVISIBLE
        // Props that changed while the session was opening.
        this@LocationButtonView.style?.let { if (it != style) session?.update(it) }
      }

      override fun onPermissionResult(granted: Boolean) {
        this@LocationButtonView.onPermissionResult?.invoke(granted)
      }

      override fun onError(error: Throwable) {
        // Keep a working button on screen.
        systemButton = false
        session = null
        this@LocationButtonView.surface?.visibility = INVISIBLE
        fallback.visibility = VISIBLE
        this@LocationButtonView.onError?.invoke(error.message ?: error.toString())
      }
    })
    session = opening
    opening.open(host, token, display?.displayId ?: 0, width, height, style) { post(it) }
  }

  fun closeSession() {
    if (Build.VERSION.SDK_INT >= 30) session?.close()
    session = null
    surface?.visibility = INVISIBLE
  }

  // ---------- Plain button ----------

  private fun requestPermission() {
    if (LocationPermissions.hasFine(context)) {
      onPermissionResult?.invoke(true)
      return
    }
    LocationPermissions.request(
      arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION),
      {
        LocationStore.setBoolean(context, LocationStore.ASKED_FOREGROUND, true)
        onPermissionResult?.invoke(LocationPermissions.hasForeground(context))
      },
      { error -> onError?.invoke(error.message ?: error.toString()) }
    )
  }

  // ---------- Layout ----------

  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
    layoutChildren(right - left, bottom - top)
    // Not while layout runs: the SurfaceView has its host token right after.
    if (session == null) post { openSession() }
  }

  private fun layoutChildren(width: Int, height: Int) {
    for (index in 0 until childCount) {
      val child: View = getChildAt(index)
      child.measure(
        MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
        MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY)
      )
      child.layout(0, 0, width, height)
    }
  }

  /** React Native does not lay out again for a native child's request. */
  private fun relayout() {
    if (width > 0 && height > 0) post { layoutChildren(width, height) }
  }

  override fun onSizeChanged(width: Int, height: Int, oldWidth: Int, oldHeight: Int) {
    super.onSizeChanged(width, height, oldWidth, oldHeight)
    if (width > 0 && height > 0 && Build.VERSION.SDK_INT >= 30) session?.resize(width, height)
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    if (Build.VERSION.SDK_INT >= 30) session?.changeConfiguration(newConfig)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    post { openSession() }
  }

  override fun onDetachedFromWindow() {
    closeSession()
    super.onDetachedFromWindow()
  }
}
