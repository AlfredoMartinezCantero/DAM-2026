# Asistente IA

El asistente responde dudas sobre el uso de Alfredo y puede **preparar el borrador de un cliente nuevo** a partir de un texto. Funciona con un modelo de lenguaje **local** (Ollama), así que necesita que el administrador lo haya [configurado](../admin/configuracion.md#asistente-ollama).

![Panel del asistente abierto, con el campo de mensaje y los botones Dictar, Nueva conversación y Enviar](../img/capturas/asistente.png)

## Hacer una pregunta

1. Pulsa **✦ Asistente IA**, en la esquina inferior derecha.
2. Escribe tu pregunta y pulsa ++enter++ o **Enviar**. Con ++shift+enter++ añades una línea nueva.
3. La primera respuesta puede tardar mientras se carga el modelo. Pulsa **Cancelar** si no quieres esperar; el texto se conserva.

El asistente recuerda los **últimos 6 intercambios** mientras la página esté abierta. **Nueva conversación** o recargar la página los borra. La conversación no se guarda en ningún sitio.

## Preparar un cliente

Escribe, por ejemplo: *«Crea un cliente llamado Nora Sánchez, email nora@example.com, teléfono 612345678, empresa Ejemplo SL»*.

1. El asistente responde con el botón **Revisar nuevo cliente**.
2. Púlsalo: se abre el formulario de Clientes con los datos extraídos.
3. Revisa y corrige los campos y pulsa **Guardar cliente**. Solo entonces se crea el cliente.

!!! warning "Revisa siempre el borrador"
    La extracción la hace una IA y puede contener errores. El asistente **no consulta ni modifica tus registros**: no conoce tu stock ni tus pedidos, y no guarda nada sin que lo confirmes.

## Dictado por voz

Pulsa **Dictar**, permite el uso del micrófono y habla en español. El texto se inserta en el mensaje; pulsa **Detener**, revísalo y después **Enviar**. El dictado lo gestiona el navegador y puede usar un servicio externo. Si tu navegador no lo admite, el botón aparece desactivado.

## Mover el panel

Arrastra el botón flotante o la cabecera del panel para cambiarlos de sitio. Con el teclado, enfócalos y usa las flechas (++shift++ para pasos mayores) o ++home++ para volver a la posición inicial. La posición se recuerda en este navegador.
