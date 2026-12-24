package com.munimlocation

import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.GnssAntennaInfo
import android.location.GnssCapabilities
import android.location.GnssMeasurement
import android.location.GnssMeasurementRequest
import android.location.GnssMeasurementsEvent
import android.location.GnssNavigationMessage
import android.location.GnssStatus
import android.location.LocationManager
import android.location.OnNmeaMessageListener
import androidx.core.location.LocationListenerCompat
import androidx.core.location.LocationManagerCompat
import androidx.core.location.LocationRequestCompat
import android.os.Build
import com.margelo.nitro.munimlocation.GnssCapability
import com.margelo.nitro.munimlocation.GnssInfo
import com.margelo.nitro.munimlocation.GnssOptions
import com.margelo.nitro.munimlocation.GnssSignalType

/** Android GNSS status, NMEA, and opt-in raw measurements / navigation messages. */
@SuppressLint("MissingPermission")
object LocationGnss {
  private var statusCallback: GnssStatus.Callback? = null
  private var nmeaListener: OnNmeaMessageListener? = null
  private var measurementsCallback: GnssMeasurementsEvent.Callback? = null
  private var navigationCallback: GnssNavigationMessage.Callback? = null
  private var antennaListener: Any? = null
  private var engineListener: LocationListenerCompat? = null

  fun hasGps(context: Context): Boolean =
    context.packageManager.hasSystemFeature(PackageManager.FEATURE_LOCATION_GPS)

  private fun constellation(type: Int): String = when (type) {
    GnssStatus.CONSTELLATION_GPS -> "gps"
    GnssStatus.CONSTELLATION_SBAS -> "sbas"
    GnssStatus.CONSTELLATION_GLONASS -> "glonass"
    GnssStatus.CONSTELLATION_QZSS -> "qzss"
    GnssStatus.CONSTELLATION_BEIDOU -> "beidou"
    GnssStatus.CONSTELLATION_GALILEO -> "galileo"
    GnssStatus.CONSTELLATION_IRNSS -> "irnss"
    else -> "unknown"
  }

  private inline fun capability(block: () -> Boolean): Boolean = try {
    block()
  } catch (_: Throwable) {
    false
  }

  /** Android 14+ capability flags that are not a boolean of their own in [GnssInfo]. */
  private fun capabilities(caps: GnssCapabilities): Array<GnssCapability> {
    if (Build.VERSION.SDK_INT < 34) return emptyArray()
    val supported = mutableListOf<GnssCapability>()
    fun add(name: GnssCapability, has: () -> Boolean) {
      if (capability(has)) supported.add(name)
    }
    add(GnssCapability.SCHEDULING) { caps.hasScheduling() }
    add(GnssCapability.MSB) { caps.hasMsb() }
    add(GnssCapability.MSA) { caps.hasMsa() }
    add(GnssCapability.SINGLESHOTFIX) { caps.hasSingleShotFix() }
    add(GnssCapability.ONDEMANDTIME) { caps.hasOnDemandTime() }
    add(GnssCapability.GEOFENCING) { caps.hasGeofencing() }
    add(GnssCapability.MEASUREMENTCORRELATIONVECTORS) { caps.hasMeasurementCorrelationVectors() }
    add(GnssCapability.MEASUREMENTCORRECTIONSFORDRIVING) { caps.hasMeasurementCorrectionsForDriving() }
    add(GnssCapability.MEASUREMENTCORRECTIONSLOSSATS) { caps.hasMeasurementCorrectionsLosSats() }
    add(GnssCapability.MEASUREMENTCORRECTIONSEXCESSPATHLENGTH) { caps.hasMeasurementCorrectionsExcessPathLength() }
    add(GnssCapability.MEASUREMENTCORRECTIONSREFLECTINGPLANE) { caps.hasMeasurementCorrectionsReflectingPlane() }
    add(GnssCapability.POWERTOTAL) { caps.hasPowerTotal() }
    add(GnssCapability.POWERSINGLEBANDTRACKING) { caps.hasPowerSinglebandTracking() }
    add(GnssCapability.POWERMULTIBANDTRACKING) { caps.hasPowerMultibandTracking() }
    add(GnssCapability.POWERSINGLEBANDACQUISITION) { caps.hasPowerSinglebandAcquisition() }
    add(GnssCapability.POWERMULTIBANDACQUISITION) { caps.hasPowerMultibandAcquisition() }
    add(GnssCapability.POWEROTHERMODES) { caps.hasPowerOtherModes() }
    add(GnssCapability.ENGINERESTARTAFTERPOWERMODECHANGE) {
      // Android 17; by name, so apps on an older compileSdk still build.
      Build.VERSION.SDK_INT >= 37 &&
        GnssCapabilities::class.java.getMethod("hasGnssEngineRestartAfterPowerModeChange").invoke(caps) == true
    }
    return supported.toTypedArray()
  }

