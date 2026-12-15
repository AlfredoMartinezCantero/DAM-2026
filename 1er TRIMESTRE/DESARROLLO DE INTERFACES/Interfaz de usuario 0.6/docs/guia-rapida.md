# Guía rápida

Lo imprescindible para empezar a trabajar con Alfredo. Cada apartado enlaza con su explicación completa.

## 1. Abre la aplicación

Desde la carpeta del proyecto ejecuta `npm start` y abre **http://127.0.0.1:8766** en el navegador. Si es la primera vez, consulta la [instalación](admin/instalacion.md).

## 2. Muévete por las pantallas

El **menú lateral** lleva a cada pantalla: Resumen, Clientes, Productos, Pedidos, Preparación, Informes, Manual de identidad, Componentes y Configuración. En el móvil, el menú se abre con el botón ☰.

## 3. Las cinco tareas más habituales

| Tarea | Cómo se hace |
|---|---|
| Dar de alta un cliente | **Clientes** → **+ Nuevo cliente** → completa nombre y email → **Crear**. [Más](usuario/clientes.md#dar-de-alta-un-cliente) |
| Añadir un producto | **Productos** → **+ Nuevo producto** → nombre, categoría, precio y stock → **Crear**. [Más](usuario/productos.md#anadir-un-producto) |
| Registrar un pedido | **Pedidos** → **+ Nuevo pedido** → cliente, productos y estado → **Guardar pedido**. [Más](usuario/pedidos.md#crear-un-pedido) |
| Preparar un pedido | **Preparación** → pulsa la tarjeta → marca cada línea → **Marcar como listo**. [Más](usuario/preparacion.md) |
| Sacar un informe | **Informes** → elige informe y filtros → **Generar informe** → imprime o exporta. [Más](usuario/informes.md) |

## 4. Tres reglas que conviene saber

!!! info "Stock y reservas"
    - Un pedido **confirmado** reserva sus unidades. Uno **pendiente** no reserva nada.
    - **Cancelar**, pasar a pendiente o eliminar un pedido libera su reserva.
    - **Disponible = stock total − reservado.** No puedes vender más de lo disponible.

!!! warning "Los datos se guardan en este navegador"
    Los cambios se guardan en el almacenamiento local del navegador. Si borras los datos del navegador o cambias de equipo, no los verás. Haz [copias de seguridad](admin/administracion.md#hacer-una-copia-de-seguridad) desde **Configuración**.

## 5. Atajos útiles

| Tecla | Acción |
|---|---|
| ++f1++ o ++"?"++ | Ayuda de la pantalla o del campo actual |
| ++"/"++ o ++ctrl+k++ | Ir al buscador de la tabla |
| ++esc++ | Cerrar el panel, la ventana o la ayuda abiertos |

Lista completa en [Atajos de teclado](referencia/atajos.md).

## 6. ¿Te has quedado atascado?

- Pulsa ++f1++ en la pantalla en la que estés.
- Haz el [recorrido guiado](tutoriales/recorridos.md) desde el panel de ayuda.
- Consulta las [preguntas frecuentes](faq.md) o la [solución de problemas](admin/problemas.md).
