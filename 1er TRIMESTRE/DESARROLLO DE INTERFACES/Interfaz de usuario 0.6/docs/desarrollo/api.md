# API del asistente

El asistente usa un único punto de acceso, **`POST /api/chat.php`**, descrito con **OpenAPI 3.0** en [`openapi.yaml`](../api/openapi.yaml).

[Abrir la especificación interactiva (Swagger UI)](../api/swagger/index.html){ .md-button .md-button--primary }
[Descargar openapi.yaml](../api/openapi.yaml){ .md-button }

!!! note "Probar la API"
    El botón **Try it out** de Swagger UI solo está activo si abres esta ayuda desde la aplicación en marcha (`http://127.0.0.1:8766/ayuda/`), con Ollama en ejecución.

## Resumen

| | |
|---|---|
| Método y ruta | `POST /api/chat.php` |
| Petición | `application/json`, como máximo 1 MiB |
| Respuesta | JSON `{ "respuesta": string, "accion": object \| null }`, también en los errores |
| Implementaciones | `api/chat.cjs` (Node) y `api/chat.php` (PHP), con el mismo contrato |
| Configuración | `api/ollama.json`, `api/chat-politica.json`, `api/chat-formato.json` |

## Petición

```json
{
  "mensaje": "Crea un cliente llamado Lucía Pérez Gómez, email lucia@ejemplo.es",
  "historial": [
    { "role": "user", "content": "Hola" },
    { "role": "assistant", "content": "¡Hola! ¿En qué te ayudo?" }
  ]
}
```

| Campo | Tipo | Reglas |
|---|---|---|
| `mensaje` | string | Obligatorio, no vacío, máximo 4000 caracteres |
| `historial` | array | Opcional. Máximo 12 elementos, número par, alternando `user` y `assistant` |

## Respuesta

```json
{
  "respuesta": "He preparado un borrador de cliente. Pulsa «Revisar nuevo cliente»…",
  "accion": {
    "tipo": "preparar_cliente",
    "datos": { "nombre": "Lucía", "apellidos": "Pérez Gómez", "email": "lucia@ejemplo.es",
               "telefono": "", "empresa": "", "observaciones": "" }
  }
}
```

La interfaz muestra `respuesta` como texto y, si llega `accion`, ofrece **Revisar nuevo cliente**, que abre el formulario relleno **sin guardarlo**.

## Códigos de estado

| Código | Cuándo |
|---|---|
| 200 | Respuesta del modelo o respuesta fija verificada |
| 400 | Mensaje vacío o demasiado largo, historial incorrecto o JSON no válido |
| 405 | Método distinto de POST (cabecera `Allow: POST`) |
| 413 | Petición mayor de 1 MiB |
| 415 | Tipo de contenido distinto de `application/json` |
| 500 | Error inesperado |
| 502 | Ollama no disponible, modelo no instalado o respuesta incorrecta |
| 503 | Solo PHP: falta la extensión cURL |
| 504 | Ollama ha superado el tiempo de espera |

## Ejemplo con curl

```bash
curl -s http://127.0.0.1:8766/api/chat.php \
  -H "Content-Type: application/json" \
  -d '{"mensaje":"¿Qué puedes hacer?"}'
```

Devuelve la respuesta fija de capacidades sin llamar al modelo, así que funciona aunque Ollama esté parado.

## Seguridad

- El servidor escucha solo en `127.0.0.1`.
- El asistente **no tiene acceso** a los datos: solo recibe el texto que escribe el usuario.
- Se validan método, tipo, tamaño, estructura y roles del historial, y la salida del modelo antes de devolverla.
- La respuesta se pinta como texto (`textContent`), nunca como HTML.