  private fun signalTypes(caps: GnssCapabilities): Array<GnssSignalType> {
    if (Build.VERSION.SDK_INT < 34) return emptyArray()
    return try {
      caps.gnssSignalTypes.map {
        GnssSignalType(
          constellation = constellation(it.constellationType),
          carrierFrequencyHz = it.carrierFrequencyHz,
          codeType = it.codeType
        )
      }.toTypedArray()
    } catch (_: Throwable) {
      emptyArray()
    }
  }

  /**
   * Android 17 per-satellite getters of GnssStatus. Found by name, so apps
   * on an older compileSdk still build.
   */
  private object SatelliteDetails {
    private fun method(name: String) = runCatching {
      GnssStatus::class.java.getMethod(name, Int::class.javaPrimitiveType)
    }.getOrNull()

    private val fields = if (Build.VERSION.SDK_INT < 37) {
      emptyList()
    } else {
      listOf(
        Triple("codeType", method("hasCodeType"), method("getCodeType")),
        Triple("elapsedRealtimeNanos", method("hasElapsedRealtimeNanos"), method("getElapsedRealtimeNanos")),
        Triple(
          "elapsedRealtimeUncertaintyNanos",
          method("hasElapsedRealtimeUncertaintyNanos"),
          method("getElapsedRealtimeUncertaintyNanos")
        )
      )
    }

    fun addTo(satellite: MutableMap<String, Any?>, status: GnssStatus, index: Int) {
      for ((name, has, get) in fields) {
        if (has == null || get == null) continue
        try {
          if (has.invoke(status, index) == true) satellite[name] = get.invoke(status, index)
        } catch (_: Throwable) {
        }
      }
    }
  }

  private fun corrections(corrections: GnssAntennaInfo.SphericalCorrections?): Map<String, Any?>? {
    if (corrections == null || Build.VERSION.SDK_INT < 30) return null
    return mapOf(
      "deltaTheta" to corrections.deltaTheta,
      "deltaPhi" to corrections.deltaPhi,
      "corrections" to corrections.correctionsArray.map { it.toList() },
      "uncertainties" to corrections.correctionUncertaintiesArray.map { it.toList() }
    )
  }

