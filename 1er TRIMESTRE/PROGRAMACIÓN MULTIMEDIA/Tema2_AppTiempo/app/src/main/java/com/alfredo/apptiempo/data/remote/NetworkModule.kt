package com.alfredo.apptiempo.data.remote

import android.util.Log
import com.alfredo.apptiempo.BuildConfig
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.util.concurrent.TimeUnit

object NetworkModule {

    // Paso 2: la URL base empieza por https. Con http, Android bloquea la petición
    // (cleartext no permitido) y llega un UnknownServiceException → WeatherError.ConnectionProblem.
    private const val BASE_URL = "https://api.open-meteo.com/"

    private val json = Json { ignoreUnknownKeys = true }

    fun createOkHttpClient(): OkHttpClient {
        val builder = OkHttpClient.Builder()
            // Paso 3: tiempos de espera explícitos (por defecto son 10 s cada uno, sin límite total).
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .writeTimeout(10, TimeUnit.SECONDS)
            .callTimeout(30, TimeUnit.SECONDS)

        // Paso 3: logs de red solo en debug. En release el interceptor ni se crea.
        if (BuildConfig.DEBUG) {
            val logging = HttpLoggingInterceptor { message ->
                // Paso 8: la URL lleva latitud y longitud; se ocultan antes de escribir en Logcat.
                Log.d("OpenMeteoHttp", redactSensitiveParams(message))
            }.apply { level = HttpLoggingInterceptor.Level.BASIC }
            builder.addInterceptor(logging)
        }
        return builder.build()
    }

    fun createApi(client: OkHttpClient): OpenMeteoApi =
        Retrofit.Builder()
            .baseUrl(BASE_URL)
            .client(client)
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
            .create(OpenMeteoApi::class.java)

    private val sensitiveParams = Regex("(latitude|longitude|name)=[^&\\s]*")

    internal fun redactSensitiveParams(message: String): String =
        message.replace(sensitiveParams, "\$1=***")
}
