package com.alfredo.apptiempo.data.prefs

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.doublePreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.alfredo.apptiempo.domain.Place
import com.alfredo.apptiempo.domain.TemperatureUnit
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import java.time.LocalDate

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "settings")

/** Paso 8: preferencias del usuario en DataStore (unidades y último sitio consultado). */
class UserPreferences(private val context: Context) {

    private object Keys {
        val UNIT = stringPreferencesKey("unit")
        val PLACE_NAME = stringPreferencesKey("last_place_name")
        val PLACE_LAT = doublePreferencesKey("last_place_lat")
        val PLACE_LON = doublePreferencesKey("last_place_lon")
        val PLACE_IS_LOCATION = booleanPreferencesKey("last_place_is_location")
        val LAST_RAIN_ALERT = stringPreferencesKey("last_rain_alert_date")
    }

    val unit: Flow<TemperatureUnit> = context.dataStore.data.map { prefs ->
        prefs[Keys.UNIT]?.let { saved -> TemperatureUnit.entries.firstOrNull { it.name == saved } }
            ?: TemperatureUnit.CELSIUS
    }

    val lastPlace: Flow<Place?> = context.dataStore.data.map { prefs ->
        val lat = prefs[Keys.PLACE_LAT]
        val lon = prefs[Keys.PLACE_LON]
        if (lat == null || lon == null) {
            null
        } else {
            Place(
                name = prefs[Keys.PLACE_NAME].orEmpty(),
                latitude = lat,
                longitude = lon,
                isCurrentLocation = prefs[Keys.PLACE_IS_LOCATION] ?: false
            )
        }
    }

    /** Fecha (de mañana) del último aviso de lluvia, para no avisar dos veces del mismo día. */
    val lastRainAlertDate: Flow<LocalDate?> = context.dataStore.data.map { prefs ->
        prefs[Keys.LAST_RAIN_ALERT]?.let(LocalDate::parse)
    }

    suspend fun setUnit(unit: TemperatureUnit) {
        context.dataStore.edit { it[Keys.UNIT] = unit.name }
    }

    /** La ubicación llega ya redondeada (~1 km) desde el ViewModel; nunca se guarda la exacta. */
    suspend fun setLastPlace(place: Place) {
        context.dataStore.edit {
            it[Keys.PLACE_NAME] = place.name
            it[Keys.PLACE_LAT] = place.latitude
            it[Keys.PLACE_LON] = place.longitude
            it[Keys.PLACE_IS_LOCATION] = place.isCurrentLocation
        }
    }

    suspend fun setLastRainAlertDate(date: LocalDate) {
        context.dataStore.edit { it[Keys.LAST_RAIN_ALERT] = date.toString() }
    }
}
