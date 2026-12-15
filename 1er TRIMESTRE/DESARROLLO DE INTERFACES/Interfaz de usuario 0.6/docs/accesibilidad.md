# Accesibilidad

Alfredo y esta documentación se han diseñado para poder usarse con teclado, lector de pantalla y ampliación, siguiendo las pautas **WCAG 2.2 nivel AA** como referencia.

## En la aplicación

| Aspecto | Qué se ha hecho |
|---|---|
| Teclado | Todo se puede usar sin ratón. Enlace **Saltar al contenido**, foco visible y [atajos](referencia/atajos.md) |
| Capas | Paneles, ventanas, ayuda y recorrido atrapan el foco con ++tab++, se cierran con ++esc++ y devuelven el foco al botón que los abrió |
| Formularios | Cada campo tiene su etiqueta. Los textos de ayuda se asocian con `aria-describedby`. Los errores se anuncian con `role="alert"` y, en los filtros de informes, el campo se marca con `aria-invalid` |
| Mensajes | Los avisos y estados se anuncian con regiones `aria-live` |
| Color | Los estados (stock bajo, pedido confirmado…) siempre se acompañan de texto, no solo de color |
| Gráficos | Cada gráfico de informe incluye un resumen en texto |
| Ayuda | El panel de ayuda es un diálogo con título; los resultados de búsqueda se anuncian |
| Movimiento | El recorrido guiado y los paneles respetan la preferencia de **reducir movimiento** del sistema |

## En esta documentación

- Estructura de títulos ordenada y un índice en cada página.
- Todas las capturas tienen **texto alternativo** que describe lo que muestran. Los procedimientos se entienden sin ver las imágenes.
- Modo **claro y oscuro** (botón de la cabecera) y contraste suficiente en ambos.
- Se puede ampliar al 200 % sin perder contenido. En móvil, el menú se abre con el botón de la cabecera.
- El buscador y el menú funcionan con teclado.
- Las tablas tienen encabezados y los enlaces describen su destino.
- [Versión en PDF](descargas.md) con índice para leer o imprimir sin conexión.

## Limitaciones conocidas

- La **vista previa del informe** es un PDF dentro de un marco: su accesibilidad depende del visor del navegador. Las exportaciones a HTML, Excel y CSV son más fáciles de leer con un lector de pantalla.
- Las tarjetas del **tablero de preparación** se mueven entre columnas con su panel, no arrastrándolas.
- El **dictado de voz** depende del navegador.

¿Has encontrado una barrera? Descríbela, indicando la pantalla y el navegador, a la persona responsable del proyecto.
