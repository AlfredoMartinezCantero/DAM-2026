package com.alfredo.apptiempo.domain

import androidx.annotation.StringRes
import com.alfredo.apptiempo.R
import java.time.LocalDate

/** Un sitio del que pedir el tiempo: una ciudad buscada o la ubicación del usuario. */
data class Place(
    val name: String,
    val latitude: Double,
    val longitude: Double,
    val isCurrentLocation: Boolean = false
)

enum class TemperatureUnit(val apiValue: String) {
    CELSIUS("celsius"),
    FAHRENHEIT("fahrenheit")
}

data class CurrentWeather(
    val temperature: Double,
    val condition: WeatherCondition
)

data class DayForecast(
    val date: LocalDate,
    val condition: WeatherCondition,
    val maxTemperature: Double,
    val minTemperature: Double,
    val rainProbability: Int
)

/** La previsión completa: tiempo actual y próximos días. */
data class Forecast(
    val place: Place,
    val unit: TemperatureUnit,
    val current: CurrentWeather,
    val days: List<DayForecast>,
    val fetchedAtMillis: Long
)

/**
 * Traducción propia del código WMO que devuelve Open-Meteo a un texto (strings.xml)
 * y un icono (emoji). Tabla de códigos: https://open-meteo.com/en/docs (WMO Weather interpretation codes).
 */
enum class WeatherCondition(@StringRes val label: Int, val icon: String) {
    CLEAR(R.string.condition_clear, "☀️"),
    PARTLY_CLOUDY(R.string.condition_partly_cloudy, "⛅"),
    OVERCAST(R.string.condition_overcast, "☁️"),
    FOG(R.string.condition_fog, "🌫️"),
    DRIZZLE(R.string.condition_drizzle, "🌦️"),
    RAIN(R.string.condition_rain, "🌧️"),
    SNOW(R.string.condition_snow, "❄️"),
    THUNDERSTORM(R.string.condition_thunderstorm, "⛈️"),
    UNKNOWN(R.string.condition_unknown, "❔");

    companion object {
        fun fromWmoCode(code: Int): WeatherCondition = when (code) {
            0 -> CLEAR
            1, 2 -> PARTLY_CLOUDY
            3 -> OVERCAST
            45, 48 -> FOG
            51, 53, 55, 56, 57 -> DRIZZLE
            61, 63, 65, 66, 67, 80, 81, 82 -> RAIN
            71, 73, 75, 77, 85, 86 -> SNOW
            95, 96, 99 -> THUNDERSTORM
            else -> UNKNOWN
        }
    }
}
