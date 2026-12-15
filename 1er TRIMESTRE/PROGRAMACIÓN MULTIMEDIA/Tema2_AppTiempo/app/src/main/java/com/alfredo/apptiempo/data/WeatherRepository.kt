package com.alfredo.apptiempo.data

import com.alfredo.apptiempo.data.local.ForecastDao
import com.alfredo.apptiempo.data.local.toDomain
import com.alfredo.apptiempo.data.local.toEntity
import com.alfredo.apptiempo.data.remote.OpenMeteoApi
import com.alfredo.apptiempo.data.remote.toDomain
import com.alfredo.apptiempo.domain.DataResult
import com.alfredo.apptiempo.domain.Forecast
import com.alfredo.apptiempo.domain.MalformedResponseException
import com.alfredo.apptiempo.domain.Place
import com.alfredo.apptiempo.domain.TemperatureUnit
import com.alfredo.apptiempo.domain.WeatherError
import kotlinx.serialization.SerializationException
import retrofit2.HttpException
import java.io.IOException
import java.net.ConnectException
import java.net.SocketTimeoutException
import java.net.UnknownHostException

/**
 * Única puerta a los datos. El ViewModel no sabe que existen Retrofit ni Room.
 */
class WeatherRepository(
    private val api: OpenMeteoApi,
    private val dao: ForecastDao
) {

    /** Pide la previsión a la red y, si llega bien, la guarda como última previsión. */
    suspend fun fetchForecast(place: Place, unit: TemperatureUnit): DataResult<Forecast> = safeCall {
        val response = api.getForecast(place.latitude, place.longitude, unit.apiValue)
        val forecast = response.toDomain(place, unit, System.currentTimeMillis())
        dao.save(forecast.toEntity())
        forecast
    }

    /** Última previsión guardada, para enseñarla sin esperar a la red. */
    suspend fun getCachedForecast(): Forecast? = dao.getLast()?.toDomain()

    /** Devuelve null si la API no encuentra la ciudad. */
    suspend fun searchCity(name: String, language: String): DataResult<Place?> = safeCall {
        api.searchCity(name, language).results.firstOrNull()?.let {
            Place(it.name, it.latitude, it.longitude)
        }
    }

    /**
     * Paso 3: cada excepción se traduce a su propio error. No hay un catch (e: Exception):
     * un fallo de programación (NullPointerException…) debe verse, no esconderse tras "error de red".
     * CancellationException tampoco se captura, así las corrutinas se cancelan bien.
     */
    private suspend fun <T> safeCall(block: suspend () -> T): DataResult<T> =
        try {
            DataResult.Success(block())
        } catch (e: UnknownHostException) {
            DataResult.Failure(WeatherError.NoConnection)      // modo avión: no se resuelve el DNS
        } catch (e: ConnectException) {
            DataResult.Failure(WeatherError.NoConnection)      // no se pudo abrir el socket
        } catch (e: SocketTimeoutException) {
            DataResult.Failure(WeatherError.Timeout)           // salta un timeout de OkHttp
        } catch (e: HttpException) {
            DataResult.Failure(WeatherError.Server(e.code()))  // respuesta 4xx / 5xx
        } catch (e: SerializationException) {
            DataResult.Failure(WeatherError.Malformed)         // JSON que no encaja con los DTO
        } catch (e: MalformedResponseException) {
            DataResult.Failure(WeatherError.Malformed)         // JSON válido pero incoherente
        } catch (e: IOException) {
            DataResult.Failure(WeatherError.ConnectionProblem) // resto de I/O: corte, TLS, http bloqueado
        }
}
