---
pantalla: informes
---

# Informes

La pantalla Informes genera documentos a partir de tus registros actuales. Puedes verlos en pantalla, imprimirlos y exportarlos a PDF, Excel, CSV y HTML, en español o en inglés.

<!-- ayuda:inicio -->
1. Elige el **Informe**: *Ventas* (pedidos agrupados) o *Inventario* (productos por categoría).
2. Ajusta los **filtros**. Deciden qué registros entran en el informe.
3. Elige el **idioma** y pulsa **Generar informe**. El PDF aparece en la vista previa.
4. Usa **Imprimir** o exporta a **PDF**, **Excel**, **CSV** o **HTML**.
- Si los filtros no devuelven registros, verás un aviso en lugar de un informe vacío.
- Si no hay pedidos, puedes pulsar **Cargar pedidos de ejemplo**.
<!-- ayuda:fin -->

![Pantalla Informes con los filtros a la izquierda, indicadores del informe y la vista previa del PDF](../img/capturas/informes.png)

## Informe de ventas

Resume los **pedidos** y los agrupa por **cliente**, **estado** o **mes**.

| Filtro | Efecto |
|---|---|
| Desde / Hasta | Rango de fechas del pedido. Los dos son opcionales |
| Estado | *Confirmados* por defecto, que son los que cuentan como venta. Con *Todos los estados* se suman también pendientes y cancelados |
| Cliente | Un cliente o todos |
| Agrupar por | Cliente, estado o mes: define los grupos, sus subtotales y las barras del gráfico |

**Contenido:** líneas numeradas con pedido, fecha, cliente, estado, unidades e importe; un **subtotal** y un **recuento** por grupo; el **total general**; los indicadores *pedidos, unidades, importe total y ticket medio*; un **gráfico de barras** del importe por grupo, y el subinforme **Resumen por producto**, con el porcentaje del total de cada producto.

## Informe de inventario

Resume los **productos** agrupados por **categoría**.

| Filtro | Efecto |
|---|---|
| Categoría | Una categoría del catálogo o todas |
| Solo productos disponibles para la venta | Excluye los productos fuera de venta |

**Contenido:** precio, stock, reservado, disponible y **valor disponible** (unidades disponibles × precio) de cada producto, con subtotales por categoría y total general; un **gráfico de sectores** del valor por categoría y el subinforme **Productos con stock bajo**, que usa el umbral de [Configuración](configuracion.md).

## Estructura del documento

Todos los informes tienen las mismas secciones:

- **Cabecera** en cada página, con el logotipo y el título.
- **Título, descripción y filtros aplicados**.
- **Indicadores** y **gráfico**.
- **Encabezado de columnas**, que se repite al empezar cada página.
- **Detalle** con grupos, subtotales y total general.
- **Subinforme** y nota sobre cómo se calculan los importes.
- **Pie** en cada página, con la fecha y hora de generación y «Página X de Y».

## Imprimir y exportar

| Botón | Resultado |
|---|---|
| Imprimir | Abre el diálogo de impresión del navegador con el PDF |
| PDF | Descarga el documento que ves en la vista previa |
| Excel | Libro `.xlsx` con tres hojas: informe, datos del gráfico y subinforme |
| CSV | Tabla con grupo, detalle, subtotales y total, lista para hojas de cálculo |
| HTML | Página independiente con el gráfico incluido, que se puede abrir sin Alfredo |

Los nombres de archivo siguen el patrón `alfredo-informe-<tipo>-<idioma>-<fecha>`, por ejemplo `alfredo-informe-ventas-es-2026-12-15.pdf`.

!!! info "Si cambias los filtros"
    La vista previa no cambia sola. Aparece el aviso «Has cambiado los filtros» y tienes que pulsar **Generar informe** de nuevo. Las exportaciones usan siempre el último informe generado.

## Cuando no hay datos

Si ningún registro cumple los filtros, Alfredo **no genera un informe vacío**: muestra «No hay datos para estos filtros» con una sugerencia y el botón **Restablecer filtros**.

![Aviso «No hay datos para estos filtros» en la vista previa, con los botones de exportación desactivados](../img/capturas/informes-vacio.png)

Si la fecha inicial es posterior a la final, el campo **Desde** se marca en rojo y aparece «La fecha inicial no puede ser posterior a la fecha final».
