# Mensajes y avisos

Mensajes que muestra Alfredo, su causa y qué hacer. Los errores de formulario aparecen en rojo dentro del panel; los avisos generales, abajo a la derecha.

## Formularios de clientes y productos

| Mensaje | Causa | Qué hacer |
|---|---|---|
| Completa el campo *X*. | Falta un campo obligatorio | Rellénalo y vuelve a guardar |
| Introduce un email válido. | El email no tiene formato `nombre@dominio.ext` | Corrígelo |
| Introduce una dirección web completa (https://...). | La web no es una URL | Escribe la dirección completa |
| La web debe empezar por http:// o https://. | Otro protocolo | Usa http o https |
| Revisa *X*: introduce un número válido, como mínimo *n*. | Número negativo o con decimales no permitidos | Corrige el valor |
| Selecciona *X*. | Opción no válida en un desplegable | Elige una opción de la lista |
| No se puede eliminar un cliente con pedidos asociados. | El cliente tiene pedidos | Consérvalo; desmarca **Cliente activo** |
| No se puede eliminar un producto con pedidos asociados. | El producto está en algún pedido | Desmarca **Disponible** |
| El stock total de *X* no puede ser inferior a las *n* unidades reservadas. | Has bajado el stock por debajo de lo reservado | Sube el stock o libera reservas |
| El registro ya no existe. | Otro proceso lo eliminó | Cierra el panel y recarga la lista |

## Pedidos

| Mensaje | Causa | Qué hacer |
|---|---|---|
| Selecciona un cliente existente. | No has elegido cliente | Elige uno |
| Añade al menos un producto. | El pedido no tiene líneas | Añade un producto |
| No repitas un producto: ajusta su cantidad en una sola línea. | El mismo producto está en dos líneas | Quita una y suma la cantidad |
| Las cantidades deben ser números enteros mayores que cero. | Cantidad 0, negativa o decimal | Corrígela |
| Stock insuficiente de *X*: quedan *n* unidades disponibles. | Pides más de lo disponible | Reduce la cantidad o aumenta el stock |
| *X* no está disponible para nuevos pedidos. | El producto está fuera de venta | Elige otro o vuelve a ponerlo en venta |
| Uno de los productos ya no existe. | Se eliminó un producto mientras editabas | Quita esa línea |
| Introduce una fecha válida. | Fecha vacía o incorrecta | Elige una fecha |
| Solo se pueden preparar pedidos confirmados. | El pedido ya no está confirmado | Confírmalo antes de prepararlo |
| **Pedido guardado** (aviso) | El pedido se ha guardado | — |

## Informes

| Mensaje | Causa | Qué hacer |
|---|---|---|
| No hay datos para estos filtros | Ningún registro cumple los filtros | Amplía las fechas, elige *Todos los estados* o pulsa **Restablecer filtros** |
| La fecha inicial no puede ser posterior a la fecha final. | **Desde** es posterior a **Hasta** | Corrige el rango |
| Has cambiado los filtros. Pulsa «Generar informe»… | La vista previa no corresponde a los filtros | Vuelve a generar |
| No se ha podido cargar pdfmake / Chart.js… | Falta la carpeta `lib/` o la página se abrió sin servidor | Consulta [Solución de problemas](../admin/problemas.md#los-informes-no-se-generan) |
| **Informe generado** / **Exportación preparada** (avisos) | Acción completada | — |
| **Sin datos** (aviso) | Igual que «No hay datos para estos filtros» | — |

## Copias de seguridad

| Mensaje | Causa | Qué hacer |
|---|---|---|
| El archivo no es un JSON válido. | El archivo está dañado o no es JSON | Elige el archivo `alfredo-copia.json` correcto |
| El archivo no contiene una copia de Alfredo. | JSON con otra estructura | Usa una copia descargada desde Configuración |
| La copia no es compatible: se esperaba la versión 1 del formato. | Copia de otra versión | Consulta el [formato de la copia](../datos/almacenamiento.md#formato-de-la-copia-de-seguridad) |
| La copia no incluye la lista de *X*. | Falta clientes, productos o pedidos | Usa una copia completa |
| Revisa los *X* de la copia: … | Algún registro no supera las validaciones | Corrige el archivo o usa otra copia |
| El pedido #*n* pertenece a un cliente que no está en la copia. | Referencia rota | La copia está incompleta o editada a mano |
| El stock de *X* (*n*) es inferior a sus *m* unidades reservadas. | Stock incoherente con los pedidos confirmados | Corrige la copia |
| El navegador no ha permitido guardar la copia. No se ha modificado ningún dato. | Almacenamiento lleno o bloqueado | Consulta [Solución de problemas](../admin/problemas.md#no-se-guardan-los-cambios) |

## Almacenamiento y carga

| Mensaje | Causa | Qué hacer |
|---|---|---|
| No se han guardado los cambios. Comprueba que el navegador permita el almacenamiento local… | El navegador bloquea `localStorage` o no tiene espacio | Ver [Solución de problemas](../admin/problemas.md#no-se-guardan-los-cambios) |
| No se pudieron recuperar los *X* guardados… (aviso **Revisa el almacenamiento**) | Los datos guardados están dañados | Se muestran los iniciales; restaura una copia |
| No se pudieron cargar los orígenes de datos | Página abierta como archivo (`file://`) | Ábrela con `npm start` |

## Asistente

| Mensaje | Causa | Qué hacer |
|---|---|---|
| No se ha podido conectar con Ollama… | Ollama no está en ejecución | Inícialo; ver [Configuración](../admin/configuracion.md#asistente-ollama) |
| El modelo … no está disponible en Ollama… | Falta el modelo | `ollama pull phi4-mini:latest` |
| Ollama ha superado el tiempo de espera… | El modelo tarda más de 180 s | Vuelve a intentarlo o usa un equipo más potente |
| El mensaje admite un máximo de 4000 caracteres. | Mensaje demasiado largo | Acórtalo |

La especificación completa de las respuestas de error del asistente está en [API del asistente](../desarrollo/api.md).
