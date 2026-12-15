<!-- Generado por scripts/generar-ayuda.mjs: no editar. -->
| Campo | Tipo JSON | Obligatorio | Restricciones | Descripción |
|---|---|---|---|---|
| `id` | entero | Sí | Clave primaria, única, mayor que 0 | Identificador |
| `nombre` | texto | Sí | — | Nombre del producto. Obligatorio. Es el nombre que aparece en pedidos e informes. |
| `descripcion` | texto | No | — | Descripción |
| `categoria` | texto | Sí | Informática / Periféricos / Telefonía / Oficina / Almacenamiento | Categoría. Obligatoria. Agrupa el informe de inventario y el filtro de la lista. |
| `precio` | número | Sí | mín. 0; paso 0,01 | Precio. Precio actual en euros, sin impuestos. Los pedidos ya guardados conservan su precio. |
| `stock` | entero | Sí | mín. 0; entero | Stock total. Unidades físicas. No puede ser menor que las reservadas por pedidos confirmados. |
| `fecha_alta` | texto `AAAA-MM-DD` | No | — | Fecha de alta |
| `fabricante` | texto | No | — | Fabricante |
| `web` | texto | No | http:// o https:// | Página del producto |
| `disponible` | booleano | No | por defecto: sí | Disponible. Si lo desmarcas, el producto deja de ofrecerse en pedidos nuevos, pero se conserva en los existentes. |