  private fun clockMap(event: GnssMeasurementsEvent): Map<String, Any?> {
    val clock = event.clock
    val map = mutableMapOf<String, Any?>(
      "timeNanos" to clock.timeNanos.toDouble(),
      // A JavaScript number holds 53 bits: about 128 ns (38 m) is lost in a
      // GPS-epoch time, too much for a pseudorange.
      "timeNanosExact" to clock.timeNanos.toString(),
      "hardwareClockDiscontinuityCount" to clock.hardwareClockDiscontinuityCount
    )
    if (clock.hasTimeUncertaintyNanos()) map["timeUncertaintyNanos"] = clock.timeUncertaintyNanos
    if (clock.hasFullBiasNanos()) {
      map["fullBiasNanos"] = clock.fullBiasNanos.toDouble()
      map["fullBiasNanosExact"] = clock.fullBiasNanos.toString()
    }
    if (clock.hasBiasNanos()) map["biasNanos"] = clock.biasNanos
    if (clock.hasBiasUncertaintyNanos()) map["biasUncertaintyNanos"] = clock.biasUncertaintyNanos
    if (clock.hasDriftNanosPerSecond()) map["driftNanosPerSecond"] = clock.driftNanosPerSecond
    if (clock.hasDriftUncertaintyNanosPerSecond()) {
      map["driftUncertaintyNanosPerSecond"] = clock.driftUncertaintyNanosPerSecond
    }
    if (clock.hasLeapSecond()) map["leapSecond"] = clock.leapSecond
    if (Build.VERSION.SDK_INT >= 29) {
      if (clock.hasElapsedRealtimeNanos()) map["elapsedRealtimeNanos"] = clock.elapsedRealtimeNanos.toDouble()
      if (clock.hasElapsedRealtimeUncertaintyNanos()) {
        map["elapsedRealtimeUncertaintyNanos"] = clock.elapsedRealtimeUncertaintyNanos
      }
    }
    if (Build.VERSION.SDK_INT >= 30) {
      if (clock.hasReferenceConstellationTypeForIsb()) {
        map["referenceConstellationForIsb"] = constellation(clock.referenceConstellationTypeForIsb)
      }
      if (clock.hasReferenceCarrierFrequencyHzForIsb()) {
        map["referenceCarrierFrequencyHzForIsb"] = clock.referenceCarrierFrequencyHzForIsb
      }
      if (clock.hasReferenceCodeTypeForIsb()) map["referenceCodeTypeForIsb"] = clock.referenceCodeTypeForIsb
    }
    return map
  }

  private fun addSignalDetails(item: MutableMap<String, Any?>, measurement: GnssMeasurement) {
    if (measurement.hasSnrInDb()) item["snrInDb"] = measurement.snrInDb
    // Android 13 moved the gain level to the event (`automaticGainControls`).
    if (Build.VERSION.SDK_INT in 26..32) {
      @Suppress("DEPRECATION")
      if (measurement.hasAutomaticGainControlLevelDb()) {
        item["automaticGainControlLevelDb"] = measurement.automaticGainControlLevelDb
      }
    }
    if (Build.VERSION.SDK_INT >= 29 && measurement.hasCodeType()) item["codeType"] = measurement.codeType
    if (Build.VERSION.SDK_INT >= 30) {
      if (measurement.hasFullInterSignalBiasNanos()) {
        item["fullInterSignalBiasNanos"] = measurement.fullInterSignalBiasNanos
      }
      if (measurement.hasFullInterSignalBiasUncertaintyNanos()) {
        item["fullInterSignalBiasUncertaintyNanos"] = measurement.fullInterSignalBiasUncertaintyNanos
      }
      if (measurement.hasSatelliteInterSignalBiasNanos()) {
        item["satelliteInterSignalBiasNanos"] = measurement.satelliteInterSignalBiasNanos
      }
      if (measurement.hasSatelliteInterSignalBiasUncertaintyNanos()) {
        item["satelliteInterSignalBiasUncertaintyNanos"] = measurement.satelliteInterSignalBiasUncertaintyNanos
      }
    }
  }

