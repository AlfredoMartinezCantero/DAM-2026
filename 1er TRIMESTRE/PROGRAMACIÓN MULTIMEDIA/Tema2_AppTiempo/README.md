# App del tiempo · Tarea Tema 2 (Programación Multimedia)

App Android en Kotlin + Jetpack Compose que muestra la previsión de Open-Meteo para una ciudad o para tu ubicación.

## Cómo abrirla
1. Android Studio → **Open** → esta carpeta (la que contiene `settings.gradle.kts`).
2. Deja que haga el *Gradle Sync* (descarga Gradle 8.11.1 y las dependencias).
3. Ejecuta en un emulador con Google Play Services (necesario para Fused Location) o en el móvil.

## Estructura
```
app/src/main/java/com/alfredo/apptiempo/
├── MainActivity.kt          Activity única, monta la pantalla Compose
├── WeatherApp.kt            Application + AppContainer (dependencias), programa el WorkManager
├── domain/                  Modelo (Forecast, Place, WeatherCondition) y errores (WeatherError)
├── data/
│   ├── remote/              Retrofit: OpenMeteoApi, DTO, NetworkModule (OkHttp, timeouts, logs)
│   ├── local/               Room: caché de la última previsión
│   ├── prefs/               DataStore: unidades y último sitio
│   └── WeatherRepository.kt Única puerta a los datos; traduce excepciones a WeatherError
├── location/                Fused Location Provider (COARSE)
├── sensors/                 Agitar para actualizar y barómetro
├── intents/                 Compartir, mapa y ajustes de la app
├── work/                    RainCheckWorker + notificación de lluvia
└── ui/                      WeatherViewModel (4 estados) y WeatherScreen
```

## Pruebas rápidas
- **Errores:** modo avión → mensaje «sin conexión» → quitar modo avión → Reintentar.
- **Ubicación:** emulador → *Extended controls → Location* para fijar una posición.
- **Agitar:** *Extended controls → Virtual sensors → Accelerometer* y mover el móvil virtual rápido.
- **Aviso de lluvia sin esperar 6 h:** *App Inspection → Background Task Inspector* o
  `adb shell cmd jobscheduler run -f com.alfredo.apptiempo 0` (el id del job puede variar). Para forzar el aviso, baja `RAIN_THRESHOLD` en `RainCheckWorker` temporalmente.

Datos: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).
