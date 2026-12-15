package com.alfredo.apptiempo.data.remote

import com.alfredo.apptiempo.domain.CurrentWeather
import com.alfredo.apptiempo.domain.DayForecast
import com.alfredo.apptiempo.domain.Forecast
import com.alfredo.apptiempo.domain.MalformedResponseException
import com.alfredo.apptiempo.domain.Place
import com.alfredo.apptiempo.domain.TemperatureUnit
import com.alfredo.apptiempo.domain.WeatherCondition
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import java.time.LocalDate
import java.time.format.DateTimeParseException

// Clases que reflejan el JSON tal cual llega. No salen de la capa de datos.

@Serializable
data class ForecastResponse(
    val current: CurrentDto,
    val daily: DailyDto
)

@Serializable
data class CurrentDto(
    @SerialName("temperature_2m") val temperature: Double,
    @SerialName("weather_code") val weatherCode: Int
)

/** Open-Meteo devuelve los días "en columnas": una lista por variable. */
@Serializable
data class DailyDto(
    val time: List<String>,
    @SerialName("weather_code") val weatherCode: List<Int>,
    @SerialName("temperature_2m_max") val maxTemperature: List<Double>,
    @SerialName("temperature_2m_min") val minTemperature: List<Double>,
    @SerialName("precipitation_probability_max") val rainProbability: List<Int?>
)

@Serializable
data class GeocodingResponse(
    val results: List<GeocodingResult> = emptyList() // si no hay resultados, el campo no viene
)

@Serializable
data class GeocodingResult(
    val name: String,
    val latitude: Double,
    val longitude: Double
)

/** Convierte las columnas en una lista de días y comprueba que los datos encajan. */
fun ForecastResponse.toDomain(place: Place, unit: TemperatureUnit, fetchedAtMillis: Long): Forecast {
    val size = daily.time.size
    val sizes = listOf(
        daily.weatherCode.size,
        daily.maxTemperature.size,
        daily.minTemperature.size,
        daily.rainProbability.size
    )
    if (size == 0 || sizes.any { it != size }) {
        throw MalformedResponseException("Las listas diarias no tienen el mismo tamaño")
    }
    val days = try {
        (0 until size).map { i ->
            DayForecast(
                date = LocalDate.parse(daily.time[i]),
                condition = WeatherCondition.fromWmoCode(daily.weatherCode[i]),
                maxTemperature = daily.maxTemperature[i],
                minTemperature = daily.minTemperature[i],
                rainProbability = daily.rainProbability[i] ?: 0
            )
        }
    } catch (e: DateTimeParseException) {
        throw MalformedResponseException("Fecha con formato inesperado")
    }
    return Forecast(
        place = place,
        unit = unit,
        current = CurrentWeather(current.temperature, WeatherCondition.fromWmoCode(current.weatherCode)),
        days = days,
        fetchedAtMillis = fetchedAtMillis
    )
}
