# Atlas GPX

Analizador local de rutas para Programación de Servicios y Procesos de 2.º DAM. Puedes importar una caminata, un recorrido en bici o cualquier otra actividad guardada en GPX. Cada archivo genera una tarea independiente. Dos trabajadores pueden analizar rutas diferentes al mismo tiempo.

## Abrir y probar en Windows

1. Con Python 3.11 o posterior instalado, haz doble clic en **Abrir Atlas GPX.cmd**. El lanzador prepara el entorno de Python en el primer arranque, inicia el servidor y dos trabajadores, y abre el panel en [127.0.0.1:8766](http://127.0.0.1:8766). La instalación inicial de la dependencia requiere conexión.
2. Pulsa **Cargar ejemplos**. En **Mis rutas** aparecerán tres GPX ilustrativos. Cada fila indica qué trabajador la procesó.
3. Abre **Paseo por el Turia**. Verás un recorrido de **3,48 km**, con **18 puntos**, **34 minutos** y **3 m de ascenso**. Acerca o arrastra el mapa y usa el botón de encuadre para volver al recorrido completo.
4. Abre **Orilla de la Albufera**. Este GPX contiene una ruta planificada con coordenadas. Puedes medir su distancia. La duración y el ascenso aparecen como **Sin datos** porque el archivo carece de horas y altitudes.
5. Usa **Importar GPX** para seleccionar tus archivos o **Importar una carpeta** para incorporar los GPX que contiene, incluidas sus subcarpetas. Pulsa Ctrl+C en la consola del lanzador para detener la aplicación.

El trazado, la escala y las métricas funcionan sin conexión después de la instalación. La casilla **Calles (en línea)** superpone cartografía de OpenStreetMap. Al activarla el navegador solicita las teselas de la zona visible al proveedor. [Uso de teselas de OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/)

### Arranque desde PowerShell

Desde la carpeta del proyecto puedes realizar a mano la preparación y el arranque.

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe iniciar.py
```

Si ya tienes el entorno preparado, basta con la última línea. `iniciar.py --sin-navegador` permite abrir el panel a mano.

## Qué pasa al importar un archivo

| Paso | Qué hace el programa | Dónde verlo |
| --- | --- | --- |
| Importar | El panel envía el nombre y el contenido del GPX por HTTP. El servidor identifica su contenido con SHA-256 y lo guarda en SQLite. Al importar el mismo contenido dos veces conserva una sola entrada y el nombre de la primera importación. | Botón **Importar GPX**, o cliente de terminal `master.py`. |
| Repartir | El servidor elige un trabajador con capacidad y le entrega el GPX por WebSocket. El equipo que lo procesa puede estar en otro ordenador. | `Broker.dispatch` en `server.py` y sección **Procesamiento**. |
| Analizar | El trabajador delega la lectura XML y el cálculo en un proceso de Python. Mientras calcula, la conexión sigue disponible para enviar señales periódicas al servidor. | `session` en `slave.py` y `analyze` en `gpx.py`. |
| Mostrar | El servidor guarda el resumen y las coordenadas. El panel actualiza la lista y pide el trazado de la ruta seleccionada. | **Mis rutas**, mapa y métricas. |

La colección, los resultados y el archivo original quedan en `datos/atlas.sqlite3`. El servidor recupera los trabajos pendientes al reiniciar. Al perder un trabajador, devuelve sus asignaciones a la cola. Cada asignación lleva un identificador para descartar respuestas antiguas. El límite predeterminado es de tres intentos. Un GPX inválido se marca directamente con el motivo del error.

## Qué mide

- **Distancia horizontal.** Suma las distancias de círculo máximo entre puntos consecutivos de cada segmento. Al cambiar de segmento empieza otro trazado y evita sumar el salto entre ambos.
- **Duración registrada.** Suma los intervalos dentro de cada segmento, incluidas las paradas que recoge el reloj. Si falta una hora necesaria o el tiempo retrocede dentro de un segmento, muestra **Sin datos**.
- **Ascenso acumulado.** Suma las diferencias positivas de altitud dentro de cada segmento. Si falta una altitud necesaria, muestra **Sin datos**. Las oscilaciones de un GPS pueden aumentar la cifra.
- **Formatos.** Admite tracks con `trk/trkseg/trkpt` y rutas planificadas con `rte/rtept`. Cuando el archivo contiene ambos, utiliza los tracks con puntos. Se requiere al menos un tramo con dos puntos. Los waypoints sueltos carecen de un recorrido ordenado.
- **Límites.** GPX en UTF-8, hasta 8 MiB y 100 000 puntos por archivo. Las tres rutas de la carpeta `ejemplos` contienen coordenadas ilustrativas para la demostración.

## Ver cómo se reparte el trabajo en clase

Cierra primero el lanzador si está usando los puertos. Abre tres terminales en esta carpeta.

**Terminal 1 · Servidor y panel**

```powershell
.\.venv\Scripts\python.exe server.py
```

Abre el panel e importa archivos nuevos. Mientras solo esté el servidor, verás las rutas **En cola**.

**Terminales 2 y 3 · Un trabajador en cada terminal**

```powershell
.\.venv\Scripts\python.exe slave.py --name equipo-A
```

```powershell
.\.venv\Scripts\python.exe slave.py --name equipo-B
```

Observa cómo se vacía la cola. Con ambos trabajadores conectados, importa otro grupo de archivos y consulta el equipo asignado a cada uno. Los archivos pequeños pueden terminar entre dos actualizaciones del panel. El nombre del trabajador permanece en la fila al finalizar.

**Importación por terminal.** Con el servidor y los trabajadores activos, el cliente acepta archivos o carpetas, espera sus resultados e imprime la distancia y el equipo que procesó cada ruta.

```powershell
.\.venv\Scripts\python.exe master.py ejemplos
```

**En varios ordenadores.** En una red local de confianza, configura la misma variable `LAB_TOKEN` en el servidor y los trabajadores. Arranca el servidor con `--host 0.0.0.0`. En el otro equipo, usa por ejemplo `slave.py --server ws://192.168.1.50:8765 --name portatil`, sustituyendo la IP por la del servidor. Abre el panel en el puerto 8766 de esa IP e introduce el token. Las conexiones de esta práctica utilizan HTTP y WebSocket sin cifrado.

## Comprobar los cálculos

```powershell
.\.venv\Scripts\python.exe -m unittest -v test_gpx
```

Las pruebas cubren el cálculo entre coordenadas conocidas, la separación de tramos, el cruce del antimeridiano, los tiempos incoherentes, la falta de medidas opcionales y el rechazo de datos inválidos.
