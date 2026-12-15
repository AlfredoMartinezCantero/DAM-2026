# Solución de problemas

Busca el síntoma y sigue los pasos en orden. Si no se resuelve, revisa la consola del navegador (++f12++ → **Consola**).

## La aplicación no abre

**Síntoma:** el navegador dice «No se puede acceder a este sitio» en `127.0.0.1:8766`.

1. Comprueba que la terminal con `npm start` sigue abierta y muestra `Alfredo: http://127.0.0.1:8766`.
2. Si aparece `EADDRINUSE`, el puerto está ocupado: cierra la otra instancia o usa otro puerto (`$env:PORT = 9000; npm start`). Recuerda que [cada puerto tiene sus propios datos](configuracion.md#servidor-local).
3. Si `npm` no se reconoce, instala Node.js y abre una terminal nueva.
4. Si PowerShell bloquea `npm.ps1`, usa `npm.cmd start`.

## «No se pudieron cargar los orígenes de datos»

**Causa:** la página se abrió como archivo (`file:///…/index.html`) o falta algún archivo de `data/`.

1. Abre siempre `http://127.0.0.1:8766`, no el archivo.
2. Comprueba que existen `data/clientes.json`, `productos.json`, `pedidos.json`, `menu.json` y `entidades.json`.

## No se guardan los cambios

**Síntoma:** aparece «No se han guardado los cambios…» o los datos desaparecen al recargar.

1. ¿Estás en una **ventana privada**? Allí el almacenamiento se borra al cerrarla.
2. Revisa que el navegador permita los datos de sitios para `127.0.0.1` (Configuración del navegador → Privacidad → Cookies y datos de sitios).
3. El almacenamiento puede estar lleno (unos 5 MB por sitio). Descarga una copia, pulsa **Restablecer datos iniciales** y vuelve a restaurarla.
4. ¿Has cambiado de puerto o de navegador? Los datos siguen en el anterior. Haz allí una copia y restáurala en el nuevo.

## Aviso «Revisa el almacenamiento»

**Causa:** los datos guardados no superan las validaciones (por ejemplo, se editaron a mano o vienen de otra versión). Alfredo muestra los datos iniciales y **no borra** la copia dañada hasta que guardes algún cambio.

1. No guardes nada todavía.
2. Si tienes una copia de seguridad, [restáurala](administracion.md#restaurar-una-copia).
3. Si no, puedes recuperar los datos manualmente: ++f12++ → **Aplicación** → **Almacenamiento local** → copia el valor de la clave `Alfredo.iu.….v1` y corrígelo con ayuda del [diccionario de datos](../datos/modelo.md#diccionario-de-datos).

## Los informes no se generan

**Síntoma:** «No se ha podido cargar pdfmake / Chart.js…» o la vista previa queda vacía.

1. Comprueba que existe la carpeta `lib/` con `pdfmake.min.js`, `vfs_fonts.js`, `chart.umd.min.js` y `xlsx.full.min.js`.
2. Si falta, ejecuta `npm ci` y `npm run lib`.
3. Recarga la página con ++ctrl+f5++.
4. Si aparece **No hay datos para estos filtros**, no es un error: amplía el rango de fechas o carga los pedidos de ejemplo.

## El PDF no se ve en la vista previa

Algunos navegadores bloquean los visores de PDF integrados. Usa el botón **PDF** para descargarlo y ábrelo con tu lector habitual. Para imprimir, usa **Imprimir** o imprime el archivo descargado.

## El asistente no responde

| Mensaje | Solución |
|---|---|
| No se ha podido conectar con Ollama… | Inicia Ollama (`ollama serve` o la aplicación de escritorio) |
| El modelo … no está disponible… | `ollama pull phi4-mini:latest` |
| Ollama ha superado el tiempo de espera… | La primera respuesta carga el modelo y tarda más. Vuelve a enviar el mensaje |
| Activa la extensión cURL de PHP… | Solo con Apache/PHP: activa `extension=curl` en `php.ini` |
| El chat no aparece | Comprueba que `js/chat.js` se carga (++f12++ → **Red**) |

## El dictado de voz no funciona

- El botón **Dictar** está desactivado: el navegador no tiene reconocimiento de voz (por ejemplo, Firefox). Usa Chrome o Edge, o escribe el mensaje.
- «Permiso denegado»: permite el micrófono en el icono del candado de la barra de direcciones.
- El reconocimiento de algunos navegadores necesita Internet aunque Ollama sea local.

## La ayuda no se abre o está desactualizada

1. Comprueba que existe `ayuda/index.html`. Si no, genera la documentación: `npm run docs`.
2. Si ++f1++ no hace nada, comprueba que el foco no está en la barra de direcciones: haz clic en la página y vuelve a probar. También puedes usar el botón **?** de la cabecera.
3. Si el panel dice «No hay ayuda específica para esta pantalla», falta `data/ayuda.json`: ejecuta `npm run docs:ayuda`.

## Restablecer el recorrido guiado

El recorrido de bienvenida solo se ofrece la primera vez. Para volver a verlo, ábrelo desde el panel de ayuda (**Iniciar recorrido**) o borra la clave `Alfredo.iu.recorrido.v1` en ++f12++ → **Aplicación** → **Almacenamiento local**.
