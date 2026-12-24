package com.munimlocation

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.location.LocationManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.util.Log
import androidx.core.content.ContextCompat
import androidx.core.location.LocationListenerCompat
import androidx.core.location.LocationManagerCompat
import androidx.core.location.LocationRequestCompat
import com.facebook.react.bridge.BaseActivityEventListener
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.CommonStatusCodes
import com.google.android.gms.common.api.ResolvableApiException
import com.google.android.gms.location.CurrentLocationRequest
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.Geofence
import com.google.android.gms.location.GeofencingClient
import com.google.android.gms.location.GeofencingRequest
import com.google.android.gms.location.Granularity
import com.google.android.gms.location.LocationAvailability
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.LocationSettingsRequest
import com.google.android.gms.location.LocationSettingsStatusCodes
import com.google.android.gms.location.Priority
import com.google.android.gms.tasks.CancellationTokenSource
import com.google.android.gms.tasks.Task
import com.margelo.nitro.NitroModules
import com.margelo.nitro.munimlocation.AndroidBackgroundMode
import com.margelo.nitro.munimlocation.AndroidBackgroundOptions
import com.margelo.nitro.munimlocation.CurrentPositionOptions
import com.margelo.nitro.munimlocation.GeofenceRegion
import com.margelo.nitro.munimlocation.GeofenceState
import com.margelo.nitro.munimlocation.LastKnownPositionOptions
import com.margelo.nitro.munimlocation.Location
import com.margelo.nitro.munimlocation.LocationAccuracy
import com.margelo.nitro.munimlocation.LocationGranularity
import com.margelo.nitro.munimlocation.LocationPriority
import com.margelo.nitro.munimlocation.LocationProviderChoice
import com.margelo.nitro.munimlocation.LocationSettingsResult
import com.margelo.nitro.munimlocation.MockLocation
import com.margelo.nitro.munimlocation.ProviderAccuracy
import com.margelo.nitro.munimlocation.ProviderDetails
import com.margelo.nitro.munimlocation.ProviderPowerUsage
import com.margelo.nitro.munimlocation.ProviderStatus
import com.margelo.nitro.munimlocation.WatchOptions
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.Executor
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger
import java.util.concurrent.atomic.AtomicReference

/**
 * Process-wide location engine shared by the Nitro object, the foreground
 * service, and the broadcast receivers.
 */
@SuppressLint("MissingPermission")
object LocationEngine {
  private const val TAG = "MunimLocation"
  const val ACTION_LOCATION = "com.munimlocation.ACTION_LOCATION"
  const val ACTION_SIGNIFICANT = "com.munimlocation.ACTION_SIGNIFICANT"
  const val ACTION_GEOFENCE = "com.munimlocation.ACTION_GEOFENCE"
  private const val MAX_GEOFENCES = 100

  private val thread: HandlerThread by lazy { HandlerThread("MunimLocation").apply { start() } }
  val looper: Looper get() = thread.looper
  val handler: Handler by lazy { Handler(looper) }
  val executor: Executor = Executor { handler.post(it) }
  private val mainHandler = Handler(Looper.getMainLooper())
  private val watchIds = AtomicInteger(0)
  private val watches = ConcurrentHashMap<Int, WatchEntry>()

  /** A running watch: its platform callback, delivery batcher, and stationary gate. */
  private class WatchEntry(val callback: Any, val batcher: LocationBatcher) {
    var gate: StationaryGate? = null
    var cancelFirstFix: (() -> Unit)? = null
  }

  /**
   * How old a cached fix may be to open a watch: `minUpdateAgeMs` when set,
   * else twice the interval, at least 10 s.
   */
  private fun firstFixMaxAgeMs(options: WatchOptions): Long =
    if (options.minUpdateAgeMs > 0) {
      options.minUpdateAgeMs.toLong()
    } else {
      maxOf(options.intervalMs.toLong() * 2, 10_000L)
    }
  private val settingsRequestCodes = AtomicInteger(42_000)

  @Volatile
  private var appContext: Context? = null

  fun context(): Context {
    appContext?.let { return it }
    val fromNitro = NitroModules.applicationContext?.applicationContext
      ?: throw LocationException("E_LOCATION_ERROR", "React Native context is not ready")
    appContext = fromNitro
    return fromNitro
  }

  fun attach(context: Context) {
    if (appContext == null) appContext = context.applicationContext
  }

  fun locationManager(context: Context = context()): LocationManager =
    context.getSystemService(Context.LOCATION_SERVICE) as LocationManager

