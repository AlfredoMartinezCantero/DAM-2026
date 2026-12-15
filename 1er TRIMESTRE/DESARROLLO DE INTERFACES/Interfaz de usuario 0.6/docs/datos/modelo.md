# Modelo de datos

Alfredo guarda tres colecciones: **clientes**, **productos** y **pedidos**. Las líneas de cada pedido y su preparación van dentro del propio pedido. No hay base de datos: cada colección es un array JSON en `localStorage` (consulta [Almacenamiento local](almacenamiento.md)).

## Diagrama entidad-relación

![Diagrama entidad-relación: CLIENTE realiza cero o más PEDIDOS; cada PEDIDO contiene una o más LÍNEAS; cada LÍNEA hace referencia a un PRODUCTO; cada PEDIDO puede tener una PREPARACIÓN](../img/modelo-er.svg)

| Relación | Cardinalidad | Cómo se implementa |
|---|---|---|
| Cliente → Pedido | 1 : 0..N | `pedido.cliente_id` = `cliente.id` |
| Pedido → Línea | 1 : 1..N | Array `pedido.lineas`, embebido |
| Producto → Línea | 1 : 0..N | `linea.producto_id` = `producto.id` |
| Pedido → Preparación | 1 : 0..1 | Objeto `pedido.preparacion` o `null` |

??? info "Fuente del diagrama (Mermaid)"
    El diagrama se genera con `npm run docs:diagramas` a partir de `docs/datos/modelo-er.mmd`:

    ```text
    --8<-- "datos/modelo-er.mmd"
    ```

## Claves e integridad

Como no hay un gestor de base de datos, la aplicación aplica las reglas de integridad al guardar ([`ModuloDatos`](../codigo/Alfredo.iu.ModuloDatos.html) y [`ModuloPedidos`](../codigo/Alfredo.iu.ModuloPedidos.html)):

- **Clave primaria**: `id`, entero positivo y único en su colección. Se asigna como el mayor `id` existente + 1.
- **Claves foráneas**: no se puede eliminar un cliente o un producto al que haga referencia algún pedido, incluidos los cancelados.
- **Unicidad en las líneas**: un producto aparece como mucho una vez por pedido. La pareja (`pedido.id`, `producto_id`) identifica cada línea.
- **Stock**: el stock total de un producto no puede ser menor que sus unidades reservadas.
- **Total**: `pedido.total` debe coincidir con la suma de `cantidad × precio_centimos` de sus líneas, dividida entre 100.
- **Preparación**: solo existe en pedidos confirmados y solo puede marcar productos del propio pedido.

## Datos derivados

Algunos valores **no se guardan**: se calculan cada vez a partir de los pedidos, para que nunca queden desactualizados.

| Valor | Cálculo |
|---|---|
| Reservado de un producto | Suma de `cantidad` de sus líneas en pedidos **confirmados** |
| Stock disponible | `stock` − reservado |
| Estado de preparación | *Por preparar*, *n de m preparadas* o *Listo para recoger*, según `preparacion` |
| Importe confirmado | Suma de `total` de los pedidos confirmados (en céntimos, para evitar errores de redondeo) |

## Diccionario de datos

### CLIENTE · `Alfredo.iu.clientes.v1`

--8<-- "diccionario-clientes.md"

### PRODUCTO · `Alfredo.iu.productos.v1`

--8<-- "diccionario-productos.md"

### PEDIDO · `Alfredo.iu.pedidos.v1`

| Campo | Tipo JSON | Obligatorio | Descripción |
|---|---|---|---|
| `id` | entero | Sí | Clave primaria |
| `nombre` | texto | Sí | «Pedido #*id*». Se usa en mensajes y en la confirmación al eliminar |
| `cliente_id` | entero | Sí | Clave foránea a CLIENTE |
| `cliente` | texto | Sí | Nombre y apellidos del cliente al crear el pedido. Se conserva aunque cambie el cliente |
| `fecha` | texto `AAAA-MM-DD` | Sí | Fecha del pedido; debe existir en el calendario |
| `estado` | texto | Sí | `pendiente`, `confirmado` o `cancelado` |
| `notas` | texto | No | Texto libre; vacío por defecto |
| `lineas` | array de LÍNEA | Sí | Al menos una |
| `preparacion` | PREPARACIÓN o `null` | No | Solo en pedidos confirmados |
| `total` | número | Sí | Importe en euros, calculado a partir de las líneas |

### LÍNEA DE PEDIDO (dentro de `pedido.lineas`)

| Campo | Tipo JSON | Descripción |
|---|---|---|
| `producto_id` | entero | Clave foránea a PRODUCTO; única dentro del pedido |
| `nombre` | texto | Nombre del producto al guardar la línea |
| `cantidad` | entero ≥ 1 | Unidades pedidas |
| `precio_centimos` | entero ≥ 0 | Precio unitario en céntimos al guardar la línea |

### PREPARACIÓN (dentro de `pedido.preparacion`)

| Campo | Tipo JSON | Descripción |
|---|---|---|
| `productos` | array de enteros | `producto_id` de las líneas ya preparadas, sin repetir |
| `lista` | booleano | `true` cuando se marca «Listo para recoger». Exige todas las líneas preparadas |

## Ejemplo de pedido

```json
{
  "id": 25,
  "nombre": "Pedido #25",
  "cliente_id": 3,
  "cliente": "Marta Ruiz Soler",
  "fecha": "2026-12-15",
  "estado": "confirmado",
  "notas": "",
  "lineas": [
    { "producto_id": 2, "nombre": "Monitor UltraView 27", "cantidad": 2, "precio_centimos": 22990 },
    { "producto_id": 3, "nombre": "Teclado Mecánico K500", "cantidad": 3, "precio_centimos": 7995 }
  ],
  "preparacion": { "productos": [2, 3], "lista": true },
  "total": 699.65
}
```