  fun info(context: Context): GnssInfo {
    val manager = LocationEngine.locationManager(context)
    var model: String? = null
    var year: Double? = null
    if (Build.VERSION.SDK_INT >= 28) {
      model = try {
        manager.gnssHardwareModelName
      } catch (_: Throwable) {
        null
      }
      year = try {
        manager.gnssYearOfHardware.toDouble()
      } catch (_: Throwable) {
        null
      }
    }
    if (Build.VERSION.SDK_INT >= 31) {
      val caps = manager.gnssCapabilities
      return GnssInfo(
        supported = hasGps(context),
        hardwareModelName = model,
        yearOfHardware = year,
        hasMeasurements = capability { caps.hasMeasurements() },
        hasNavigationMessages = capability { caps.hasNavigationMessages() },
        hasAntennaInfo = capability { caps.hasAntennaInfo() },
        hasSatelliteBlocklist = capability { caps.hasSatelliteBlocklist() },
        hasMeasurementCorrections = capability { caps.hasMeasurementCorrections() },
        hasLowPowerMode = capability { caps.hasLowPowerMode() },
        hasSatellitePvt = Build.VERSION.SDK_INT >= 33 && capability { caps.hasSatellitePvt() },
        hasAccumulatedDeltaRange = Build.VERSION.SDK_INT >= 34 &&
          capability { caps.hasAccumulatedDeltaRange() == GnssCapabilities.CAPABILITY_SUPPORTED },
        capabilities = capabilities(caps),
        signalTypes = signalTypes(caps)
      )
    }
    val gps = hasGps(context)
    return GnssInfo(
      supported = gps,
      hardwareModelName = model,
      yearOfHardware = year,
      hasMeasurements = gps,
      hasNavigationMessages = gps,
      hasAntennaInfo = false,
      hasSatelliteBlocklist = false,
      hasMeasurementCorrections = false,
      hasLowPowerMode = false,
      hasSatellitePvt = false,
      hasAccumulatedDeltaRange = false,
      capabilities = emptyArray(),
      signalTypes = emptyArray()
    )
  }

