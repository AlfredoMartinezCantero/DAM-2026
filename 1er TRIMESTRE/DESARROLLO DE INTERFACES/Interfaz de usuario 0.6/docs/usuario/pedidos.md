---
pantalla: pedidos
---

# Pedidos

Un pedido reúne un cliente, una fecha, un estado y una o varias líneas de productos con su cantidad. El estado decide si el pedido reserva stock.

<!-- ayuda:inicio -->
- **Pendiente**: no reserva stock. Se comprueba de nuevo al confirmarlo.
- **Confirmado**: reserva sus unidades y aparece en el tablero de Preparación.
- **Cancelado**: no reserva nada. Se conserva en el historial.
- Cada producto va en **una sola línea**, con cantidad entera. El desplegable indica las unidades disponibles.
- El total se calcula al momento, sin impuestos ni descuentos.
- **Preparar pedido** (en los confirmados) abre la lista de comprobación de la preparación.
<!-- ayuda:fin -->

![Pantalla Pedidos con indicadores, filtro por estado y la tabla con la columna de preparación](../img/capturas/pedidos.png)

## Crear un pedido

1. Pulsa **+ Nuevo pedido**.
2. Elige el **Cliente**. La **Fecha** es la de hoy; puedes cambiarla.
3. Elige el **Estado**: *pendiente* si aún no está cerrado o *confirmado* para reservar el stock.
4. En **Productos**, elige un producto y escribe la **Cantidad**. Bajo cada línea verás el precio por unidad y el subtotal.
5. Para añadir otro producto, pulsa **+ Añadir producto**. Para quitar una línea, pulsa **Quitar**.
6. Revisa el **Total** y pulsa **Guardar pedido**.

El paso a paso completo, con capturas, está en el [tutorial](../tutoriales/pedido-a-informe.md#parte-1-registrar-el-pedido).

## Estados y reservas de stock

| Cambio | Efecto en el stock |
|---|---|
| Crear como **pendiente** | Ninguno. Se comprueba que haya stock suficiente |
| Crear como **confirmado** | Reserva las unidades de cada línea |
| De pendiente a **confirmado** | Reserva las unidades, si siguen disponibles |
| Editar un **confirmado** | Sustituye la reserva anterior por la nueva |
| A **pendiente** o **cancelado** | Libera la reserva y reinicia la preparación |
| **Eliminar** el pedido | Libera la reserva |

!!! info "Precios guardados"
    Al guardar, cada línea conserva el nombre y el precio del producto en ese momento. Si después cambias el catálogo, el pedido no cambia.

## Editar o eliminar un pedido

- Pulsa la fila o su botón **Editar** para modificarlo.
- **Eliminar** pide confirmación y libera la reserva.

Si cambias la **cantidad** de una línea ya preparada, esa línea se desmarca para comprobarla otra vez. Si cambias el **cliente** o pasas el pedido a pendiente o cancelado, la preparación vuelve a empezar.

## Filtrar por estado

El desplegable **Estado** de la tabla muestra solo los pedidos pendientes, confirmados o cancelados. La columna **Preparación** indica el avance de los confirmados: *Por preparar*, *1 de 2 preparadas* o *Listo para recoger*.
