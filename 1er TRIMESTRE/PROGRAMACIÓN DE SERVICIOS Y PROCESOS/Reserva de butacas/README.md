# Reserva de butacas

Una sala de cine con 40 butacas compartidas entre los clientes de un servidor local. Puedes reservar o cancelar desde el navegador y ver el cambio en las demás ventanas. El proyecto practica hilos, sincronización y comunicación cliente-servidor para PSP.

## Abrir en Windows

Con Python 3 instalado, haz doble clic en **Abrir Reserva de butacas.cmd**. También puedes ejecutar `py -3 servidor.py` desde esta carpeta y abrir [la sala](http://127.0.0.1:5074). La aplicación usa la biblioteca estándar de Python.

## Demostración

1. Pulsa **Abrir otro cliente** y coloca las dos ventanas en paralelo. Cada página muestra su número de cliente.
2. Pulsa **Competir por B4** en la primera ventana. Debe mostrar que espera al segundo cliente. Pulsa el mismo botón en la otra ventana.
3. Comprueba que una ventana confirma la reserva y la otra indica quién consiguió B4. Ambas seleccionan B4 para que puedas verla.
4. Pulsa **Cancelar reserva** desde el titular. B4 vuelve a estar disponible en las dos ventanas.
5. Prueba una reserva normal con otra butaca usando el plano y el botón **Reservar butaca**.

## Qué hace el servidor

- `servidor.py` atiende cada petición HTTP en un hilo mediante `ThreadingHTTPServer`. El navegador se identifica con una sesión propia por página.
- `Sala.cambiar` y la prueba de B4 llaman a `Sala._reservar` con el mismo bloqueo. Consultar si la butaca está libre y registrar al titular ocurre dentro de la misma sección crítica.
- `Sala.competir` coloca dos peticiones de clientes distintos en una barrera. Los dos hilos salen de la barrera cuando ambos han llegado. Después adquieren el bloqueo de la sala de uno en uno. El primero registra B4 y el segundo recibe HTTP 409.
- Cada navegador mantiene una consulta de estado en espera. Al cambiar una reserva, `Condition.notify_all()` despierta esas consultas y el plano se actualiza sin recargar.
- Las reservas se guardan en memoria durante la ejecución. Al reiniciar el servidor, la sala vuelve a estar libre. La sesión se conserva al recargar la misma pestaña. Cierra la aplicación con Ctrl+C en la terminal.
