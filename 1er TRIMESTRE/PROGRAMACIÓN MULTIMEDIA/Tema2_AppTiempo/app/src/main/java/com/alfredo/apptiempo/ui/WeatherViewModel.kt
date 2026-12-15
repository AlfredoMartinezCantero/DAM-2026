package com.alfredo.apptiempo.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.alfredo.apptiempo.WeatherApp
import com.alfredo.apptiempo.data.WeatherRepository
import com.alfredo.apptiempo.data.prefs.UserPreferences
import com.alfredo.apptiempo.domain.DataResult
import com.alfredo.apptiempo.domain.Forecast
import com.alfredo.apptiempo.domain.Place
import com.alfredo.apptiempo.domain.TemperatureUnit
import com.alfredo.apptiempo.domain.WeatherError
import com.alfredo.apptiempo.location.LocationProvider
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.Locale
import kotlin.math.roundToInt

/** Los cuatro estados de la pantalla (paso 1). */
sealed interface WeatherUiState {
    data object Loading : WeatherUiState
    data object Empty : WeatherUiState
    data class Error(val error: WeatherError) : WeatherUiState

    /**
     * @param isFromCache la previsión viene de Room (aún no se ha podido refrescar).
     * @param refreshError si la red falló pero había una previsión guardada que enseñar.
     */
    data class Success(
        val forecast: Forecast,
        val isFromCache: Boolean = false,
        val refreshError: WeatherError? = null
    ) : WeatherUiState
}

enum class QueryError { EMPTY, TOO_SHORT, TOO_LONG, INVALID_CHARS, NOT_FOUND }

data class SearchState(
    val query: String = "",
    val error: QueryError? = null
)

class WeatherViewModel(
    private val repository: WeatherRepository,
    private val preferences: UserPreferences,
    private val locationProvider: LocationProvider
) : ViewModel() {

    private val _uiState = MutableStateFlow<WeatherUiState>(WeatherUiState.Loading)
    val uiState: StateFlow<WeatherUiState> = _uiState.asStateFlow()

    private val _searchState = MutableStateFlow(SearchState())
    val searchState: StateFlow<SearchState> = _searchState.asStateFlow()

    val unit: StateFlow<TemperatureUnit> =
        preferences.unit.stateIn(viewModelScope, SharingStarted.Eagerly, TemperatureUnit.CELSIUS)

    private var currentPlace: Place? = null
    private var loadJob: Job? = null

    init {
        viewModelScope.launch {
            // Paso 7: primero lo guardado en Room, sin esperar a la red.
            val cached = repository.getCachedForecast()
            if (cached != null) {
                _uiState.value = WeatherUiState.Success(cached, isFromCache = true)
            }
            val lastPlace = preferences.lastPlace.first()
            when {
                lastPlace != null -> load(lastPlace, showLoading = cached == null)
                cached == null -> _uiState.value = WeatherUiState.Empty
            }
        }
    }

    // ---- Búsqueda (paso 4: validar antes de llamar a la API) ----

    fun onQueryChange(query: String) {
        _searchState.update { it.copy(query = query.take(MAX_QUERY_LENGTH + 1), error = null) }
    }

    fun onSearch() {
        val query = _searchState.value.query.trim()
        val error = validateQuery(query)
        if (error != null) {
            _searchState.update { it.copy(error = error) }
            return
        }
        startJob {
            val previous = _uiState.value
            _uiState.value = WeatherUiState.Loading
            when (val result = repository.searchCity(query, Locale.getDefault().language)) {
                is DataResult.Failure -> _uiState.value = WeatherUiState.Error(result.error)
                is DataResult.Success -> {
                    val place = result.data
                    if (place == null) {
                        _uiState.value = previous
                        _searchState.update { it.copy(error = QueryError.NOT_FOUND) }
                    } else {
                        fetch(place)
                    }
                }
            }
        }
    }

    // ---- Ubicación (paso 4). La UI solo llama aquí con el permiso ya concedido. ----

    fun onUseMyLocation() {
        startJob {
            _uiState.value = WeatherUiState.Loading
            val coordinates = locationProvider.getCurrentLocation()
            if (coordinates == null) {
                _uiState.value = WeatherUiState.Error(WeatherError.LocationUnavailable)
            } else {
                // Redondeo a 2 decimales (~1 km): suficiente para el tiempo y es lo único que se guarda.
                fetch(
                    Place(
                        name = "",
                        latitude = coordinates.latitude.round2(),
                        longitude = coordinates.longitude.round2(),
                        isCurrentLocation = true
                    )
                )
            }
        }
    }

    // ---- Reintentar (paso 3), agitar (paso 6) y unidades (paso 8) ----

    /** Reintentar vuelve siempre al estado «cargando». */
    fun retry() {
        val place = currentPlace
        if (place == null) _uiState.value = WeatherUiState.Empty else load(place, showLoading = true)
    }

    fun onShake() = retry()

    fun onUnitSelected(unit: TemperatureUnit) {
        viewModelScope.launch {
            preferences.setUnit(unit)
            currentPlace?.let { load(it, showLoading = true) }
        }
    }

    // ---- Interno ----

    private fun load(place: Place, showLoading: Boolean) {
        startJob {
            if (showLoading) _uiState.value = WeatherUiState.Loading
            fetch(place)
        }
    }

    /** Pide la previsión. Si falla y hay algo guardado, se enseña lo guardado con el error. */
    private suspend fun fetch(place: Place) {
        currentPlace = place
        when (val result = repository.fetchForecast(place, preferences.unit.first())) {
            is DataResult.Success -> {
                preferences.setLastPlace(place)
                _uiState.value = WeatherUiState.Success(result.data)
            }
            is DataResult.Failure -> {
                val cached = repository.getCachedForecast()
                _uiState.value = if (cached != null) {
                    WeatherUiState.Success(cached, isFromCache = true, refreshError = result.error)
                } else {
                    WeatherUiState.Error(result.error)
                }
            }
        }
    }

    /** Solo una carga a la vez: si llega otra (agitar varias veces, buscar…), se cancela la anterior. */
    private fun startJob(block: suspend () -> Unit) {
        loadJob?.cancel()
        loadJob = viewModelScope.launch { block() }
    }

    private fun Double.round2(): Double = (this * 100).roundToInt() / 100.0

    companion object {
        const val MIN_QUERY_LENGTH = 2
        const val MAX_QUERY_LENGTH = 50
        private val VALID_QUERY = Regex("^[\\p{L} .'\\-]+$")

        fun validateQuery(query: String): QueryError? = when {
            query.isBlank() -> QueryError.EMPTY
            query.length < MIN_QUERY_LENGTH -> QueryError.TOO_SHORT
            query.length > MAX_QUERY_LENGTH -> QueryError.TOO_LONG
            !VALID_QUERY.matches(query) -> QueryError.INVALID_CHARS
            else -> null
        }

        val Factory: ViewModelProvider.Factory = viewModelFactory {
            initializer {
                val app = this[ViewModelProvider.AndroidViewModelFactory.APPLICATION_KEY] as WeatherApp
                WeatherViewModel(
                    app.container.repository,
                    app.container.preferences,
                    app.container.locationProvider
                )
            }
        }
    }
}
