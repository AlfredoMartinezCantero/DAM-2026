package com.alfredo.apptiempo.data.remote

import retrofit2.http.GET
import retrofit2.http.Query

/**
 * API de Open-Meteo: gratuita y sin clave (no hay secretos que guardar).
 * Documentación: https://open-meteo.com/en/docs y https://open-meteo.com/en/docs/geocoding-api
 */
interface OpenMeteoApi {

    @GET("v1/forecast")
    suspend fun getForecast(
        @Query("latitude") latitude: Double,
        @Query("longitude") longitude: Double,
        @Query("temperature_unit") temperatureUnit: String,
        @Query("current") current: String = "temperature_2m,weather_code",
        @Query("daily") daily: String =
            "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        @Query("timezone") timezone: String = "auto",
        @Query("forecast_days") forecastDays: Int = 4
    ): ForecastResponse

    /** La geocodificación está en otro host; Retrofit admite una URL absoluta (también https). */
    @GET("https://geocoding-api.open-meteo.com/v1/search")
    suspend fun searchCity(
        @Query("name") name: String,
        @Query("language") language: String,
        @Query("count") count: Int = 1,
        @Query("format") format: String = "json"
    ): GeocodingResponse
}
