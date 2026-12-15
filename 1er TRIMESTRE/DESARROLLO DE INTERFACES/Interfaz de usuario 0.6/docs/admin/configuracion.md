# Configuración

Alfredo se configura en tres sitios: el **servidor** (variables de entorno), el **asistente** (`api/ollama.json`) y las **preferencias** de cada navegador (pantalla Configuración).

## Servidor local

| Ajuste | Cómo se cambia | Valor por defecto |
|---|---|---|
| Puerto | Variable de entorno `PORT` | `8766` |
| Dirección | Fija en `servidor.cjs` | `127.0.0.1` (solo este equipo) |

Ejemplo para arrancar en el puerto 9000:

=== "PowerShell"

    ```powershell
    $env:PORT = 9000; npm start
    ```

=== "Bash"

    ```bash
    PORT=9000 npm start
    ```

!!! info "Cada puerto tiene sus propios datos"
    El navegador guarda `localStorage` por origen (protocolo, dirección **y puerto**). Si cambias el puerto, verás los datos iniciales. Para llevarte tus datos, haz una [copia de seguridad](administracion.md#hacer-una-copia-de-seguridad) antes de cambiarlo y restáurala después.

El servidor escucha solo en `127.0.0.1` a propósito: otros equipos de la red no pueden acceder a tus datos ni al asistente.

## Asistente (Ollama)

El asistente es **opcional**. Sin Ollama, todo lo demás funciona y el chat muestra un aviso al enviar un mensaje.

1. Instala [Ollama](https://ollama.com/download) y déjalo en ejecución.
2. Descarga el modelo:

    ```powershell
    ollama pull phi4-mini:latest
    ```

3. Arranca Alfredo con `npm start` y abre **Asistente IA**.

La configuración está en `api/ollama.json`:

| Clave | Significado | Valor |
|---|---|---|
| `modelo` | Modelo de Ollama | `phi4-mini:latest` |
| `url` | Punto de acceso de Ollama | `http://127.0.0.1:11434/api/chat` |
| `timeoutSegundos` | Espera máxima por respuesta | `180` |
| `sistema` | Instrucciones generales del modelo | Texto en español |

Para usar otro modelo, descárgalo con `ollama pull` y cambia `modelo`. Reinicia el servidor después de editar el archivo. Los otros dos archivos de `api/` (`chat-politica.json` y `chat-formato.json`) definen qué puede responder el asistente y el formato de los borradores de cliente; solo deberías cambiarlos si modificas el código.

El navegador **nunca** se comunica con Ollama directamente: envía el mensaje a `/api/chat.php` y el servidor lo reenvía. La interfaz está documentada en [API del asistente](../desarrollo/api.md).

## Servidor web con PHP

Si publicas Alfredo en Apache (por ejemplo, XAMPP) en lugar de usar `npm start`:

1. Copia la carpeta dentro de `htdocs/`, por ejemplo `htdocs/alfredo/`.
2. Activa la extensión cURL en `php.ini` (`extension=curl`) y reinicia Apache.
3. Abre `http://localhost/alfredo/`.

`api/chat.php` hace lo mismo que el servidor de Node y lee los mismos archivos de configuración. Si falta cURL, el asistente responde con el error 503 «Activa la extensión cURL de PHP».

## Preferencias de usuario

Se cambian en la pantalla **Configuración** y se guardan en este navegador (`Alfredo.iu.preferencias.v1`).

| Preferencia | Efecto | Por defecto |
|---|---|---|
| Tablas compactas | Reduce la altura de las filas de todas las tablas | Desactivada |
| Umbral de stock bajo | Marca en ámbar los productos con ese número de unidades disponibles o menos. También lo usa el subinforme de stock bajo | `5` |

Restaurar una copia de seguridad o restablecer los datos **no** cambia las preferencias.

## Documentación

La ayuda se publica en `ayuda/` y la aplicación la enlaza con rutas relativas (`ayuda/…`). Si la mueves a otra dirección, cambia la constante `BASE_AYUDA` de `js/ayuda.js`. Cómo regenerarla: [Cómo se genera esta documentación](../desarrollo/documentacion.md).
