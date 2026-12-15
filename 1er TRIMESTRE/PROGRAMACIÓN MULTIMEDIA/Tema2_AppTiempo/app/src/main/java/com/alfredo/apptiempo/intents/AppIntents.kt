package com.alfredo.apptiempo.intents

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import com.alfredo.apptiempo.R

/** Paso 5: intents implícitos (compartir, mapa) y hacia los ajustes del sistema. */
object AppIntents {

    /** ACTION_SEND con selector: el usuario elige la app. Solo texto, sin coordenadas. */
    fun shareText(context: Context, text: String) {
        val send = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, text)
        }
        context.startActivity(Intent.createChooser(send, context.getString(R.string.share_chooser_title)))
    }

    /**
     * Abre las coordenadas en la app de mapas que tenga el usuario (URI geo:).
     * Devuelve false si no hay ninguna: se captura ActivityNotFoundException y la app no se cierra.
     */
    fun openInMaps(context: Context, latitude: Double, longitude: Double, label: String): Boolean {
        val uri = Uri.parse("geo:$latitude,$longitude?q=$latitude,$longitude(${Uri.encode(label)})")
        return try {
            context.startActivity(Intent(Intent.ACTION_VIEW, uri))
            true
        } catch (e: ActivityNotFoundException) {
            false
        }
    }

    /** Para cuando el permiso se denegó para siempre: solo se puede activar desde los ajustes. */
    fun openAppSettings(context: Context) {
        val intent = Intent(
            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.fromParts("package", context.packageName, null)
        )
        context.startActivity(intent)
    }
}
