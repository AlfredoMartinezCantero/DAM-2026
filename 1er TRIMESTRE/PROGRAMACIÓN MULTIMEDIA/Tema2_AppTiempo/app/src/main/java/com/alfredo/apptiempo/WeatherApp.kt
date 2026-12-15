package com.alfredo.apptiempo

import android.app.Application
import android.content.Context
import androidx.room.Room
import com.alfredo.apptiempo.data.WeatherRepository
import com.alfredo.apptiempo.data.local.WeatherDatabase
import com.alfredo.apptiempo.data.prefs.UserPreferences
import com.alfredo.apptiempo.data.remote.NetworkModule
import com.alfredo.apptiempo.location.LocationProvider
import com.alfredo.apptiempo.work.RainCheckWorker
import com.alfredo.apptiempo.work.RainNotifier

class WeatherApp : Application() {

    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        RainNotifier.createChannel(this)
        RainCheckWorker.schedule(this) // KEEP: no se duplica aunque se abra la app muchas veces
    }
}

/** Inyección de dependencias manual: crea cada pieza una sola vez para toda la app. */
class AppContainer(context: Context) {
    private val appContext = context.applicationContext

    private val api by lazy { NetworkModule.createApi(NetworkModule.createOkHttpClient()) }

    private val database by lazy {
        Room.databaseBuilder(appContext, WeatherDatabase::class.java, "weather.db").build()
    }

    val repository by lazy { WeatherRepository(api, database.forecastDao()) }
    val preferences by lazy { UserPreferences(appContext) }
    val locationProvider by lazy { LocationProvider(appContext) }
}
