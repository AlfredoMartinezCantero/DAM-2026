package com.alfredo.apptiempo.sensors

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.SystemClock
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlin.math.sqrt

/**
 * Paso 6: detecta una sacudida con el acelerómetro.
 * - umbral: la fuerza total tiene que pasar de [thresholdG] veces la gravedad.
 * - tiempo mínimo: una sacudida real dura varios eventos seguidos (el sensor manda
 *   decenas por segundo). Sin [minIntervalMs] cada uno lanzaría una recarga.
 */
class ShakeDetector(
    private val onShake: () -> Unit,
    private val thresholdG: Float = 2.7f,
    private val minIntervalMs: Long = 1500L
) : SensorEventListener {

    private var lastShakeAt = 0L

    override fun onSensorChanged(event: SensorEvent) {
        val (x, y, z) = event.values
        val gForce = sqrt(x * x + y * y + z * z) / SensorManager.GRAVITY_EARTH
        if (gForce < thresholdG) return
        val now = SystemClock.elapsedRealtime()
        if (now - lastShakeAt < minIntervalMs) return
        lastShakeAt = now
        onShake()
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
}

/**
 * Registra un listener del sensor solo mientras la pantalla está visible (ON_RESUME)
 * y lo quita al salir (ON_PAUSE), para no gastar batería en segundo plano.
 */
@Composable
private fun SensorListenerEffect(sensorType: Int, listener: SensorEventListener) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner, sensorType, listener) {
        val sensorManager = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
        val sensor = sensorManager.getDefaultSensor(sensorType)
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> if (sensor != null) {
                    sensorManager.registerListener(listener, sensor, SensorManager.SENSOR_DELAY_UI)
                }
                Lifecycle.Event.ON_PAUSE -> sensorManager.unregisterListener(listener)
                else -> Unit
            }
            Unit
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            sensorManager.unregisterListener(listener)
        }
    }
}

@Composable
fun ShakeToRefreshEffect(onShake: () -> Unit) {
    val currentOnShake by rememberUpdatedState(onShake)
    val detector = remember { ShakeDetector(onShake = { currentOnShake() }) }
    SensorListenerEffect(Sensor.TYPE_ACCELEROMETER, detector)
}

/** Opcional del paso 6: presión del barómetro en hPa, o null si el móvil no tiene. */
@Composable
fun rememberPressureHpa(): Float? {
    var pressure by remember { mutableStateOf<Float?>(null) }
    val listener = remember {
        object : SensorEventListener {
            override fun onSensorChanged(event: SensorEvent) {
                pressure = event.values[0]
            }

            override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
        }
    }
    SensorListenerEffect(Sensor.TYPE_PRESSURE, listener)
    return pressure
}
