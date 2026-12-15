package com.alfredo.apptiempo.ui

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.alfredo.apptiempo.R
import com.alfredo.apptiempo.domain.DayForecast
import com.alfredo.apptiempo.domain.Forecast
import com.alfredo.apptiempo.domain.TemperatureUnit
import com.alfredo.apptiempo.domain.WeatherError
import com.alfredo.apptiempo.intents.AppIntents
import com.alfredo.apptiempo.sensors.ShakeToRefreshEffect
import com.alfredo.apptiempo.sensors.rememberPressureHpa
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.time.format.TextStyle
import java.util.Locale
import kotlin.math.roundToInt

private const val LOCATION_PERMISSION = Manifest.permission.ACCESS_COARSE_LOCATION

@Composable
fun WeatherScreen(viewModel: WeatherViewModel) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val searchState by viewModel.searchState.collectAsStateWithLifecycle()
    val unit by viewModel.unit.collectAsStateWithLifecycle()

    val context = LocalContext.current
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current

    // Textos que se usan fuera de la composición (callbacks): se leen aquí de strings.xml.
    val shakeMessage = stringResource(R.string.shake_detected)
    val deniedMessage = stringResource(R.string.location_denied_message)

    // ---- Permiso de ubicación (paso 4) ----
    var showRationale by rememberSaveable { mutableStateOf(false) }
    var permanentlyDenied by rememberSaveable { mutableStateOf(false) }
    val locationLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            permanentlyDenied = false
            viewModel.onUseMyLocation()
        } else {
            // Tras la segunda denegación Android ya no muestra el diálogo y
            // shouldShowRequestPermissionRationale pasa a false: solo queda ir a Ajustes.
            val activity = context.findActivity()
            permanentlyDenied = activity != null &&
                !ActivityCompat.shouldShowRequestPermissionRationale(activity, LOCATION_PERMISSION)
            scope.launch { snackbarHostState.showSnackbar(deniedMessage) }
        }
    }
    val onUseLocationClick: () -> Unit = {
        val granted = ContextCompat.checkSelfPermission(context, LOCATION_PERMISSION) ==
            PackageManager.PERMISSION_GRANTED
        if (granted) {
            viewModel.onUseMyLocation()
        } else {
            showRationale = true // primero se explica para qué; el diálogo lanza la petición
        }
    }

    // ---- Agitar para actualizar (paso 6) ----
    ShakeToRefreshEffect {
        haptic.performHapticFeedback(HapticFeedbackType.LongPress) // feedback inmediato
        scope.launch { snackbarHostState.showSnackbar(shakeMessage) }
        viewModel.onShake()
    }

    Scaffold(snackbarHost = { SnackbarHost(snackbarHostState) }) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            SearchSection(
                searchState = searchState,
                onQueryChange = viewModel::onQueryChange,
                onSearch = viewModel::onSearch,
                onUseLocation = onUseLocationClick
            )
            if (permanentlyDenied) {
                PermanentlyDeniedCard(onOpenSettings = { AppIntents.openAppSettings(context) })
            }
            RainAlertsPermissionButton()
            UnitSelector(selected = unit, onSelect = viewModel::onUnitSelected)

            when (val state = uiState) {
                WeatherUiState.Loading -> LoadingContent()
                WeatherUiState.Empty -> EmptyContent()
                is WeatherUiState.Error -> ErrorContent(state.error, onRetry = viewModel::retry)
                is WeatherUiState.Success -> ForecastContent(
                    state = state,
                    onRetry = viewModel::retry,
                    onNoMapsApp = { message -> scope.launch { snackbarHostState.showSnackbar(message) } }
                )
            }

            Text(
                text = stringResource(R.string.shake_hint),
                style = MaterialTheme.typography.bodySmall,
                modifier = Modifier.align(Alignment.CenterHorizontally)
            )
            Text(
                text = stringResource(R.string.data_attribution),
                style = MaterialTheme.typography.bodySmall,
                modifier = Modifier.align(Alignment.CenterHorizontally)
            )
        }
    }

    if (showRationale) {
        // Antes de pedir el permiso se explica para qué se usa.
        AlertDialog(
            onDismissRequest = { showRationale = false },
            title = { Text(stringResource(R.string.location_rationale_title)) },
            text = { Text(stringResource(R.string.location_rationale_text)) },
            confirmButton = {
                TextButton(onClick = {
                    showRationale = false
                    locationLauncher.launch(LOCATION_PERMISSION)
                }) { Text(stringResource(R.string.continue_label)) }
            },
            dismissButton = {
                TextButton(onClick = { showRationale = false }) { Text(stringResource(R.string.not_now)) }
            }
        )
    }
}

