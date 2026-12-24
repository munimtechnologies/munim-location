package com.munimlocation

import android.content.Context
import android.location.altitude.AltitudeConverter
import android.os.Build
import androidx.annotation.RequiresApi
import com.margelo.nitro.munimlocation.MslAltitude
import java.util.concurrent.Executors

/** WGS84 ellipsoidal altitude to mean sea level, with Android 14's AltitudeConverter. */
object LocationAltitude {
  val available: Boolean get() = Build.VERSION.SDK_INT >= 34

  // The converter reads geoid tiles from disk; keep that off the engine thread.
  private val executor by lazy {
    Executors.newSingleThreadExecutor { Thread(it, "MunimLocationAltitude").apply { isDaemon = true } }
  }

  @RequiresApi(34)
  private object Api34 {
    /** Shared: it caches the tiles it has read. */
    private val converter = AltitudeConverter()

    fun convert(context: Context, location: android.location.Location) =
      converter.addMslAltitudeToLocation(context, location)
  }

  fun toMsl(
    context: Context,
    latitude: Double,
    longitude: Double,
    ellipsoidalAltitude: Double,
    verticalAccuracy: Double,
    resolve: (MslAltitude) -> Unit,
    reject: (Throwable) -> Unit
  ) {
    if (Build.VERSION.SDK_INT < 34) {
      reject(LocationException("E_UNSUPPORTED", "Altitude conversion needs Android 14"))
      return
    }
    executor.execute {
      if (Build.VERSION.SDK_INT < 34) return@execute
      try {
        val location = android.location.Location("munim-location").apply {
          this.latitude = latitude
          this.longitude = longitude
          altitude = ellipsoidalAltitude
          if (verticalAccuracy >= 0) verticalAccuracyMeters = verticalAccuracy.toFloat()
        }
        Api34.convert(context, location)
        if (!location.hasMslAltitude()) {
          reject(LocationException("E_LOCATION_UNAVAILABLE", "Android has no geoid data for this place"))
          return@execute
        }
        resolve(
          MslAltitude(
            altitude = location.mslAltitudeMeters,
            accuracy = if (location.hasMslAltitudeAccuracy()) location.mslAltitudeAccuracyMeters.toDouble() else null
          )
        )
      } catch (error: Throwable) {
        reject(LocationException("E_LOCATION_UNAVAILABLE", error.message ?: "Altitude conversion failed"))
      }
    }
  }
}
