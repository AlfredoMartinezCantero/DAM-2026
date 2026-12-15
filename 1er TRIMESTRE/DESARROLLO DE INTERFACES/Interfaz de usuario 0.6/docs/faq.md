# Preguntas frecuentes

## Datos

??? question "¿Dónde se guardan mis datos?"
    En el almacenamiento local (`localStorage`) del navegador que usas, en tu equipo. No se envían a ningún servidor. Consulta [Almacenamiento local](datos/almacenamiento.md).

??? question "¿Puedo usar Alfredo en dos ordenadores con los mismos datos?"
    No hay sincronización. Puedes llevar los datos de uno a otro con una [copia de seguridad](admin/administracion.md#hacer-una-copia-de-seguridad) y [restaurarla](admin/administracion.md#restaurar-una-copia) en el otro.

??? question "He borrado los datos del navegador. ¿Puedo recuperarlos?"
    Solo si tienes una copia de seguridad. Por eso conviene descargarla con frecuencia.

??? question "¿Por qué no puedo eliminar un cliente?"
    Porque tiene pedidos. Así no se pierde el historial de ventas. Desmarca **Cliente activo** para dejar de usarlo.

## Pedidos y stock

??? question "¿Qué diferencia hay entre stock total, reservado y disponible?"
    - **Total**: unidades que tienes en el almacén.
    - **Reservado**: unidades de pedidos **confirmados**.
    - **Disponible**: total − reservado. Es lo que puedes vender en un pedido nuevo.

    Más detalles en [Productos](usuario/productos.md).

??? question "¿Un pedido pendiente reserva stock?"
    No. Solo los confirmados. Al cancelarlo o volver a pendiente, la reserva se libera.

??? question "Si cambio el precio de un producto, ¿cambian los pedidos anteriores?"
    No. Cada línea guarda el precio del momento en que se guardó el pedido.

??? question "¿Los importes incluyen IVA?"
    No. Alfredo no calcula impuestos ni descuentos.

## Informes

??? question "El informe dice «No hay datos para estos filtros»"
    Ningún pedido cumple los filtros. Amplía las fechas o elige *Todos los estados*. Si estás probando, pulsa **Cargar pedidos de ejemplo**.

??? question "¿En qué formatos puedo exportar un informe?"
    PDF, Excel, CSV y HTML. También puedes imprimirlo. Ver [Informes](usuario/informes.md#imprimir-y-exportar).

## Asistente

??? question "¿El asistente necesita Internet?"
    No. Usa un modelo de Ollama en tu propio equipo. Solo el **dictado de voz** puede necesitar Internet, según el navegador.

??? question "¿El asistente puede ver o cambiar mis datos?"
    No. Solo recibe lo que escribes. Puede preparar un **borrador** de cliente, pero eres tú quien lo revisa y lo guarda.

??? question "¿Qué hago si el asistente no responde?"
    Comprueba que Ollama está en marcha y que el modelo está descargado. Ver [Solución de problemas](admin/problemas.md#el-asistente-no-responde).

## Ayuda y acceso

??? question "¿Cómo consulto la ayuda sin salir de la aplicación?"
    Pulsa ++f1++ o el botón **?** de la cabecera. Ver [Primeros pasos](usuario/primeros-pasos.md#la-ayuda-de-cada-pantalla).

??? question "¿Tengo que iniciar sesión?"
    No. La pantalla de acceso es una demostración. Alfredo no tiene usuarios ni contraseñas. Ver [Usuarios y acceso](admin/administracion.md#usuarios-y-acceso).

??? question "¿Puedo usar Alfredo solo con el teclado?"
    Sí. Consulta los [atajos de teclado](referencia/atajos.md) y la página de [accesibilidad](accesibilidad.md).
