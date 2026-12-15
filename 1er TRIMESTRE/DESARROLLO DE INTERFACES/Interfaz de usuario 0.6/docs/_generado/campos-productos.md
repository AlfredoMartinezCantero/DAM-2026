<!-- Generado por scripts/generar-ayuda.mjs: no editar. -->
| Campo | Control | Obligatorio | Restricciones | Ayuda en pantalla |
|---|---|---|---|---|
| **ID** | Automático | — | mín. 0; entero | Lo asigna la aplicación |
| Nombre del producto | Texto | Sí | — | Obligatorio. Es el nombre que aparece en pedidos e informes. |
| Descripción | Texto largo | No | — |  |
| Categoría | Desplegable | Sí | Informática / Periféricos / Telefonía / Oficina / Almacenamiento | Obligatoria. Agrupa el informe de inventario y el filtro de la lista. |
| Precio | Número | Sí | mín. 0; paso 0,01 | Precio actual en euros, sin impuestos. Los pedidos ya guardados conservan su precio. |
| Stock total | Número | Sí | mín. 0; entero | Unidades físicas. No puede ser menor que las reservadas por pedidos confirmados. |
| Fecha de alta | Fecha | No | — |  |
| Fabricante | Texto | No | — |  |
| Página del producto | URL | No | http:// o https:// |  |
| Disponible | Casilla | No | por defecto: sí | Si lo desmarcas, el producto deja de ofrecerse en pedidos nuevos, pero se conserva en los existentes. |
