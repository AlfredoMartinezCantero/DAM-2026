package com.alfredo.apptiempo

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import com.alfredo.apptiempo.ui.WeatherScreen
import com.alfredo.apptiempo.ui.WeatherViewModel
import com.alfredo.apptiempo.ui.theme.AppTiempoTheme

class MainActivity : ComponentActivity() {

    // El ViewModel sobrevive al giro y al cambio de idioma: el estado no se pierde.
    private val viewModel: WeatherViewModel by viewModels { WeatherViewModel.Factory }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            AppTiempoTheme {
                WeatherScreen(viewModel)
            }
        }
    }
}