  fun start(context: Context, options: GnssOptions) {
    if (!hasGps(context)) throw LocationException("E_UNSUPPORTED", "This device has no GNSS receiver")
    if (!LocationPermissions.hasFine(context)) {
      throw LocationException("E_LOCATION_PERMISSION_DENIED", "GNSS data needs ACCESS_FINE_LOCATION")
    }
    if (options.antennaInfo && Build.VERSION.SDK_INT < 30) {
      throw LocationException("E_UNSUPPORTED", "GNSS antenna info needs Android 11")
    }
    stop(context)
    val manager = LocationEngine.locationManager(context)
    val handler = LocationEngine.handler

    // GNSS callbacks only report while the GNSS engine runs, which needs an
    // active GPS location request; keep one open for the session.
    if (manager.allProviders.contains(LocationManager.GPS_PROVIDER)) {
      val listener = LocationListenerCompat { }
      LocationManagerCompat.requestLocationUpdates(
        manager,
        LocationManager.GPS_PROVIDER,
        LocationRequestCompat.Builder(1_000L).setQuality(LocationRequestCompat.QUALITY_HIGH_ACCURACY).build(),
        LocationEngine.executor,
        listener
      )
      engineListener = listener
    }

    if (options.status) {
      val callback = object : GnssStatus.Callback() {
        override fun onStarted() = LocationEvents.emit("gnssStarted", emptyMap())
        override fun onStopped() = LocationEvents.emit("gnssStopped", emptyMap())
        override fun onFirstFix(ttffMillis: Int) =
          LocationEvents.emit("gnssFirstFix", mapOf("ttffMs" to ttffMillis))

        override fun onSatelliteStatusChanged(status: GnssStatus) {
          var used = 0
          val satellites = (0 until status.satelliteCount).map { index ->
            if (status.usedInFix(index)) used++
            val satellite = mutableMapOf<String, Any?>(
              "svid" to status.getSvid(index),
              "constellation" to constellation(status.getConstellationType(index)),
              "cn0DbHz" to status.getCn0DbHz(index).toDouble(),
              "elevationDegrees" to status.getElevationDegrees(index).toDouble(),
              "azimuthDegrees" to status.getAzimuthDegrees(index).toDouble(),
              "usedInFix" to status.usedInFix(index),
              "hasAlmanac" to status.hasAlmanacData(index),
              "hasEphemeris" to status.hasEphemerisData(index)
            )
            if (Build.VERSION.SDK_INT >= 26 && status.hasCarrierFrequencyHz(index)) {
              satellite["carrierFrequencyHz"] = status.getCarrierFrequencyHz(index).toDouble()
            }
            if (Build.VERSION.SDK_INT >= 30 && status.hasBasebandCn0DbHz(index)) {
              satellite["basebandCn0DbHz"] = status.getBasebandCn0DbHz(index).toDouble()
            }
            SatelliteDetails.addTo(satellite, status, index)
            satellite
          }
          LocationEvents.emit(
            "gnssStatus",
            mapOf(
              "satellites" to satellites,
              "satelliteCount" to status.satelliteCount,
              "usedInFixCount" to used,
              "timestamp" to System.currentTimeMillis().toDouble()
            )
          )
        }
      }
      if (Build.VERSION.SDK_INT >= 30) {
        manager.registerGnssStatusCallback(LocationEngine.executor, callback)
      } else {
        @Suppress("DEPRECATION")
        manager.registerGnssStatusCallback(callback, handler)
      }
      statusCallback = callback
    }

    if (options.nmea) {
      val listener = OnNmeaMessageListener { message, timestamp ->
        LocationEvents.emit("nmea", mapOf("message" to message.trim(), "timestamp" to timestamp.toDouble()))
      }
      if (Build.VERSION.SDK_INT >= 30) {
        manager.addNmeaListener(LocationEngine.executor, listener)
      } else {
        @Suppress("DEPRECATION")
        manager.addNmeaListener(listener, handler)
      }
      nmeaListener = listener
    }

    if (options.measurements) {
      val callback = object : GnssMeasurementsEvent.Callback() {
        override fun onGnssMeasurementsReceived(event: GnssMeasurementsEvent) {
          val measurements = event.measurements.map { measurement ->
            val item = mutableMapOf<String, Any?>(
              "svid" to measurement.svid,
              "constellation" to constellation(measurement.constellationType),
              "cn0DbHz" to measurement.cn0DbHz,
              "timeOffsetNanos" to measurement.timeOffsetNanos,
              "state" to measurement.state,
              "receivedSvTimeNanos" to measurement.receivedSvTimeNanos.toDouble(),
              "receivedSvTimeUncertaintyNanos" to measurement.receivedSvTimeUncertaintyNanos.toDouble(),
              "pseudorangeRateMetersPerSecond" to measurement.pseudorangeRateMetersPerSecond,
              "pseudorangeRateUncertaintyMetersPerSecond" to measurement.pseudorangeRateUncertaintyMetersPerSecond,
              "accumulatedDeltaRangeState" to measurement.accumulatedDeltaRangeState,
              "accumulatedDeltaRangeMeters" to measurement.accumulatedDeltaRangeMeters,
              "accumulatedDeltaRangeUncertaintyMeters" to measurement.accumulatedDeltaRangeUncertaintyMeters,
              "multipathIndicator" to measurement.multipathIndicator
            )
            if (measurement.hasCarrierFrequencyHz()) item["carrierFrequencyHz"] = measurement.carrierFrequencyHz.toDouble()
            if (Build.VERSION.SDK_INT >= 30 && measurement.hasBasebandCn0DbHz()) {
              item["basebandCn0DbHz"] = measurement.basebandCn0DbHz
            }
            addSignalDetails(item, measurement)
            item
          }
          val body = mutableMapOf<String, Any?>("clock" to clockMap(event), "measurements" to measurements)
          if (Build.VERSION.SDK_INT >= 33) {
            body["automaticGainControls"] = event.gnssAutomaticGainControls.map {
              mapOf(
                "levelDb" to it.levelDb,
                "constellation" to constellation(it.constellationType),
                "carrierFrequencyHz" to it.carrierFrequencyHz.toDouble()
              )
            }
          }
          if (Build.VERSION.SDK_INT >= 34 && event.hasIsFullTracking()) body["isFullTracking"] = event.isFullTracking
          LocationEvents.emit("gnssMeasurements", body)
        }
      }
      if (Build.VERSION.SDK_INT >= 31) {
        val request = GnssMeasurementRequest.Builder().setFullTracking(options.fullTracking)
        if (Build.VERSION.SDK_INT >= 33 && options.measurementIntervalMs > 0) {
          request.setIntervalMillis(options.measurementIntervalMs.toInt())
        }
        manager.registerGnssMeasurementsCallback(request.build(), LocationEngine.executor, callback)
      } else if (Build.VERSION.SDK_INT >= 30) {
        manager.registerGnssMeasurementsCallback(LocationEngine.executor, callback)
      } else {
        @Suppress("DEPRECATION")
        manager.registerGnssMeasurementsCallback(callback, handler)
      }
      measurementsCallback = callback
    }

    if (options.navigationMessages) {
      val callback = object : GnssNavigationMessage.Callback() {
        override fun onGnssNavigationMessageReceived(message: GnssNavigationMessage) {
          LocationEvents.emit(
            "gnssNavigationMessage",
            mapOf(
              "svid" to message.svid,
              "type" to message.type,
              "status" to message.status,
              "messageId" to message.messageId,
              "submessageId" to message.submessageId,
              "data" to message.data.joinToString("") { "%02x".format(it) }
            )
          )
        }
      }
      if (Build.VERSION.SDK_INT >= 30) {
        manager.registerGnssNavigationMessageCallback(LocationEngine.executor, callback)
      } else {
        @Suppress("DEPRECATION")
        manager.registerGnssNavigationMessageCallback(callback, handler)
      }
      navigationCallback = callback
    }

    if (options.antennaInfo && Build.VERSION.SDK_INT >= 30) {
      val listener = GnssAntennaInfo.Listener { antennas ->
        LocationEvents.emit(
          "gnssAntennaInfo",
          mapOf(
            "antennas" to antennas.map { antenna ->
              val offset = antenna.phaseCenterOffset
              mapOf(
                "carrierFrequencyMHz" to antenna.carrierFrequencyMHz,
                "phaseCenterOffset" to mapOf(
                  "x" to offset.xOffsetMm,
                  "xUncertainty" to offset.xOffsetUncertaintyMm,
                  "y" to offset.yOffsetMm,
                  "yUncertainty" to offset.yOffsetUncertaintyMm,
                  "z" to offset.zOffsetMm,
                  "zUncertainty" to offset.zOffsetUncertaintyMm
                ),
                "hasPhaseCenterVariationCorrections" to (antenna.phaseCenterVariationCorrections != null),
                "hasSignalGainCorrections" to (antenna.signalGainCorrections != null),
                "phaseCenterVariationCorrections" to corrections(antenna.phaseCenterVariationCorrections),
                "signalGainCorrections" to corrections(antenna.signalGainCorrections)
              )
            },
            "timestamp" to System.currentTimeMillis().toDouble()
          )
        )
      }
      if (!manager.registerAntennaInfoListener(LocationEngine.executor, listener)) {
        stop(context)
        throw LocationException("E_UNSUPPORTED", "This GNSS chipset does not report antenna info")
      }
      antennaListener = listener
    }
  }

  /** Android 11+: the chipset reports antenna info. */
  fun antennaInfoAvailable(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < 30 || !hasGps(context)) return false
    return capability {
      val caps = LocationEngine.locationManager(context).gnssCapabilities
      if (Build.VERSION.SDK_INT >= 31) {
        caps.hasAntennaInfo()
      } else {
        @Suppress("DEPRECATION")
        caps.hasGnssAntennaInfo()
      }
    }
  }

  fun stop(context: Context) {
    val manager = LocationEngine.locationManager(context)
    statusCallback?.let { manager.unregisterGnssStatusCallback(it) }
    nmeaListener?.let { manager.removeNmeaListener(it) }
    measurementsCallback?.let { manager.unregisterGnssMeasurementsCallback(it) }
    navigationCallback?.let { manager.unregisterGnssNavigationMessageCallback(it) }
    if (Build.VERSION.SDK_INT >= 30) {
      (antennaListener as? GnssAntennaInfo.Listener)?.let { manager.unregisterAntennaInfoListener(it) }
    }
    antennaListener = null
    engineListener?.let { LocationManagerCompat.removeUpdates(manager, it) }
    engineListener = null
    statusCallback = null
    nmeaListener = null
    measurementsCallback = null
    navigationCallback = null
  }
}
