package com.alfredo.apptiempo.data.local

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import androidx.room.Upsert
import com.alfredo.apptiempo.domain.CurrentWeather
import com.alfredo.apptiempo.domain.DayForecast
import com.alfredo.apptiempo.domain.Forecast
import com.alfredo.apptiempo.domain.Place
import com.alfredo.apptiempo.domain.TemperatureUnit
import com.alfredo.apptiempo.domain.WeatherCondition
import kotlinx.serialization.Serializable
import kotlinx.serialization.decodeFromString
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.time.LocalDate

/**
 * Paso 7: solo guardamos la última previsión (una fila, id = 0).
 * Los días van como JSON en una columna para no necesitar una segunda tabla.
 */
@Entity(tableName = "forecast_cache")
data class ForecastEntity(
    @PrimaryKey val id: Int = 0,
    val placeName: String,
    val latitude: Double,
    val longitude: Double,
    val isCurrentLocation: Boolean,
    val unit: String,
    val currentTemperature: Double,
    val currentWeatherCode: String,
    val fetchedAtMillis: Long,
    val daysJson: String
)

@Serializable
private data class CachedDay(
    val date: String,
    val condition: String,
    val max: Double,
    val min: Double,
    val rain: Int
)

@Dao
interface ForecastDao {
    @Query("SELECT * FROM forecast_cache WHERE id = 0")
    suspend fun getLast(): ForecastEntity?

    @Upsert
    suspend fun save(entity: ForecastEntity)
}

@Database(entities = [ForecastEntity::class], version = 1, exportSchema = false)
abstract class WeatherDatabase : RoomDatabase() {
    abstract fun forecastDao(): ForecastDao
}

fun Forecast.toEntity(): ForecastEntity = ForecastEntity(
    placeName = place.name,
    latitude = place.latitude,
    longitude = place.longitude,
    isCurrentLocation = place.isCurrentLocation,
    unit = unit.name,
    currentTemperature = current.temperature,
    currentWeatherCode = current.condition.name,
    fetchedAtMillis = fetchedAtMillis,
    daysJson = Json.encodeToString(days.map {
        CachedDay(it.date.toString(), it.condition.name, it.maxTemperature, it.minTemperature, it.rainProbability)
    })
)

fun ForecastEntity.toDomain(): Forecast = Forecast(
    place = Place(placeName, latitude, longitude, isCurrentLocation),
    unit = TemperatureUnit.valueOf(unit),
    current = CurrentWeather(currentTemperature, WeatherCondition.valueOf(currentWeatherCode)),
    days = Json.decodeFromString<List<CachedDay>>(daysJson).map {
        DayForecast(LocalDate.parse(it.date), WeatherCondition.valueOf(it.condition), it.max, it.min, it.rain)
    },
    fetchedAtMillis = fetchedAtMillis
)