  fun playServicesAvailable(context: Context = context()): Boolean = try {
    GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context) == ConnectionResult.SUCCESS
  } catch (_: Throwable) {
    false
  }

  fun fused(context: Context = context()): FusedLocationProviderClient =
    LocationServices.getFusedLocationProviderClient(context)

  fun geofencing(context: Context = context()): GeofencingClient =
    LocationServices.getGeofencingClient(context)

  // ---------- Mapping ----------

  fun priority(priority: LocationPriority, accuracy: LocationAccuracy): Int = when (priority) {
    LocationPriority.HIGHACCURACY -> Priority.PRIORITY_HIGH_ACCURACY
    LocationPriority.BALANCED -> Priority.PRIORITY_BALANCED_POWER_ACCURACY
    LocationPriority.LOWPOWER -> Priority.PRIORITY_LOW_POWER
    LocationPriority.PASSIVE -> Priority.PRIORITY_PASSIVE
    LocationPriority.AUTO -> when (accuracy) {
      LocationAccuracy.BESTFORNAVIGATION, LocationAccuracy.BEST, LocationAccuracy.NEARESTTENMETERS ->
        Priority.PRIORITY_HIGH_ACCURACY
      LocationAccuracy.HUNDREDMETERS -> Priority.PRIORITY_BALANCED_POWER_ACCURACY
      LocationAccuracy.KILOMETER, LocationAccuracy.THREEKILOMETERS, LocationAccuracy.REDUCED ->
        Priority.PRIORITY_LOW_POWER
    }
  }

  private fun granularity(granularity: LocationGranularity, accuracy: LocationAccuracy): Int = when {
    accuracy == LocationAccuracy.REDUCED -> Granularity.GRANULARITY_COARSE
    granularity == LocationGranularity.FINE -> Granularity.GRANULARITY_FINE
    granularity == LocationGranularity.COARSE -> Granularity.GRANULARITY_COARSE
    else -> Granularity.GRANULARITY_PERMISSION_LEVEL
  }

  private fun quality(priority: Int): Int = when (priority) {
    Priority.PRIORITY_HIGH_ACCURACY -> LocationRequestCompat.QUALITY_HIGH_ACCURACY
    Priority.PRIORITY_BALANCED_POWER_ACCURACY -> LocationRequestCompat.QUALITY_BALANCED_POWER_ACCURACY
    else -> LocationRequestCompat.QUALITY_LOW_POWER
  }

  fun locationRequest(options: WatchOptions): LocationRequest {
    val priority = priority(options.priority, options.accuracy)
    val interval = options.intervalMs.toLong().coerceAtLeast(0)
    val builder = LocationRequest.Builder(priority, interval)
      .setGranularity(granularity(options.granularity, options.accuracy))
      .setWaitForAccurateLocation(options.waitForAccurateLocation)
    if (options.fastestIntervalMs > 0) builder.setMinUpdateIntervalMillis(options.fastestIntervalMs.toLong())
    // distanceFilter is applied by DistanceFilter, not setMinUpdateDistanceMeters
    // (the provider can withhold every fix from a device that does not move).
    if (options.maxUpdateDelayMs > 0) builder.setMaxUpdateDelayMillis(options.maxUpdateDelayMs.toLong())
    if (options.minUpdateAgeMs > 0) builder.setMaxUpdateAgeMillis(options.minUpdateAgeMs.toLong())
    // With a distance filter some fixes are dropped after the provider counted
    // them, so maxUpdates is enforced in watch() alone.
    if (options.maxUpdates > 0 && options.distanceFilter <= 0) builder.setMaxUpdates(options.maxUpdates.toInt())
    return builder.build()
  }

  /**
   * The request while `pauseWhenStationary` holds updates: passive (fixes
   * other apps already pay for, no GNSS / Wi-Fi scans of our own).
   */
  fun stationaryRequest(intervalMs: Long): LocationRequest =
    LocationRequest.Builder(Priority.PRIORITY_PASSIVE, intervalMs.coerceAtLeast(60_000L)).build()

  private fun compatRequest(options: WatchOptions): LocationRequestCompat {
    val builder = LocationRequestCompat.Builder(options.intervalMs.toLong().coerceAtLeast(0))
      .setQuality(quality(priority(options.priority, options.accuracy)))
    if (options.fastestIntervalMs > 0) builder.setMinUpdateIntervalMillis(options.fastestIntervalMs.toLong())
    if (options.maxUpdateDelayMs > 0) builder.setMaxUpdateDelayMillis(options.maxUpdateDelayMs.toLong())
    if (options.maxUpdates > 0 && options.distanceFilter <= 0) builder.setMaxUpdates(options.maxUpdates.toInt())
    return builder.build()
  }

  private fun bestProvider(manager: LocationManager, priority: Int): String? {
    val enabled = manager.getProviders(true)
    val order = when (priority) {
      Priority.PRIORITY_HIGH_ACCURACY -> listOf("fused", LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
      Priority.PRIORITY_PASSIVE -> listOf(LocationManager.PASSIVE_PROVIDER)
      else -> listOf("fused", LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER)
    }
    return order.firstOrNull { enabled.contains(it) } ?: enabled.firstOrNull()
  }

  /**
   * Whether Google Play services answers a request with this `provider`
   * option; throws when it was asked for by name and is not there.
   */
  fun usesPlayServices(context: Context, choice: LocationProviderChoice): Boolean = when (choice) {
    LocationProviderChoice.AUTO -> playServicesAvailable(context)
    LocationProviderChoice.PLAYSERVICES ->
      playServicesAvailable(context) ||
        throw LocationException("E_UNSUPPORTED", "provider 'playServices' needs Google Play services")
    else -> false
  }

  /** The enabled LocationManager provider for this `provider` option, or null. */
  fun platformProvider(manager: LocationManager, choice: LocationProviderChoice, priority: Int): String? {
    val name = when (choice) {
      LocationProviderChoice.FUSED -> "fused"
      LocationProviderChoice.GPS -> LocationManager.GPS_PROVIDER
      LocationProviderChoice.NETWORK -> LocationManager.NETWORK_PROVIDER
      LocationProviderChoice.PASSIVE -> LocationManager.PASSIVE_PROVIDER
      else -> return bestProvider(manager, priority)
    }
    return name.takeIf { runCatching { manager.isProviderEnabled(it) }.getOrDefault(false) }
  }

  private fun noProvider(choice: LocationProviderChoice) = LocationException(
    "E_LOCATION_UNAVAILABLE",
    when (choice) {
      LocationProviderChoice.FUSED, LocationProviderChoice.GPS, LocationProviderChoice.NETWORK, LocationProviderChoice.PASSIVE ->
        "The ${choice.name.lowercase()} provider is missing or turned off"
      else -> "No enabled location provider"
    }
  )

  private fun requireForeground(context: Context) {
    if (!LocationPermissions.servicesEnabled(context)) {
      throw LocationException("E_LOCATION_SERVICES_DISABLED", "Location services are turned off")
    }
    if (!LocationPermissions.hasForeground(context)) {
      throw LocationException("E_LOCATION_PERMISSION_DENIED", "Location permission has not been granted")
    }
  }

  // ---------- Positions ----------

  /**
   * How long a low-power or balanced fused request looks alone before the
   * fallback is asked as well: a third of its budget, between 1 s and 5 s.
   */
  private fun fallbackGraceMs(budgetMs: Long): Long = (budgetMs / 3).coerceIn(1_000L, 5_000L)

  /**
   * One fused `getCurrentLocation`. [onResult] or [onError] runs at most
   * once, on the engine thread; the returned function cancels the request.
   *
   * Low-power and balanced requests (Accuracy.Lowest / Low / Balanced,
   * reduced) do not turn on GNSS, and Play services holds such one-shot
   * requests back while the device lies still ("stationary throttling"):
   * low power only uses cell towers and Wi-Fi scans that were already made,
   * and even a balanced request may answer only at the end of its duration,
   * or not at all. On a Wi-Fi-only Galaxy A14 (no SIM) a Low request never
   * got a fix, and Balanced came back empty after 5, 15 and 30 s or just
   * before a 15 s timeout.
   *
   * So when such a request has no fix after [fallbackGraceMs] (or ends empty
   * sooner), the platform network provider is asked once as well: Wi-Fi /
   * cell positioning, never GNSS, and not subject to that throttling (it may
   * answer with a recent fix it already has, seen up to ~20 s old). The fused request
   * keeps running; the first fix wins. With coarse
   * granularity the fix must come from the fused provider (which coarsens
   * it), so a low-power request asks it again at balanced power instead and
   * a balanced one has no fallback.
   */
  private fun fusedCurrentLocation(
    context: Context,
    priority: Int,
    granularity: Int,
    maxUpdateAgeMs: Long,
    durationMs: Long,
    onResult: (android.location.Location?) -> Unit,
    onError: (Throwable) -> Unit
  ): () -> Unit {
    val settled = AtomicBoolean(false)
    val cancelled = AtomicBoolean(false)
    val tokens = CopyOnWriteArrayList<CancellationTokenSource>()
    val signals = CopyOnWriteArrayList<android.os.CancellationSignal>()
    val settle: (android.location.Location?, Throwable?) -> Unit = { location, error ->
      if (!cancelled.get() && settled.compareAndSet(false, true)) {
        if (error != null) onError(error) else onResult(location)
      }
    }
    val request: (Int, Long) -> Task<android.location.Location> = { p, duration ->
      val token = CancellationTokenSource()
      tokens.add(token)
      val built = CurrentLocationRequest.Builder()
        .setPriority(p)
        .setGranularity(granularity)
        .setMaxUpdateAgeMillis(maxUpdateAgeMs)
        .setDurationMillis(duration.coerceAtLeast(1_000L))
        .build()
      fused(context).getCurrentLocation(built, token.token)
    }
    val cancel: () -> Unit = {
      cancelled.set(true)
      tokens.forEach { it.cancel() }
      signals.forEach { it.cancel() }
    }

    val coarse = granularity == Granularity.GRANULARITY_COARSE
    val hasFallback = priority == Priority.PRIORITY_LOW_POWER ||
      (priority == Priority.PRIORITY_BALANCED_POWER_ACCURACY && !coarse)
    val graceMs = fallbackGraceMs(durationMs)
    if (!hasFallback || graceMs >= durationMs) {
      request(priority, durationMs)
        .addOnSuccessListener(executor) { settle(it, null) }
        .addOnFailureListener(executor) { settle(null, it) }
      return cancel
    }

    // Two attempts (the fused request and the fallback); null or the first
    // error once both came back empty.
    val pending = AtomicInteger(2)
    val firstError = AtomicReference<Throwable?>(null)
    val missed: (Throwable?) -> Unit = { error ->
      if (error != null) firstError.compareAndSet(null, error)
      if (pending.decrementAndGet() == 0) settle(null, firstError.get())
    }
    val fallbackStarted = AtomicBoolean(false)
    val startedAt = SystemClock.elapsedRealtime()
    val fallback: () -> Unit = fallback@{
      if (cancelled.get() || settled.get() || !fallbackStarted.compareAndSet(false, true)) return@fallback
      val manager = locationManager(context)
      val network = !coarse &&
        runCatching { manager.isProviderEnabled(LocationManager.NETWORK_PROVIDER) }.getOrDefault(false)
      val lowPower = priority == Priority.PRIORITY_LOW_POWER
      Log.d(
        TAG,
        "${if (lowPower) "low-power" else "balanced"} request has no fix after " +
          "${SystemClock.elapsedRealtime() - startedAt} ms; " +
          if (network) "asking the network provider" else if (lowPower) "asking fused at balanced power" else "no fallback"
      )
      if (network) {
        val signal = android.os.CancellationSignal()
        signals.add(signal)
        try {
          LocationManagerCompat.getCurrentLocation(manager, LocationManager.NETWORK_PROVIDER, signal, executor) { location ->
            Log.d(TAG, "network provider: ${if (location == null) "no fix" else "fix, ${ageMs(location).toLong()} ms old"} after ${SystemClock.elapsedRealtime() - startedAt} ms")
            if (location != null) settle(location, null) else missed(null)
          }
        } catch (error: Throwable) {
          missed(error)
        }
      } else if (lowPower) {
        val remaining = durationMs - (SystemClock.elapsedRealtime() - startedAt)
        request(Priority.PRIORITY_BALANCED_POWER_ACCURACY, remaining)
          .addOnSuccessListener(executor) { if (it != null) settle(it, null) else missed(null) }
          .addOnFailureListener(executor) { missed(it) }
      } else {
        missed(null)
      }
    }
    val timer = Runnable { fallback() }
    request(priority, durationMs)
      .addOnSuccessListener(executor) { location ->
        if (location != null) {
          settle(location, null)
        } else {
          fallback()
          missed(null)
        }
      }
      .addOnFailureListener(executor) { error ->
        fallback()
        missed(error)
      }
    handler.postDelayed(timer, graceMs)
    return {
      handler.removeCallbacks(timer)
      cancel()
    }
  }

  fun currentPosition(options: CurrentPositionOptions, resolve: (Location) -> Unit, reject: (Throwable) -> Unit) {
    val context = context()
    val playServices = try {
      requireForeground(context)
      usesPlayServices(context, options.provider)
    } catch (error: Throwable) {
      reject(error)
      return
    }
    val done = AtomicBoolean(false)
    val finish: (Location?, Throwable?) -> Unit = { location, error ->
      if (done.compareAndSet(false, true)) {
        when {
          location != null -> resolve(location)
          error != null -> reject(error)
          else -> reject(LocationException("E_LOCATION_UNAVAILABLE", "No location is available"))
        }
      }
    }
    val timeout = (if (options.timeoutMs > 0) options.timeoutMs else 30_000.0).toLong()
    val priority = priority(options.priority, options.accuracy)

    if (playServices) {
      val cancel = fusedCurrentLocation(
        context,
        priority = priority,
        granularity = granularity(options.granularity, options.accuracy),
        maxUpdateAgeMs = options.maximumAgeMs.toLong().coerceAtLeast(0),
        durationMs = (if (options.durationMs > 0) options.durationMs else options.timeoutMs).toLong().coerceAtLeast(1_000),
        onResult = { location -> finish(location?.let { LocationJson.location(it) }, null) },
        onError = { error -> finish(null, mapError(error)) }
      )
      handler.postDelayed({
        if (!done.get()) {
          cancel()
          finish(null, LocationException("E_LOCATION_TIMEOUT", "Timed out waiting for a location"))
        }
      }, timeout)
      return
    }

    // No Google Play services, or a platform provider was asked for.
    val manager = locationManager(context)
    val provider = platformProvider(manager, options.provider, priority)
    if (provider == null) {
      finish(null, noProvider(options.provider))
      return
    }
    if (options.maximumAgeMs > 0) {
      val anyProvider = options.provider == LocationProviderChoice.AUTO || options.provider == LocationProviderChoice.PLATFORM
      val cached = (if (anyProvider) manager.getProviders(true) else listOf(provider))
        .mapNotNull { manager.getLastKnownLocation(it) }
        .maxByOrNull { it.time }
      if (cached != null && ageMs(cached) <= options.maximumAgeMs) {
        finish(LocationJson.location(cached), null)
        return
      }
    }
    val signal = android.os.CancellationSignal()
    LocationManagerCompat.getCurrentLocation(manager, provider, signal, executor) { location ->
      finish(location?.let { LocationJson.location(it) }, null)
    }
    handler.postDelayed({
      if (!done.get()) {
        signal.cancel()
        finish(null, LocationException("E_LOCATION_TIMEOUT", "Timed out waiting for a location"))
      }
    }, timeout)
  }

  fun ageMs(location: android.location.Location): Double =
    (SystemClock.elapsedRealtimeNanos() - location.elapsedRealtimeNanos) / 1_000_000.0

  fun lastKnown(options: LastKnownPositionOptions, resolve: (Location?) -> Unit, reject: (Throwable) -> Unit) {
    val context = context()
    if (!LocationPermissions.hasForeground(context)) {
      resolve(null)
      return
    }
    val accept: (android.location.Location?) -> Unit = { location ->
      when {
        location == null -> resolve(null)
        options.maximumAgeMs > 0 && ageMs(location) > options.maximumAgeMs -> resolve(null)
        options.requiredAccuracy > 0 && (!location.hasAccuracy() || location.accuracy > options.requiredAccuracy) ->
          resolve(null)
        else -> resolve(LocationJson.location(location))
      }
    }
    if (playServicesAvailable(context)) {
      fused(context).lastLocation
        .addOnSuccessListener(executor) { accept(it) }
        .addOnFailureListener(executor) { reject(mapError(it)) }
    } else {
      val manager = locationManager(context)
      accept(manager.getProviders(true).mapNotNull { manager.getLastKnownLocation(it) }.maxByOrNull { it.time })
    }
  }

  fun watch(options: WatchOptions): Int {
    val id = watchIds.incrementAndGet()
    val context = context()
    val playServices = try {
      requireForeground(context)
      usesPlayServices(context, options.provider)
    } catch (error: Throwable) {
      handler.post {
        LocationEvents.emit("locationError", errorBody(error) + mapOf("watchId" to id))
      }
      return id
    }
    val batcher = LocationBatcher(options.batchSize, options.batchIntervalMs, options.batchDistance, handler) {
      LocationEvents.emitLocations(id, it)
    }
    val limit = options.maxUpdates.toInt()
    var delivered = 0
    val distance = DistanceFilter(options.distanceFilter)
    // Runs on the engine thread (the request executor).
    val accept: (List<android.location.Location>) -> Unit = accept@{ locations ->
      if (watches[id]?.gate?.paused == true) return@accept
      var accepted = distance.filter(locations)
      if (accepted.isEmpty()) return@accept
      if (limit > 0) {
        val remaining = limit - delivered
        if (remaining <= 0) return@accept
        accepted = accepted.take(remaining)
      }
      delivered += accepted.size
      batcher.add(accepted)
      if (limit > 0 && delivered >= limit) {
        batcher.flush()
        clearWatch(id)
      }
    }
    if (playServices) {
      val callback = object : LocationCallback() {
        override fun onLocationResult(result: LocationResult) = accept(result.locations)

        override fun onLocationAvailability(availability: LocationAvailability) {
          LocationEvents.emit(
            "locationAvailability",
            mapOf("watchId" to id, "available" to availability.isLocationAvailable)
          )
        }
      }
      val entry = WatchEntry(callback, batcher)
      watches[id] = entry
      fused(context).requestLocationUpdates(locationRequest(options), executor, callback)
        .addOnFailureListener(executor) { error ->
          watches.remove(id)
          LocationEvents.emit("locationError", errorBody(mapError(error)) + mapOf("watchId" to id))
        }
      // Prompt first fix: Play services throttles continuous requests on a
      // device lying still ("stationary throttling"), so a new watch could
      // wait 20 s+ for its first update while a one-shot request answers in
      // well under a second. The one-shot fix (a fresh enough cached fix, or a
      // new one at the same priority) opens the watch and counts as its first
      // delivery; it is dropped if the stream delivered first.
      entry.cancelFirstFix = fusedCurrentLocation(
        context,
        priority = priority(options.priority, options.accuracy),
        granularity = granularity(options.granularity, options.accuracy),
        maxUpdateAgeMs = firstFixMaxAgeMs(options),
        durationMs = 30_000L,
        onResult = { location ->
          if (location != null && delivered == 0 && watches[id] === entry) accept(listOf(location))
        },
        onError = {}
      )
      if (options.pauseWhenStationary) {
        val gate = StationaryGate(context, "watch-$id") { paused ->
          if (watches[id] !== entry) return@StationaryGate
          if (paused) {
            batcher.flush()
            fused(context).requestLocationUpdates(stationaryRequest(options.intervalMs.toLong()), executor, callback)
          } else {
            fused(context).requestLocationUpdates(locationRequest(options), executor, callback)
          }
          LocationEvents.emit(
            if (paused) "locationUpdatesPaused" else "locationUpdatesResumed",
            mapOf("watchId" to id, "source" to "motion")
          )
        }
        entry.gate = gate
        gate.start()
      }
    } else {
      val manager = locationManager(context)
      val provider = platformProvider(manager, options.provider, priority(options.priority, options.accuracy))
      if (provider == null) {
        // Posted, so the caller knows the watch id by then.
        handler.post {
          LocationEvents.emit("locationError", errorBody(noProvider(options.provider)) + mapOf("watchId" to id))
        }
        return id
      }
      val listener = object : LocationListenerCompat {
        override fun onLocationChanged(location: android.location.Location) = accept(listOf(location))

        override fun onLocationChanged(locations: MutableList<android.location.Location>) = accept(locations)

        override fun onProviderDisabled(provider: String) {
          LocationEvents.emit("locationAvailability", mapOf("watchId" to id, "available" to false))
        }

        override fun onProviderEnabled(provider: String) {
          LocationEvents.emit("locationAvailability", mapOf("watchId" to id, "available" to true))
        }
      }
      val entry = WatchEntry(listener, batcher)
      watches[id] = entry
      LocationManagerCompat.requestLocationUpdates(manager, provider, compatRequest(options), executor, listener)
      // Prompt first fix, as on the fused path.
      val cached = try {
        manager.getLastKnownLocation(provider)
      } catch (_: Throwable) {
        null
      }
      if (cached != null && ageMs(cached) <= firstFixMaxAgeMs(options)) {
        handler.post { if (delivered == 0 && watches[id] === entry) accept(listOf(cached)) }
      } else {
        val signal = android.os.CancellationSignal()
        entry.cancelFirstFix = { signal.cancel() }
        LocationManagerCompat.getCurrentLocation(manager, provider, signal, executor) { location ->
          if (location != null && delivered == 0 && watches[id] === entry) accept(listOf(location))
        }
      }
    }
    return id
  }

  fun clearWatch(id: Int) {
    val entry = watches.remove(id) ?: return
    val context = context()
    entry.cancelFirstFix?.invoke()
    entry.gate?.stop()
    entry.batcher.discard()
    when (val callback = entry.callback) {
      is LocationCallback -> fused(context).removeLocationUpdates(callback)
      is LocationListenerCompat -> LocationManagerCompat.removeUpdates(locationManager(context), callback)
    }
  }

  /**
   * Hands buffered fixes to JavaScript: asks the Fused Location Provider to
   * deliver its `maxUpdateDelayMs` batches, then empties our own batchers.
   */
  fun flushLocations(resolve: () -> Unit) {
    val context = context()
    val flushOwn = {
      watches.values.forEach { it.batcher.flush() }
      MunimLocationService.current?.flush()
      resolve()
    }
    if (!playServicesAvailable(context)) {
      handler.post(flushOwn)
      return
    }
    // Batched fixes reach the callbacks on the engine thread first.
    fused(context).flushLocations().addOnCompleteListener(executor) { handler.post(flushOwn) }
  }

  fun clearAllWatches() {
    watches.keys.toList().forEach { clearWatch(it) }
  }

  // ---------- Providers and settings ----------

  fun providerStatus(context: Context = context()): ProviderStatus {
    val manager = locationManager(context)
    val providers = try {
      manager.allProviders
    } catch (_: Throwable) {
      emptyList()
    }
    fun enabled(name: String) = try {
      providers.contains(name) && manager.isProviderEnabled(name)
    } catch (_: Throwable) {
      false
    }
    return ProviderStatus(
      locationServicesEnabled = LocationManagerCompat.isLocationEnabled(manager),
      gpsEnabled = enabled(LocationManager.GPS_PROVIDER),
      networkEnabled = enabled(LocationManager.NETWORK_PROVIDER),
      passiveEnabled = enabled(LocationManager.PASSIVE_PROVIDER),
      fusedEnabled = enabled("fused") || playServicesAvailable(context),
      airplaneModeOn = Settings.Global.getInt(context.contentResolver, Settings.Global.AIRPLANE_MODE_ON, 0) == 1,
      providers = providers.toTypedArray()
    )
  }

  /** Every LocationManager provider with its static properties. */
  fun providerDetails(context: Context = context()): Array<ProviderDetails> {
    val manager = locationManager(context)
    return manager.allProviders.map { name ->
      val enabled = runCatching { manager.isProviderEnabled(name) }.getOrDefault(false)
      if (Build.VERSION.SDK_INT >= 31) {
        val properties = runCatching { manager.getProviderProperties(name) }.getOrNull()
        ProviderDetails(
          name = name,
          enabled = enabled,
          accuracy = when (properties?.accuracy) {
            android.location.provider.ProviderProperties.ACCURACY_FINE -> ProviderAccuracy.FINE
            android.location.provider.ProviderProperties.ACCURACY_COARSE -> ProviderAccuracy.COARSE
            else -> ProviderAccuracy.UNKNOWN
          },
          powerUsage = when (properties?.powerUsage) {
            android.location.provider.ProviderProperties.POWER_USAGE_LOW -> ProviderPowerUsage.LOW
            android.location.provider.ProviderProperties.POWER_USAGE_MEDIUM -> ProviderPowerUsage.MEDIUM
            android.location.provider.ProviderProperties.POWER_USAGE_HIGH -> ProviderPowerUsage.HIGH
            else -> ProviderPowerUsage.UNKNOWN
          },
          supportsAltitude = properties?.hasAltitudeSupport() ?: false,
          supportsSpeed = properties?.hasSpeedSupport() ?: false,
          supportsBearing = properties?.hasBearingSupport() ?: false,
          requiresSatellite = properties?.hasSatelliteRequirement() ?: false,
          requiresNetwork = properties?.hasNetworkRequirement() ?: false,
          requiresCell = properties?.hasCellRequirement() ?: false,
          hasMonetaryCost = properties?.hasMonetaryCost() ?: false
        )
      } else {
        // LocationProvider throws for some providers without fine location.
        @Suppress("DEPRECATION")
        val provider = runCatching { manager.getProvider(name) }.getOrNull()
        @Suppress("DEPRECATION")
        ProviderDetails(
          name = name,
          enabled = enabled,
          accuracy = when (provider?.accuracy) {
            android.location.Criteria.ACCURACY_FINE -> ProviderAccuracy.FINE
            android.location.Criteria.ACCURACY_COARSE -> ProviderAccuracy.COARSE
            else -> ProviderAccuracy.UNKNOWN
          },
          powerUsage = when (provider?.powerRequirement) {
            android.location.Criteria.POWER_LOW -> ProviderPowerUsage.LOW
            android.location.Criteria.POWER_MEDIUM -> ProviderPowerUsage.MEDIUM
            android.location.Criteria.POWER_HIGH -> ProviderPowerUsage.HIGH
            else -> ProviderPowerUsage.UNKNOWN
          },
          supportsAltitude = provider?.supportsAltitude() ?: false,
          supportsSpeed = provider?.supportsSpeed() ?: false,
          supportsBearing = provider?.supportsBearing() ?: false,
          requiresSatellite = provider?.requiresSatellite() ?: false,
          requiresNetwork = provider?.requiresNetwork() ?: false,
          requiresCell = provider?.requiresCell() ?: false,
          hasMonetaryCost = provider?.hasMonetaryCost() ?: false
        )
      }
    }.toTypedArray()
  }

  private fun settingsRequest(priority: LocationPriority, needBle: Boolean): LocationSettingsRequest {
    val request = LocationRequest.Builder(priority(priority, LocationAccuracy.BEST), 10_000).build()
    return LocationSettingsRequest.Builder()
      .addLocationRequest(request)
      .setNeedBle(needBle)
      .setAlwaysShow(true)
      .build()
  }

  private fun fallbackSettings(context: Context, satisfied: Boolean, resolvable: Boolean, code: Int, message: String): LocationSettingsResult {
    val status = providerStatus(context)
    return LocationSettingsResult(
      satisfied = satisfied,
      resolvable = resolvable,
      locationPresent = status.providers.isNotEmpty(),
      locationUsable = status.locationServicesEnabled,
      gpsPresent = status.providers.contains(LocationManager.GPS_PROVIDER),
      gpsUsable = status.gpsEnabled,
      networkLocationPresent = status.providers.contains(LocationManager.NETWORK_PROVIDER),
      networkLocationUsable = status.networkEnabled,
      blePresent = context.packageManager.hasSystemFeature("android.hardware.bluetooth_le"),
      bleUsable = false,
      statusCode = code.toDouble(),
      message = message
    )
  }

  fun checkSettings(priority: LocationPriority, needBle: Boolean, resolve: (LocationSettingsResult) -> Unit) {
    val context = context()
    if (!playServicesAvailable(context)) {
      val enabled = LocationPermissions.servicesEnabled(context)
      resolve(fallbackSettings(context, enabled, false, if (enabled) 0 else 6, if (enabled) "" else "Location services are turned off"))
      return
    }
    LocationServices.getSettingsClient(context).checkLocationSettings(settingsRequest(priority, needBle))
      .addOnSuccessListener(executor) { response ->
        val states = response.locationSettingsStates
        resolve(
          LocationSettingsResult(
            satisfied = true,
            resolvable = false,
            locationPresent = states?.isLocationPresent ?: true,
            locationUsable = states?.isLocationUsable ?: true,
            gpsPresent = states?.isGpsPresent ?: false,
            gpsUsable = states?.isGpsUsable ?: false,
            networkLocationPresent = states?.isNetworkLocationPresent ?: false,
            networkLocationUsable = states?.isNetworkLocationUsable ?: false,
            blePresent = states?.isBlePresent ?: false,
            bleUsable = states?.isBleUsable ?: false,
            statusCode = 0.0,
            message = ""
          )
        )
      }
      .addOnFailureListener(executor) { error ->
        val code = (error as? ApiException)?.statusCode ?: CommonStatusCodes.ERROR
        resolve(
          fallbackSettings(
            context,
            satisfied = false,
            resolvable = error is ResolvableApiException,
            code = code,
            message = error.message ?: "Location settings are not satisfied"
          )
        )
      }
  }

  fun resolveSettings(priority: LocationPriority, needBle: Boolean, resolve: (Boolean) -> Unit, reject: (Throwable) -> Unit) {
    val context = context()
    if (!playServicesAvailable(context)) {
      resolve(LocationPermissions.servicesEnabled(context))
      return
    }
    LocationServices.getSettingsClient(context).checkLocationSettings(settingsRequest(priority, needBle))
      .addOnSuccessListener(executor) { resolve(true) }
      .addOnFailureListener(executor) { error ->
        if (error !is ResolvableApiException) {
          val code = (error as? ApiException)?.statusCode
          if (code == LocationSettingsStatusCodes.SETTINGS_CHANGE_UNAVAILABLE) {
            resolve(false)
          } else {
            reject(LocationException("E_LOCATION_SETTINGS", error.message ?: "Location settings check failed"))
          }
          return@addOnFailureListener
        }
        val reactContext = NitroModules.applicationContext
        val activity = reactContext?.currentActivity
        if (reactContext == null || activity == null) {
          reject(LocationException("E_NO_ACTIVITY", "The settings dialog needs a foreground activity"))
          return@addOnFailureListener
        }
        val settingsCode = settingsRequestCodes.incrementAndGet()
        val listener = object : BaseActivityEventListener() {
          override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            if (requestCode != settingsCode) return
            reactContext.removeActivityEventListener(this)
            val satisfied = resultCode == Activity.RESULT_OK
            LocationEvents.emit("locationSettingsResolved", mapOf("satisfied" to satisfied))
            resolve(satisfied)
          }
        }
        reactContext.addActivityEventListener(listener)
        mainHandler.post {
          try {
            error.startResolutionForResult(activity, settingsCode)
          } catch (failure: Throwable) {
            reactContext.removeActivityEventListener(listener)
            reject(LocationException("E_LOCATION_SETTINGS", failure.message ?: "Unable to show the settings dialog"))
          }
        }
      }
  }

  fun isLocationAvailable(resolve: (Boolean) -> Unit) {
    val context = context()
    if (!LocationPermissions.servicesEnabled(context) || !LocationPermissions.hasForeground(context)) {
      resolve(false)
      return
    }
    if (!playServicesAvailable(context)) {
      resolve(locationManager(context).getProviders(true).isNotEmpty())
      return
    }
    fused(context).locationAvailability
      .addOnSuccessListener(executor) { resolve(it.isLocationAvailable) }
      .addOnFailureListener(executor) { resolve(false) }
  }

  // ---------- Background (foreground service or PendingIntent) ----------

  fun pendingIntent(context: Context, action: String, requestCode: Int): PendingIntent {
    val intent = Intent(context, MunimLocationReceiver::class.java).setAction(action)
    var flags = PendingIntent.FLAG_UPDATE_CURRENT
    if (Build.VERSION.SDK_INT >= 31) flags = flags or PendingIntent.FLAG_MUTABLE
    return PendingIntent.getBroadcast(context, requestCode, intent, flags)
  }

  fun backgroundOptionsJson(options: WatchOptions, android: AndroidBackgroundOptions): JSONObject = JSONObject()
    .put("accuracy", options.accuracy.name)
    .put("priority", options.priority.name)
    .put("granularity", options.granularity.name)
    .put("distanceFilter", options.distanceFilter)
    .put("intervalMs", options.intervalMs)
    .put("fastestIntervalMs", options.fastestIntervalMs)
    .put("maxUpdateDelayMs", options.maxUpdateDelayMs)
    .put("minUpdateAgeMs", options.minUpdateAgeMs)
    .put("waitForAccurateLocation", options.waitForAccurateLocation)
    .put("mode", android.mode.name)
    .put("notificationTitle", android.notificationTitle)
    .put("notificationText", android.notificationText)
    .put("notificationChannelId", android.notificationChannelId)
    .put("notificationChannelName", android.notificationChannelName)
    .put("notificationIconResourceName", android.notificationIconResourceName)
    .put("notificationColor", android.notificationColor)
    .put("restartOnBoot", android.restartOnBoot)
    .put("stopOnTaskRemoved", android.stopOnTaskRemoved)
    .put("batchSize", options.batchSize)
    .put("batchIntervalMs", options.batchIntervalMs)
    .put("batchDistance", options.batchDistance)
    .put("provider", options.provider.name)
    .put("pauseWhenStationary", options.pauseWhenStationary)

  fun backgroundRequest(json: JSONObject): LocationRequest {
    val accuracy = runCatching { LocationAccuracy.valueOf(json.optString("accuracy")) }.getOrDefault(LocationAccuracy.BEST)
    val priority = runCatching { LocationPriority.valueOf(json.optString("priority")) }.getOrDefault(LocationPriority.AUTO)
    val granularity = runCatching { LocationGranularity.valueOf(json.optString("granularity")) }
      .getOrDefault(LocationGranularity.PERMISSIONLEVEL)
    val builder = LocationRequest.Builder(priority(priority, accuracy), json.optDouble("intervalMs", 10_000.0).toLong())
      .setGranularity(granularity(granularity, accuracy))
      .setWaitForAccurateLocation(json.optBoolean("waitForAccurateLocation", false))
    json.optDouble("fastestIntervalMs", 0.0).takeIf { it > 0 }?.let { builder.setMinUpdateIntervalMillis(it.toLong()) }
    json.optDouble("maxUpdateDelayMs", 0.0).takeIf { it > 0 }?.let { builder.setMaxUpdateDelayMillis(it.toLong()) }
    json.optDouble("minUpdateAgeMs", 0.0).takeIf { it > 0 }?.let { builder.setMaxUpdateAgeMillis(it.toLong()) }
    return builder.build()
  }

  fun backgroundProvider(json: JSONObject): LocationProviderChoice =
    runCatching { LocationProviderChoice.valueOf(json.optString("provider")) }.getOrDefault(LocationProviderChoice.AUTO)

  /** The LocationManager provider and request for background updates without the fused provider. */
  fun backgroundPlatformRequest(context: Context, json: JSONObject): Pair<String, LocationRequestCompat>? {
    val accuracy = runCatching { LocationAccuracy.valueOf(json.optString("accuracy")) }.getOrDefault(LocationAccuracy.BEST)
    val choice = runCatching { LocationPriority.valueOf(json.optString("priority")) }.getOrDefault(LocationPriority.AUTO)
    val priority = priority(choice, accuracy)
    val provider = platformProvider(locationManager(context), backgroundProvider(json), priority) ?: return null
    val builder = LocationRequestCompat.Builder(json.optDouble("intervalMs", 10_000.0).toLong().coerceAtLeast(0))
      .setQuality(quality(priority))
    json.optDouble("fastestIntervalMs", 0.0).takeIf { it > 0 }?.let { builder.setMinUpdateIntervalMillis(it.toLong()) }
    json.optDouble("maxUpdateDelayMs", 0.0).takeIf { it > 0 }?.let { builder.setMaxUpdateDelayMillis(it.toLong()) }
    return provider to builder.build()
  }

  fun startBackground(options: WatchOptions, android: AndroidBackgroundOptions) {
    val context = context()
    requireForeground(context)
    val playServices = usesPlayServices(context, options.provider)
    val json = backgroundOptionsJson(options, android)
    if (android.mode == AndroidBackgroundMode.FOREGROUNDSERVICE) {
      if (Build.VERSION.SDK_INT >= 34 &&
        !LocationPermissions.declaredInManifest(context, Manifest.permission.FOREGROUND_SERVICE_LOCATION)
      ) {
        throw LocationException(
          "E_FOREGROUND_SERVICE",
          "Declare android.permission.FOREGROUND_SERVICE_LOCATION (the Expo config plugin adds it with isAndroidForegroundServiceEnabled)"
        )
      }
      if (!LocationPermissions.declaredInManifest(context, Manifest.permission.FOREGROUND_SERVICE)) {
        throw LocationException("E_FOREGROUND_SERVICE", "Declare android.permission.FOREGROUND_SERVICE")
      }
    } else if (!playServices) {
      throw LocationException("E_UNSUPPORTED", "PendingIntent delivery needs Google Play services (provider 'auto' or 'playServices')")
    }
    stopBackgroundInternal(context, persist = false)
    LocationStore.setString(context, LocationStore.BACKGROUND_OPTIONS, json.toString())
    LocationStore.setBoolean(context, LocationStore.BACKGROUND_RUNNING, true)
    LocationStore.setBoolean(context, LocationStore.BACKGROUND_PAUSED, false)
    LocationStore.setString(context, LocationStore.BACKGROUND_LAST_DELIVERED, null)
    resumeBackground(context, fromBoot = false)
  }

  /**
   * `pauseWhenStationary` for PendingIntent background updates (the
   * foreground service runs its own gate). Called for every transition,
   * also in a process started only to deliver it.
   */
  fun onBackgroundMotion(context: Context, activity: com.margelo.nitro.munimlocation.MotionActivity) {
    if (!LocationStore.getBoolean(context, LocationStore.BACKGROUND_RUNNING)) return
    val json = LocationStore.backgroundOptions(context) ?: return
    if (!json.optBoolean("pauseWhenStationary", false)) return
    if (json.optString("mode") != AndroidBackgroundMode.PENDINGINTENT.name) return
    if (!playServicesAvailable(context)) return
    val paused = LocationStore.getBoolean(context, LocationStore.BACKGROUND_PAUSED)
    val next = LocationMotion.nextPaused(paused, activity)
    if (next == paused) return
    LocationStore.setBoolean(context, LocationStore.BACKGROUND_PAUSED, next)
    val request = if (next) {
      stationaryRequest(json.optDouble("intervalMs", 10_000.0).toLong())
    } else {
      backgroundRequest(json)
    }
    fused(context).requestLocationUpdates(request, pendingIntent(context, ACTION_LOCATION, 1))
    LocationEvents.deliverBackground(
      context,
      if (next) "locationUpdatesPaused" else "locationUpdatesResumed",
      mapOf("source" to "motion")
    )
  }

  /** Starts background delivery from persisted options. */
  fun resumeBackground(context: Context, fromBoot: Boolean) {
    val json = LocationStore.backgroundOptions(context) ?: return
    val mode = runCatching { AndroidBackgroundMode.valueOf(json.optString("mode")) }
      .getOrDefault(AndroidBackgroundMode.FOREGROUNDSERVICE)
    if (mode == AndroidBackgroundMode.FOREGROUNDSERVICE) {
      try {
        ContextCompat.startForegroundService(context, Intent(context, MunimLocationService::class.java))
        return
      } catch (error: Throwable) {
        if (!fromBoot) throw LocationException("E_FOREGROUND_SERVICE", error.message ?: "Unable to start the foreground service")
        Log.w(TAG, "Foreground service refused after boot; using PendingIntent delivery", error)
      }
    }
    if (playServicesAvailable(context)) {
      fused(context).requestLocationUpdates(backgroundRequest(json), pendingIntent(context, ACTION_LOCATION, 1))
      // PendingIntent mode has no in-process observer; keep transitions coming.
      if (json.optBoolean("pauseWhenStationary", false)) LocationMotion.ensureRegistered(context)
    }
  }

  fun stopBackground() {
    stopBackgroundInternal(context(), persist = true)
  }

  private fun stopBackgroundInternal(context: Context, persist: Boolean) {
    if (persist) LocationStore.setBoolean(context, LocationStore.BACKGROUND_RUNNING, false)
    LocationStore.setBoolean(context, LocationStore.BACKGROUND_PAUSED, false)
    // Hand the service's buffered fixes over before it stops.
    MunimLocationService.current?.flush()
    try {
      context.stopService(Intent(context, MunimLocationService::class.java))
    } catch (_: Throwable) {
    }
    if (playServicesAvailable(context)) {
      fused(context).removeLocationUpdates(pendingIntent(context, ACTION_LOCATION, 1))
    }
    if (persist) LocationMotion.releaseIfUnused(context)
  }

  fun startSignificantChanges(context: Context = context()) {
    if (!LocationPermissions.hasForeground(context)) {
      throw LocationException("E_LOCATION_PERMISSION_DENIED", "Location permission has not been granted")
    }
    LocationStore.setBoolean(context, LocationStore.SIGNIFICANT_RUNNING, true)
    val request = LocationRequest.Builder(Priority.PRIORITY_LOW_POWER, 5 * 60_000L)
      .setMinUpdateDistanceMeters(500f)
      .setMinUpdateIntervalMillis(60_000L)
      .build()
    if (playServicesAvailable(context)) {
      fused(context).requestLocationUpdates(request, pendingIntent(context, ACTION_SIGNIFICANT, 2))
    } else {
      val manager = locationManager(context)
      val provider = if (manager.allProviders.contains(LocationManager.PASSIVE_PROVIDER)) {
        LocationManager.PASSIVE_PROVIDER
      } else {
        LocationManager.NETWORK_PROVIDER
      }
      manager.requestLocationUpdates(provider, 5 * 60_000L, 500f, pendingIntent(context, ACTION_SIGNIFICANT, 2))
    }
  }

  fun stopSignificantChanges() {
    val context = context()
    LocationStore.setBoolean(context, LocationStore.SIGNIFICANT_RUNNING, false)
    val intent = pendingIntent(context, ACTION_SIGNIFICANT, 2)
    if (playServicesAvailable(context)) fused(context).removeLocationUpdates(intent)
    try {
      locationManager(context).removeUpdates(intent)
    } catch (_: Throwable) {
    }
  }

  // ---------- Geofences ----------

  private fun geofencePendingIntent(context: Context) = pendingIntent(context, ACTION_GEOFENCE, 3)

  private fun buildGeofence(region: GeofenceRegion): Geofence {
    var transitions = 0
    if (region.notifyOnEntry || region.notifyOnStartIfInside) transitions = transitions or Geofence.GEOFENCE_TRANSITION_ENTER
    if (region.notifyOnExit) transitions = transitions or Geofence.GEOFENCE_TRANSITION_EXIT
    if (region.notifyOnDwell) transitions = transitions or Geofence.GEOFENCE_TRANSITION_DWELL
    if (transitions == 0) transitions = Geofence.GEOFENCE_TRANSITION_ENTER or Geofence.GEOFENCE_TRANSITION_EXIT
    return Geofence.Builder()
      .setRequestId(region.identifier)
      .setCircularRegion(region.latitude, region.longitude, region.radius.toFloat())
      .setTransitionTypes(transitions)
      .setNotificationResponsiveness(region.notificationResponsivenessMs.toInt().coerceAtLeast(0))
      .setLoiteringDelay(region.loiteringDelayMs.toInt().coerceAtLeast(0))
      .setExpirationDuration(if (region.expirationMs > 0) region.expirationMs.toLong() else Geofence.NEVER_EXPIRE)
      .build()
  }

  private fun geofencingRequest(region: GeofenceRegion): GeofencingRequest {
    var initial = 0
    if (region.notifyOnStartIfInside) initial = initial or GeofencingRequest.INITIAL_TRIGGER_ENTER
    if (region.notifyOnStartIfInside && region.notifyOnDwell) initial = initial or GeofencingRequest.INITIAL_TRIGGER_DWELL
    return GeofencingRequest.Builder()
      .setInitialTrigger(initial)
      .addGeofence(buildGeofence(region))
      .build()
  }

  fun addGeofence(region: GeofenceRegion, resolve: () -> Unit, reject: (Throwable) -> Unit) {
    val context = context()
    if (!playServicesAvailable(context)) {
      reject(LocationException("E_UNSUPPORTED", "Geofencing needs Google Play services"))
      return
    }
    if (!LocationPermissions.hasFine(context)) {
      reject(LocationException("E_LOCATION_PERMISSION_DENIED", "Geofencing needs ACCESS_FINE_LOCATION"))
      return
    }
    if (Build.VERSION.SDK_INT >= 29 && !LocationPermissions.hasBackground(context)) {
      reject(LocationException("E_LOCATION_PERMISSION_DENIED", "Geofencing on Android 10+ needs ACCESS_BACKGROUND_LOCATION"))
      return
    }
    val stored = LocationStore.geofences(context)
    if (!stored.has(region.identifier) && stored.length() >= MAX_GEOFENCES) {
      reject(LocationException("E_GEOFENCE_LIMIT", "Android monitors at most $MAX_GEOFENCES geofences per app"))
      return
    }
    geofencing(context).addGeofences(geofencingRequest(region), geofencePendingIntent(context))
      .addOnSuccessListener(executor) {
        val geofences = LocationStore.geofences(context)
        val json = LocationJson.geofenceJson(region)
        if (region.expirationMs > 0) json.put("expiresAt", System.currentTimeMillis() + region.expirationMs)
        geofences.put(region.identifier, json)
        LocationStore.saveGeofences(context, geofences)
        LocationStore.setGeofenceState(context, region.identifier, null)
        resolve()
      }
      .addOnFailureListener(executor) { reject(mapError(it, geofence = true)) }
  }

  /** Re-registers stored geofences (after reboot or Play services data reset). */
  fun restoreGeofences(context: Context) {
    if (!playServicesAvailable(context) || !LocationPermissions.hasFine(context)) return
    val stored = LocationStore.geofences(context)
    val now = System.currentTimeMillis()
    val keys = stored.keys().asSequence().toList()
    for (key in keys) {
      val json = stored.optJSONObject(key) ?: continue
      val expiresAt = json.optDouble("expiresAt", 0.0)
      if (expiresAt > 0 && expiresAt <= now) {
        stored.remove(key)
        continue
      }
      var region = LocationJson.geofence(json)
      if (expiresAt > 0) region = region.copy(expirationMs = expiresAt - now)
      geofencing(context).addGeofences(geofencingRequest(region), geofencePendingIntent(context))
    }
    LocationStore.saveGeofences(context, stored)
  }

  fun removeGeofence(identifier: String, resolve: () -> Unit) {
    val context = context()
    val stored = LocationStore.geofences(context)
    stored.remove(identifier)
    LocationStore.saveGeofences(context, stored)
    LocationStore.setGeofenceState(context, identifier, null)
    if (!playServicesAvailable(context)) {
      resolve()
      return
    }
    geofencing(context).removeGeofences(listOf(identifier))
      .addOnCompleteListener(executor) { resolve() }
  }

  fun removeAllGeofences(resolve: () -> Unit) {
    val context = context()
    LocationStore.saveGeofences(context, JSONObject())
    LocationStore.setString(context, "geofence.states", null)
    if (!playServicesAvailable(context)) {
      resolve()
      return
    }
    geofencing(context).removeGeofences(geofencePendingIntent(context))
      .addOnCompleteListener(executor) { resolve() }
  }

  fun monitoredGeofences(): Array<GeofenceRegion> {
    val context = context()
    val stored = LocationStore.geofences(context)
    val now = System.currentTimeMillis()
    return stored.keys().asSequence()
      .mapNotNull { stored.optJSONObject(it) }
      .filter { json -> json.optDouble("expiresAt", 0.0).let { it <= 0 || it > now } }
      .map { LocationJson.geofence(it) }
      .sortedBy { it.identifier }
      .toList()
      .toTypedArray()
  }

  fun geofenceState(identifier: String, resolve: (GeofenceState) -> Unit) {
    val context = context()
    val json = LocationStore.geofences(context).optJSONObject(identifier)
    if (json == null) {
      resolve(GeofenceState.UNKNOWN)
      return
    }
    when (LocationStore.geofenceStates(context).optString(identifier)) {
      "inside" -> return resolve(GeofenceState.INSIDE)
      "outside" -> return resolve(GeofenceState.OUTSIDE)
    }
    // No transition seen yet: compare the last known fix with the circle.
    lastKnown(
      LastKnownPositionOptions(maximumAgeMs = 10 * 60_000.0, requiredAccuracy = 0.0),
      { location ->
        if (location == null) {
          resolve(GeofenceState.UNKNOWN)
        } else {
          val results = FloatArray(1)
          android.location.Location.distanceBetween(
            location.latitude, location.longitude,
            json.getDouble("latitude"), json.getDouble("longitude"), results
          )
          resolve(if (results[0] <= json.getDouble("radius")) GeofenceState.INSIDE else GeofenceState.OUTSIDE)
        }
      },
      { resolve(GeofenceState.UNKNOWN) }
    )
  }

  // ---------- Mock locations ----------

  fun setMockEnabled(enabled: Boolean, resolve: (Boolean) -> Unit, reject: (Throwable) -> Unit) {
    val context = context()
    val manager = locationManager(context)
    try {
      if (enabled) {
        try {
          manager.removeTestProvider(LocationManager.GPS_PROVIDER)
        } catch (_: Throwable) {
        }
        @Suppress("DEPRECATION")
        manager.addTestProvider(
          LocationManager.GPS_PROVIDER,
          false, true, false, false, true, true, true,
          android.location.Criteria.POWER_LOW,
          android.location.Criteria.ACCURACY_FINE
        )
        manager.setTestProviderEnabled(LocationManager.GPS_PROVIDER, true)
      } else {
        try {
          manager.removeTestProvider(LocationManager.GPS_PROVIDER)
        } catch (_: Throwable) {
        }
      }
    } catch (error: SecurityException) {
      reject(
        LocationException(
          "E_MOCK_LOCATION",
          "Select this app as the mock location app in Developer options (or adb shell appops set ${context.packageName} android:mock_location allow)"
        )
      )
      return
    } catch (error: Throwable) {
      reject(LocationException("E_MOCK_LOCATION", error.message ?: "Unable to change the test provider"))
      return
    }
    if (!playServicesAvailable(context)) {
      resolve(enabled)
      return
    }
    fused(context).setMockMode(enabled)
      .addOnSuccessListener(executor) { resolve(enabled) }
      .addOnFailureListener(executor) { error ->
        reject(LocationException("E_MOCK_LOCATION", error.message ?: "Fused mock mode refused"))
      }
  }

  fun setMock(mock: MockLocation, resolve: () -> Unit, reject: (Throwable) -> Unit) {
    val context = context()
    val location = android.location.Location(LocationManager.GPS_PROVIDER).apply {
      latitude = mock.latitude
      longitude = mock.longitude
      altitude = mock.altitude
      accuracy = mock.accuracy.toFloat()
      speed = mock.speed.toFloat()
      bearing = mock.bearing.toFloat()
      time = System.currentTimeMillis()
      elapsedRealtimeNanos = SystemClock.elapsedRealtimeNanos()
      if (Build.VERSION.SDK_INT >= 26) {
        verticalAccuracyMeters = mock.accuracy.toFloat()
        speedAccuracyMetersPerSecond = 0.5f
        bearingAccuracyDegrees = 1f
      }
    }
    try {
      locationManager(context).setTestProviderLocation(LocationManager.GPS_PROVIDER, location)
    } catch (error: Throwable) {
      if (!playServicesAvailable(context)) {
        reject(LocationException("E_MOCK_LOCATION", "Call setMockLocationEnabled(true) first: ${error.message}"))
        return
      }
    }
    if (!playServicesAvailable(context)) {
      resolve()
      return
    }
    fused(context).setMockLocation(location)
      .addOnSuccessListener(executor) { resolve() }
      .addOnFailureListener(executor) { error ->
        reject(LocationException("E_MOCK_LOCATION", error.message ?: "Fused mock location refused"))
      }
  }

  // ---------- Errors ----------

  fun mapError(error: Throwable, geofence: Boolean = false): Throwable {
    if (error is LocationException) return error
    if (error is SecurityException) {
      return LocationException("E_LOCATION_PERMISSION_DENIED", error.message ?: "Location permission has not been granted")
    }
    val status = (error as? ApiException)?.statusCode
    if (geofence && status != null) {
      val message = when (status) {
        1000 -> "Geofence service is not available (location turned off or Play services restricted)"
        1001 -> "Too many geofences (100 per app)"
        1002 -> "Too many PendingIntents"
        1004 -> "Insufficient location permission (fine + background required)"
        1005 -> "Too many geofence requests in a short time"
        else -> error.message ?: "Geofencing failed"
      }
      return LocationException(if (status == 1001) "E_GEOFENCE_LIMIT" else "E_GEOFENCE", "$message ($status)")
    }
    return LocationException("E_LOCATION_ERROR", error.message ?: error.toString())
  }

  fun errorBody(error: Throwable): Map<String, Any?> {
    val message = error.message ?: error.toString()
    val match = Regex("^(E_[A-Z_]+): (.*)$", RegexOption.DOT_MATCHES_ALL).find(message)
    return if (match != null) {
      mapOf("code" to match.groupValues[1], "message" to match.groupValues[2])
    } else {
      mapOf("code" to "E_LOCATION_ERROR", "message" to message)
    }
  }
}