@Composable
private fun SearchSection(
    searchState: SearchState,
    onQueryChange: (String) -> Unit,
    onSearch: () -> Unit,
    onUseLocation: () -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedTextField(
            value = searchState.query,
            onValueChange = onQueryChange,
            label = { Text(stringResource(R.string.search_label)) },
            singleLine = true,
            isError = searchState.error != null,
            supportingText = if (searchState.error != null) {
                { Text(queryErrorMessage(searchState.error)) }
            } else {
                null
            },
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            keyboardActions = KeyboardActions(onSearch = { onSearch() }),
            modifier = Modifier.fillMaxWidth()
        )
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = onSearch) { Text(stringResource(R.string.search_button)) }
            OutlinedButton(onClick = onUseLocation) { Text(stringResource(R.string.use_my_location)) }
        }
    }
}

@Composable
private fun queryErrorMessage(error: QueryError): String = when (error) {
    QueryError.EMPTY -> stringResource(R.string.query_error_empty)
    QueryError.TOO_SHORT -> stringResource(R.string.query_error_too_short, WeatherViewModel.MIN_QUERY_LENGTH)
    QueryError.TOO_LONG -> stringResource(R.string.query_error_too_long, WeatherViewModel.MAX_QUERY_LENGTH)
    QueryError.INVALID_CHARS -> stringResource(R.string.query_error_invalid_chars)
    QueryError.NOT_FOUND -> stringResource(R.string.query_error_not_found)
}

@Composable
private fun PermanentlyDeniedCard(onOpenSettings: () -> Unit) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(stringResource(R.string.location_permanently_denied))
            OutlinedButton(onClick = onOpenSettings) { Text(stringResource(R.string.open_settings)) }
        }
    }
}

/** Paso 7: en Android 13+ hay que pedir POST_NOTIFICATIONS para el aviso de lluvia. */
@Composable
private fun RainAlertsPermissionButton() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return
    val context = LocalContext.current
    var granted by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
                PackageManager.PERMISSION_GRANTED
        )
    }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        granted = it
    }
    if (!granted) {
        TextButton(onClick = { launcher.launch(Manifest.permission.POST_NOTIFICATIONS) }) {
            Text(stringResource(R.string.enable_rain_alerts))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun UnitSelector(selected: TemperatureUnit, onSelect: (TemperatureUnit) -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        FilterChip(
            selected = selected == TemperatureUnit.CELSIUS,
            onClick = { onSelect(TemperatureUnit.CELSIUS) },
            label = { Text(stringResource(R.string.unit_celsius)) }
        )
        FilterChip(
            selected = selected == TemperatureUnit.FAHRENHEIT,
            onClick = { onSelect(TemperatureUnit.FAHRENHEIT) },
            label = { Text(stringResource(R.string.unit_fahrenheit)) }
        )
    }
}

// ---------------------------- Estados ----------------------------

@Composable
private fun LoadingContent() {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        CircularProgressIndicator()
        Text(stringResource(R.string.loading))
    }
}

@Composable
private fun EmptyContent() {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Text(stringResource(R.string.empty_title), style = MaterialTheme.typography.titleMedium)
        Text(stringResource(R.string.empty_text))
    }
}

@Composable
private fun ErrorContent(error: WeatherError, onRetry: () -> Unit) {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.errorContainer),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(errorMessage(error), color = MaterialTheme.colorScheme.onErrorContainer)
            Button(onClick = onRetry) { Text(stringResource(R.string.retry)) }
        }
    }
}

