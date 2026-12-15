package com.alfredo.apptiempo.domain

/**
 * Paso 3: cada fallo tiene su propio caso para poder dar un mensaje útil.
 * Qué excepción produce cada uno está en WeatherRepository.safeCall.
 */
sealed interface WeatherError {
    /** Sin red: UnknownHostException (modo avión, DNS) o ConnectException. */
    data object NoConnection : WeatherError

    /** El servidor no contesta a tiempo: SocketTimeoutException (timeouts de OkHttp). */
    data object Timeout : WeatherError

    /** El servidor contesta con un código HTTP que no es 2xx: retrofit2.HttpException. */
    data class Server(val httpCode: Int) : WeatherError

    /** El JSON no tiene la forma esperada: SerializationException o MalformedResponseException. */
    data object Malformed : WeatherError

    /** Otros IOException: conexión cortada a medias, TLS fallido, tráfico http bloqueado… */
    data object ConnectionProblem : WeatherError

    /** Fused Location no devolvió ninguna posición (ubicación del sistema apagada). */
    data object LocationUnavailable : WeatherError
}

/** Resultado de una operación del repositorio: o datos o un error concreto. */
sealed interface DataResult<out T> {
    data class Success<T>(val data: T) : DataResult<T>
    data class Failure(val error: WeatherError) : DataResult<Nothing>
}

/** El JSON se pudo leer pero sus datos no son coherentes (listas de distinto tamaño, fechas mal…). */
class MalformedResponseException(message: String) : RuntimeException(message)
