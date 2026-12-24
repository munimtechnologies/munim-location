package com.munimlocation

import android.app.Activity
import android.content.Context
import android.content.res.Configuration
import android.os.Build
import android.os.IBinder
import android.view.SurfaceControlViewHost
import androidx.annotation.RequiresApi
import java.lang.reflect.InvocationTargetException
import java.lang.reflect.Proxy
import java.util.concurrent.Executor

/** Look of the location button; colours are ARGB, sizes pixels. */
data class LocationButtonStyle(
  /** Field of LocationButtonSession, such as `TEXT_TYPE_PRECISE_LOCATION`. */
  val textType: String,
  val backgroundColor: Int,
  val textColor: Int,
  val iconColor: Int,
  val strokeColor: Int,
  val strokeWidth: Int,
  val cornerRadius: Float,
  val pressedCornerRadius: Float
)

/**
 * One session with Android 17's location button (android.app.permissionui):
 * the system draws the button in its own process and grants precise location
 * for this session when it is tapped. The classes are found by name, so apps
 * on an older compileSdk still build. Main thread only.
 */
@RequiresApi(30)
class SystemLocationButton(private val listener: Listener) {
  interface Listener {
    fun onOpened(surface: SurfaceControlViewHost.SurfacePackage)
    fun onPermissionResult(granted: Boolean)
    fun onError(error: Throwable)
  }

  private var session: Any? = null
  private var closed = false

  fun open(activity: Activity, hostToken: IBinder, displayId: Int, width: Int, height: Int, style: LocationButtonStyle, executor: Executor) {
    try {
      val providerClass = Class.forName("$PACKAGE.LocationButtonProvider")
      val requestClass = Class.forName("$PACKAGE.LocationButtonRequest")
      val clientClass = Class.forName("$PACKAGE.LocationButtonClient")
      val provider = Class.forName("$PACKAGE.LocationButtonProviderFactory")
        .getMethod("create", Context::class.java)
        .invoke(null, activity)
        ?: throw IllegalStateException("The system has no location button")
      val client = Proxy.newProxyInstance(clientClass.classLoader, arrayOf(clientClass)) { proxy, method, args ->
        when (method.name) {
          "onSessionOpened" -> opened(args[0])
          "onPermissionResult" -> if (!closed) listener.onPermissionResult(args[0] == true)
          "onSessionError" -> failed(args[0] as? Throwable ?: IllegalStateException("The location button session failed"))
          "equals" -> return@newProxyInstance proxy === args?.get(0)
          "hashCode" -> return@newProxyInstance System.identityHashCode(proxy)
          "toString" -> return@newProxyInstance "MunimLocationButtonClient"
        }
        null
      }
      providerClass.getMethod(
        "openSession",
        Activity::class.java,
        IBinder::class.java,
        Int::class.javaPrimitiveType,
        requestClass,
        Executor::class.java,
        clientClass
      ).invoke(provider, activity, hostToken, displayId, request(activity, width, height, style), executor, client)
    } catch (error: Throwable) {
      failed(if (error is InvocationTargetException) error.targetException else error)
    }
  }

  private fun request(context: Context, width: Int, height: Int, style: LocationButtonStyle): Any {
    val builderClass = Class.forName("$PACKAGE.LocationButtonRequest\$Builder")
    val int = Int::class.javaPrimitiveType
    val float = Float::class.javaPrimitiveType
    val builder = builderClass.getConstructor(int, int, Configuration::class.java)
      .newInstance(width, height, context.resources.configuration)
    builderClass.getMethod("setBackgroundColor", int).invoke(builder, style.backgroundColor)
    builderClass.getMethod("setTextColor", int).invoke(builder, style.textColor)
    builderClass.getMethod("setIconTint", int).invoke(builder, style.iconColor)
    builderClass.getMethod("setStrokeColor", int).invoke(builder, style.strokeColor)
    builderClass.getMethod("setStrokeWidth", int).invoke(builder, style.strokeWidth)
    builderClass.getMethod("setCornerRadius", float).invoke(builder, style.cornerRadius)
    builderClass.getMethod("setPressedCornerRadius", float).invoke(builder, style.pressedCornerRadius)
    builderClass.getMethod("setTextType", int).invoke(builder, textType(style.textType))
    return builderClass.getMethod("build").invoke(builder)!!
  }

  private fun textType(name: String): Int = sessionClass().getField(name).getInt(null)

  private fun opened(opened: Any) {
    if (closed) {
      closeQuietly(opened)
      return
    }
    try {
      session = opened
      val surface = sessionClass().getMethod("getSurfacePackage").invoke(opened) as SurfaceControlViewHost.SurfacePackage
      listener.onOpened(surface)
    } catch (error: Throwable) {
      failed(if (error is InvocationTargetException) error.targetException else error)
    }
  }

  private fun failed(error: Throwable) {
    if (closed) return
    close()
    listener.onError(error)
  }

  private fun set(name: String, type: Class<*>?, value: Any) {
    val current = session ?: return
    try {
      sessionClass().getMethod(name, type).invoke(current, value)
    } catch (error: Throwable) {
      failed(if (error is InvocationTargetException) error.targetException else error)
    }
  }

  fun update(style: LocationButtonStyle) {
    val int = Int::class.javaPrimitiveType
    val float = Float::class.javaPrimitiveType
    set("setBackgroundColor", int, style.backgroundColor)
    set("setTextColor", int, style.textColor)
    set("setIconTint", int, style.iconColor)
    set("setStrokeColor", int, style.strokeColor)
    set("setStrokeWidth", int, style.strokeWidth)
    set("setCornerRadius", float, style.cornerRadius)
    set("setPressedCornerRadius", float, style.pressedCornerRadius)
    set("setTextType", int, textType(style.textType))
  }

  fun changeConfiguration(configuration: Configuration) =
    set("changeConfiguration", Configuration::class.java, configuration)

  fun resize(width: Int, height: Int) {
    val current = session ?: return
    val int = Int::class.javaPrimitiveType
    try {
      sessionClass().getMethod("resize", int, int).invoke(current, width, height)
    } catch (error: Throwable) {
      failed(if (error is InvocationTargetException) error.targetException else error)
    }
  }

  fun close() {
    closed = true
    session?.let { closeQuietly(it) }
    session = null
  }

  private fun closeQuietly(session: Any) {
    try {
      (session as AutoCloseable).close()
    } catch (_: Throwable) {
    }
  }

  companion object {
    private const val PACKAGE = "android.app.permissionui"
    const val PERMISSION = "android.permission.USE_LOCATION_BUTTON"

    private fun sessionClass(): Class<*> = Class.forName("$PACKAGE.LocationButtonSession")

    /** Android 17+, and the app declares the (install-time) permission for it. */
    fun available(context: Context): Boolean =
      Build.VERSION.SDK_INT >= 37 && LocationPermissions.declaredInManifest(context, PERMISSION)
  }
}
