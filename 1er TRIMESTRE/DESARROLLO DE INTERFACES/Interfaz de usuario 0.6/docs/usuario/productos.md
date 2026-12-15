---
pantalla: productos
---

# Productos

La pantalla Productos mantiene el catálogo: nombre, categoría, precio, stock y si el producto se puede vender.

<!-- ayuda:inicio -->
- **Stock total**: unidades físicas que tienes.
- **Reservado**: unidades comprometidas por pedidos **confirmados**. Se calcula solo.
- **Stock disponible** = stock total − reservado. Es lo que puedes vender.
- Los productos con stock disponible igual o inferior al **umbral** (Configuración) se marcan como stock bajo.
- Desmarca **Disponible** para dejar de vender un producto sin borrarlo.
- No se puede eliminar un producto que aparezca en algún pedido.
<!-- ayuda:fin -->

![Pantalla Productos con indicadores de unidades, valor del stock y stock bajo, y la tabla del catálogo](../img/capturas/productos.png)

## Columnas de la tabla

| Columna | Significado |
|---|---|
| Stock total | Unidades que has introducido en el producto |
| Reservado | Suma de unidades en pedidos confirmados |
| Stock disponible | Stock total − reservado. Se resalta si está en el umbral de stock bajo o por debajo |
| En venta | **Disponible** o **Fuera de venta** |

Los indicadores superiores muestran el número de productos, las unidades disponibles, el **valor del stock** a precio de catálogo y cuántos productos tienen stock bajo.

## Añadir un producto

1. Pulsa **+ Nuevo producto**.
2. Completa **Nombre del producto**, **Categoría**, **Precio** y **Stock total**. Son obligatorios.
3. Deja marcada la casilla **Disponible** si se puede vender ya.
4. Pulsa **Crear**.

![Formulario de edición de un producto con los textos de ayuda de precio, stock y disponibilidad](../img/capturas/producto-formulario.png)

## Cambiar el precio o el stock

1. Pulsa la fila del producto o su botón **Editar**.
2. Cambia **Precio** o **Stock total** y pulsa **Guardar cambios**.

!!! info "Precios históricos"
    Cambiar el precio **no modifica los pedidos ya guardados**: cada pedido conserva el nombre y el precio que tenía cada línea al guardarse. Los informes usan esos precios.

!!! warning "El stock no puede bajar de lo reservado"
    Si intentas poner un stock total menor que las unidades reservadas, aparece el error «El stock total de … no puede ser inferior a las … unidades reservadas». Cancela o modifica antes los pedidos confirmados.

## Retirar un producto de la venta

Desmarca **Disponible** y guarda. El producto:

- Aparece como **Fuera de venta** y no se puede elegir en pedidos nuevos.
- Se conserva en los pedidos que ya lo tienen. Un pedido confirmado puede mantener o reducir sus unidades.

## Eliminar un producto

Solo se pueden eliminar los productos que **no aparecen en ningún pedido**, incluidos los cancelados. En otro caso, retíralo de la venta.

## Filtrar y exportar

El desplegable **Categoría** filtra el catálogo. El buscador, la ordenación, la paginación y **Exportar CSV** funcionan igual que en [Clientes](clientes.md#buscar-y-filtrar).