@Composable
fun errorMessage(error: WeatherError): String = when (error) {
    WeatherError.NoConnection -> stringResource(R.string.error_no_connection)
    WeatherError.Timeout -> stringResource(R.string.error_timeout)
    is WeatherError.Server -> stringResource(R.string.error_server, error.httpCode)
    WeatherError.Malformed -> stringResource(R.string.error_malformed)
    WeatherError.ConnectionProblem -> stringResource(R.string.error_connection)
    WeatherError.LocationUnavailable -> stringResource(R.string.error_location)
}

@Composable
private fun ForecastContent(
    state: WeatherUiState.Success,
    onRetry: () -> Unit,
    onNoMapsApp: (String) -> Unit
) {
    val forecast = state.forecast
    val context = LocalContext.current
    val locale = LocalConfiguration.current.locales[0]
    val placeName = if (forecast.place.isCurrentLocation) {
        stringResource(R.string.my_location)
    } else {
        forecast.place.name
    }
    val noMapsMessage = stringResource(R.string.no_maps_app)

    state.refreshError?.let { ErrorContent(it, onRetry) }

    Card(modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(placeName, style = MaterialTheme.typography.titleLarge)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(forecast.current.condition.icon, fontSize = 48.sp)
                Spacer(Modifier.width(12.dp))
                Text(
                    text = temperatureText(forecast.current.temperature),
                    fontSize = 56.sp,
                    fontWeight = FontWeight.Light
                )
            }
            Text(stringResource(forecast.current.condition.label))
            if (state.isFromCache) {
                Text(
                    text = stringResource(R.string.last_updated, formatTime(forecast.fetchedAtMillis, locale)),
                    style = MaterialTheme.typography.bodySmall
                )
            }
            rememberPressureHpa()?.let { hPa ->
                Text(stringResource(R.string.pressure, hPa), style = MaterialTheme.typography.bodySmall)
            }
        }
    }

    Card(modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) {
            forecast.days.forEachIndexed { index, day ->
                if (index > 0) HorizontalDivider()
                DayRow(day, dayLabel(day.date, index, locale))
            }
        }
    }

    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Button(onClick = {
            AppIntents.shareText(context, buildShareText(context, forecast, placeName, locale))
        }) { Text(stringResource(R.string.share)) }
        OutlinedButton(onClick = {
            val opened = AppIntents.openInMaps(
                context, forecast.place.latitude, forecast.place.longitude, placeName
            )
            if (!opened) onNoMapsApp(noMapsMessage)
        }) { Text(stringResource(R.string.see_on_map)) }
    }
}

@Composable
private fun DayRow(day: DayForecast, label: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, modifier = Modifier.weight(1f))
        Text(day.condition.icon, modifier = Modifier.padding(horizontal = 8.dp))
        Text(
            text = stringResource(R.string.rain_probability, day.rainProbability),
            modifier = Modifier.padding(horizontal = 8.dp)
        )
        Text(
            stringResource(
                R.string.max_min,
                temperatureText(day.maxTemperature),
                temperatureText(day.minTemperature)
            )
        )
    }
}

@Composable
private fun temperatureText(value: Double): String =
    stringResource(R.string.temperature_degrees, value.roundToInt())

@Composable
private fun dayLabel(date: LocalDate, index: Int, locale: Locale): String =
    if (index == 0) {
        stringResource(R.string.today)
    } else {
        date.dayOfWeek.getDisplayName(TextStyle.SHORT, locale).replaceFirstChar { it.titlecase(locale) }
    }

private fun formatTime(millis: Long, locale: Locale): String =
    DateTimeFormatter.ofLocalizedTime(FormatStyle.SHORT)
        .withLocale(locale)
        .format(Instant.ofEpochMilli(millis).atZone(ZoneId.systemDefault()))

/** Paso 5: el texto compartido sale de strings.xml con argumentos y no lleva coordenadas. */
private fun buildShareText(context: Context, forecast: Forecast, placeName: String, locale: Locale): String {
    fun temp(value: Double) = context.getString(R.string.temperature_degrees, value.roundToInt())
    val tomorrow = forecast.days.getOrNull(1) ?: forecast.days.first()
    return context.getString(
        R.string.share_text,
        placeName,
        temp(forecast.current.temperature),
        context.getString(forecast.current.condition.label).lowercase(locale),
        context.getString(tomorrow.condition.label).lowercase(locale),
        tomorrow.rainProbability
    )
}

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}
