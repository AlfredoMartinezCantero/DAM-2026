# Pantallas

Descripción de cada pantalla, sus zonas y sus controles. Para saber *cómo* hacer una tarea, consulta el [manual de usuario](../usuario/primeros-pasos.md).

## Elementos comunes

| Elemento | Ubicación | Función |
|---|---|---|
| Menú lateral | Izquierda | Navega entre pantallas. En pantallas de 700 px o menos se oculta y se abre con **☰** |
| Ruta | Cabecera | «Mi espacio / *pantalla*» |
| Buscador | Cabecera (Clientes, Productos, Pedidos) | Filtra la tabla al escribir. Atajos ++"/"++ y ++ctrl+k++ |
| **+ Nuevo …** | Cabecera (Clientes, Productos, Pedidos) | Abre el formulario de alta en el panel lateral |
| **?** | Cabecera | Ayuda de la pantalla actual (++f1++) |
| **A** | Cabecera | Abre la pantalla de acceso de demostración |
| **✦ Asistente IA** | Flotante, abajo a la derecha | Abre el [asistente](../usuario/asistente.md). Se puede arrastrar |
| Avisos (toasts) | Abajo a la derecha | Confirman acciones o informan de errores. Se cierran a los 5 segundos o con **×** |

## Resumen

| Zona | Contenido |
|---|---|
| Indicadores | Importe confirmado, pedidos pendientes, clientes y productos |
| Evolución de pedidos | Gráfica de barras de seis meses. Control **Hasta** (mes) y tabla desplegable **Consultar datos de la gráfica** |
| Estado de los pedidos | Gráfico circular y leyenda: confirmados, pendientes y cancelados |
| Últimos pedidos | Los cinco más recientes por fecha. Si no hay pedidos, botón **Crear un pedido** |
| Existencias por categoría | Barras de unidades disponibles por categoría |

## Clientes, Productos y Pedidos

Las tres pantallas comparten estructura:

| Zona | Contenido |
|---|---|
| Encabezado | Título, descripción y **Exportar CSV**. En Pedidos, además, **Tablero de preparación** |
| Indicadores | Cuatro tarjetas propias de cada pantalla |
| Barra de la tabla | Número de registros, filtro (Empresa, Categoría o Estado) y **Limpiar filtros** |
| Tabla | Columnas ordenables (pulsa la cabecera) y columna **Acciones** con **Editar** y **Eliminar**. En pedidos confirmados, también **Preparar pedido** |
| Pie de la tabla | «*x–y* de *n* registros», **Filas por página** (10, 25, 50) y paginación ← → |

Al pulsar una fila se abre su edición. Con la tabla vacía aparece un mensaje con **Limpiar filtros** o **Crear …**.

### Indicadores por pantalla

| Pantalla | Indicadores |
|---|---|
| Clientes | Clientes, empresas diferentes, clientes con teléfono y clientes con pedidos |
| Productos | Productos, unidades disponibles, valor del stock y productos con stock bajo |
| Pedidos | Pedidos, confirmados, pendientes e importe confirmado |

### Columnas

| Pantalla | Columnas |
|---|---|
| Clientes | ID, Nombre, Apellidos, Email, Teléfono, Empresa |
| Productos | ID, Producto, Categoría, Precio, Stock total, Reservado, Stock disponible, En venta |
| Pedidos | ID, Cliente, Fecha, Estado, Preparación, Total |

## Panel lateral (formularios)

| Elemento | Función |
|---|---|
| Etiqueta superior | CREAR, ACTUALIZAR o PREPARACIÓN |
| Borde izquierdo | Arrástralo para cambiar el ancho (de 340 px al 70 % de la ventana) |
| Textos bajo los campos | Ayuda del campo; ++f1++ la amplía en el panel de ayuda |
| Mensaje en rojo | Error al guardar; el formulario conserva lo escrito |
| Botones | **Crear** o **Guardar cambios**, **Cancelar** y, al editar, **Eliminar** |

El formulario de pedido añade las líneas de productos (**+ Añadir producto**, **Quitar**), el subtotal de cada línea y el **Total**.

## Preparación

Tres columnas, **Por preparar**, **En preparación** y **Listos para recoger**, con su recuento. Cada tarjeta muestra la referencia del pedido, el cliente, las líneas preparadas, una barra de avance y la acción **Preparar pedido** o **Ver preparación**. El botón **Ver todos los pedidos** vuelve a Pedidos.

## Informes

| Zona | Contenido |
|---|---|
| Aviso sin pedidos | Solo si no hay pedidos: botón **Cargar pedidos de ejemplo** |
| Configura el informe | Selector **Informe**, filtros de ventas o de inventario, **Idioma del informe**, **Generar informe** y **Restablecer filtros** |
| Vista previa | Estado del informe, botones **Imprimir**, **PDF**, **Excel**, **CSV** y **HTML**, cuatro indicadores y el visor del PDF |
| Resumen del gráfico | Desplegable con los valores del gráfico en texto |

## Configuración

| Panel | Controles |
|---|---|
| Visualización | **Tablas compactas** (casilla) y **Umbral de stock bajo** (número) |
| Datos del espacio | Registros por módulo, tamaño, **Descargar copia JSON**, **Restaurar copia JSON** y **Restablecer datos iniciales** |
| Acerca del espacio | Versión, reglas básicas y enlaces al manual de identidad y al de administración |

## Panel de ayuda

| Sección | Contenido |
|---|---|
| Campo | Solo si se abrió con el foco en un campo con ayuda |
| En esta pantalla | Resumen de la pantalla y enlace a su apartado del manual |
| Campos de esta pantalla | Desplegable con la ayuda de cada campo |
| Aprende con un recorrido | Botón para iniciar el recorrido guiado |
| Buscar en la ayuda | Buscador en todos los apartados del manual |
| Más ayuda | Guía rápida, tutorial, preguntas frecuentes, manual completo y PDF |
