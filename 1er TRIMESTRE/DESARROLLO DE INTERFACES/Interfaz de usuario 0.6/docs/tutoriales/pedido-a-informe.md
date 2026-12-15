# Tutorial: del pedido al informe

En este tutorial registrarás un pedido, lo prepararás para su recogida y generarás un **informe de ventas** en PDF con ese pedido incluido. Recorre las tres partes principales de Alfredo: pedidos, preparación e informes.

| | |
|---|---|
| **Duración** | 10 minutos |
| **Necesitas** | Alfredo abierto en el navegador ([instalación](../admin/instalacion.md)) |
| **Resultado** | Un pedido confirmado y preparado, y un PDF con las ventas de la clienta agrupadas por mes |

!!! tip "Antes de empezar: datos de ejemplo"
    Para que el informe tenga contenido, abre **Informes** y pulsa **Cargar pedidos de ejemplo**. Se guardan 24 pedidos y 4 clientes de ejemplo, entre ellos **Marta Ruiz Soler**, a la que usaremos en el tutorial. Si ya tienes pedidos, el botón no aparece: usa cualquier cliente tuyo.

## Parte 1. Registrar el pedido

1. En el menú lateral, pulsa **Pedidos**.
2. Pulsa **+ Nuevo pedido**, en la cabecera. Se abre el formulario en un panel a la derecha.

    ![Formulario de nuevo pedido vacío con los campos Cliente, Fecha, Estado y una línea de producto](../img/capturas/tutorial-1-nuevo-pedido.png)

3. En **Cliente**, elige **Marta Ruiz Soler**.
4. Deja la **Fecha** de hoy y cambia el **Estado** a **confirmado**. Un pedido confirmado reserva sus unidades.
5. En **Producto 1**, elige **Monitor UltraView 27** y escribe **2** en **Cantidad**. El desplegable indica las unidades disponibles de cada producto.
6. Pulsa **+ Añadir producto**, elige **Teclado Mecánico K500** y escribe **3**.
7. Comprueba que el **Total** se ha actualizado: 2 × 229,90 € + 3 × 79,95 € = **699,65 €**.

    ![Formulario de pedido relleno con dos productos y el total de 699,65 euros](../img/capturas/tutorial-2-pedido-relleno.png)

8. Pulsa **Guardar pedido**.

**Resultado esperado:** aparece el aviso «Pedido guardado» y el panel se cierra. Si escribes `Marta` en el buscador, verás el nuevo pedido en estado **Confirmado** y preparación **Por preparar**.

![Lista de pedidos filtrada por Marta con el nuevo pedido confirmado](../img/capturas/tutorial-3-pedido-guardado.png)

!!! failure "Si aparece «Stock insuficiente…»"
    Has pedido más unidades de las disponibles. Reduce la cantidad o aumenta el stock del producto en **Productos**. Consulta [Mensajes y avisos](../referencia/mensajes.md#pedidos).

## Parte 2. Preparar el pedido

1. Pulsa **Preparación** en el menú. Tu pedido está en la columna **Por preparar**.
2. Pulsa su tarjeta. Se abre la lista de productos del pedido.
3. Marca la casilla de cada línea a medida que la preparas. Cada marca se guarda al momento.

    ![Panel de preparación con las dos líneas del pedido marcadas y la barra de progreso completa](../img/capturas/tutorial-4-preparacion.png)

4. Con todas las líneas marcadas, pulsa **Marcar como listo** y después **Cerrar**.

**Resultado esperado:** la tarjeta pasa a la columna **Listos para recoger**. El pedido sigue reservando su stock hasta que lo canceles o lo elimines.

## Parte 3. Generar el informe de ventas

1. Pulsa **Informes** en el menú.
2. Deja **Informe** en **Ventas · pedidos agrupados**.
3. En **Filtros de ventas**, elige el cliente **Marta Ruiz Soler** y en **Agrupar por** elige **Mes**. Deja el estado en **Confirmados**.

    ![Formulario de informes con el cliente Marta Ruiz Soler y la agrupación por mes](../img/capturas/tutorial-5-filtros-informe.png)

4. Pulsa **Generar informe**.

**Resultado esperado:** en la vista previa aparece el PDF con:

- La **cabecera** con el logotipo y el título «Informe de ventas».
- Los **filtros aplicados** (cliente y agrupación) y cuatro indicadores: pedidos, unidades, importe total y ticket medio.
- Un **gráfico de barras** con el importe de cada mes.
- El **detalle** con las líneas numeradas, un **subtotal por mes** y el **total general**. Tu pedido aparece en el mes actual.
- El **pie** de cada página con la fecha de generación y «Página X de Y».

![Vista previa del informe de ventas de Marta Ruiz Soler agrupado por mes, con los botones de imprimir y exportar](../img/capturas/tutorial-6-informe-generado.png)

5. Pulsa **PDF** para descargarlo o **Imprimir** para enviarlo a la impresora.

## Lo que has aprendido

- Un pedido **confirmado** reserva stock y aparece en el tablero de **Preparación**.
- El avance de la preparación se guarda línea a línea.
- Los **informes** se generan con tus datos actuales y los **filtros** deciden qué registros incluyen.

**Siguiente paso:** prueba el [informe de inventario](../usuario/informes.md#informe-de-inventario) o exporta el mismo informe a [Excel](../usuario/informes.md#imprimir-y-exportar).
