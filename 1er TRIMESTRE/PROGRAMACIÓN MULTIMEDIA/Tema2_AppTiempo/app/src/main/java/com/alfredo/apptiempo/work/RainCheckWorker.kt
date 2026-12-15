package com.alfredo.apptiempo.work

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.alfredo.apptiempo.MainActivity
import com.alfredo.apptiempo.R
import com.alfredo.apptiempo.WeatherApp
import com.alfredo.apptiempo.domain.DataResult
import kotlinx.coroutines.flow.first
import java.util.concurrent.TimeUnit

/**
 * Paso 7: tarea periódica que pide la previsión del último sitio, la guarda en Room
 * y avisa si mañana la probabilidad de lluvia supera [RAIN_THRESHOLD].
 */
class RainCheckWorker(
    context: Context,
    params: WorkerParameters
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        val container = (applicationContext as WeatherApp).container
        val place = container.preferences.lastPlace.first() ?: return Result.success()
        val unit = container.preferences.unit.first()

        return when (val result = container.repository.fetchForecast(place, unit)) {
            is DataResult.Failure -> Result.retry()
            is DataResult.Success -> {
                val tomorrow = result.data.days.getOrNull(1)
                val alreadyNotified = container.preferences.lastRainAlertDate.first() == tomorrow?.date
                if (tomorrow != null && tomorrow.rainProbability >= RAIN_THRESHOLD && !alreadyNotified) {
                    if (RainNotifier.show(applicationContext, tomorrow.rainProbability)) {
                        container.preferences.setLastRainAlertDate(tomorrow.date)
                    }
                }
                Result.success()
            }
        }
    }

    companion object {
        const val RAIN_THRESHOLD = 60
        private const val UNIQUE_NAME = "rain_check"

        /**
         * enqueueUniquePeriodicWork + KEEP: aunque se llame en cada arranque, solo existe
         * un trabajo programado. El intervalo (6 h) cumple el mínimo de 15 minutos.
         */
        fun schedule(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()
            val request = PeriodicWorkRequestBuilder<RainCheckWorker>(6, TimeUnit.HOURS)
                .setConstraints(constraints)
                .build()
            WorkManager.getInstance(context)
                .enqueueUniquePeriodicWork(UNIQUE_NAME, ExistingPeriodicWorkPolicy.KEEP, request)
        }
    }
}

object RainNotifier {
    private const val CHANNEL_ID = "rain_alerts"
    private const val NOTIFICATION_ID = 1001

    fun createChannel(context: Context) {
        val channel = NotificationChannel(
            CHANNEL_ID,
            context.getString(R.string.channel_rain_name),
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply { description = context.getString(R.string.channel_rain_description) }
        context.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    /** En Android 13+ POST_NOTIFICATIONS es un permiso peligroso que se pide en tiempo de ejecución. */
    fun canNotify(context: Context): Boolean =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED

    /** Devuelve true si la notificación se ha mostrado. */
    @SuppressLint("MissingPermission") // comprobado con canNotify()
    fun show(context: Context, probability: Int): Boolean {
        if (!canNotify(context)) return false

        // Intent EXPLÍCITO: nombra la clase exacta, así ninguna otra app puede interceptarlo.
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
        }
        val pendingIntent = PendingIntent.getActivity(
            context, 0, intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_umbrella)
            .setContentTitle(context.getString(R.string.rain_notification_title, probability))
            .setContentText(context.getString(R.string.rain_notification_text))
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .build()
        NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, notification)
        return true
    }
}
