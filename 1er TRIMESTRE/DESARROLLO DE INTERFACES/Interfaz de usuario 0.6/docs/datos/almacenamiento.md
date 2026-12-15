# Almacenamiento local

Alfredo no tiene servidor de datos. Funciona con dos capas:

1. **Archivos JSON** en `data/`: definen los campos y aportan los **datos iniciales**. La aplicación nunca los modifica.
2. **`localStorage`** del navegador: guarda los **cambios** del usuario. Si existe una clave, sus datos sustituyen a los iniciales.

```text
Al abrir Alfredo:  data/clientes.json ──► ¿existe Alfredo.iu.clientes.v1? ──sí──► datos guardados
                                                         └──no──► datos iniciales del JSON
Al guardar:        formulario ──► validación ──► una sola escritura en localStorage
```

## Claves de localStorage

| Clave | Contenido | Formato |
|---|---|---|
| `Alfredo.iu.clientes.v1` | Clientes | Array de CLIENTE ([diccionario](modelo.md#cliente-alfredoiuclientesv1)) |
| `Alfredo.iu.productos.v1` | Productos | Array de PRODUCTO ([diccionario](modelo.md#producto-alfredoiuproductosv1)) |
| `Alfredo.iu.pedidos.v1` | Pedidos con líneas y preparación | Array de PEDIDO ([diccionario](modelo.md#pedido-alfredoiupedidosv1)) |
| `Alfredo.iu.preferencias.v1` | Preferencias | `{ "compacta": boolean, "umbral": entero 0–99999 }` |
| `Alfredo.iu.recorrido.v1` | Recorrido guiado ya visto o descartado | Texto `"visto"` |
| `Alfredo.iu.chat.posicion.v1` | Posición del botón del asistente | `{ "x": 0–1, "y": 0–1 }` (proporción de la ventana) |
| `Alfredo.iu.chat.panel.v1` | Posición del panel del asistente | `{ "x": 0–1, "y": 0–1 }` |

El sufijo `.v1` es la **versión del formato**. Si en el futuro cambia la estructura, se usará una clave nueva para no leer datos antiguos con reglas nuevas.

!!! info "Qué no se guarda"
    - Las **reservas** y el **stock disponible**: se calculan a partir de los pedidos.
    - La **conversación** del asistente: solo está en memoria mientras la página está abierta.
    - Los **informes** generados: se crean bajo demanda con los datos del momento.

## Carga y errores

- Al iniciar, cada módulo lee su clave y **valida** todos los registros. Si la clave contiene datos dañados, se muestran los datos iniciales con el aviso «Revisa el almacenamiento». La copia dañada se conserva hasta que guardes cambios, por si quieres recuperarla.
- Cada guardado valida la colección completa y la escribe **de una sola vez**. Si la escritura falla (almacenamiento lleno o bloqueado), los datos en memoria no cambian y aparece un error.
- Las preferencias y las posiciones del asistente son opcionales: si no se pueden leer, se usan los valores por defecto.

## Archivos de `data/`

| Archivo | Contenido |
|---|---|
| `clientes.json`, `productos.json` | `titulo`, `singular`, `columnas` de la tabla, `campos` del formulario y registros iniciales (`registros` o `datos`) |
| `pedidos.json` | Columnas de la tabla de pedidos; sin registros iniciales |
| `menu.json` | Pantallas del menú lateral: `id`, `texto` y `url` |
| `entidades.json` | Fichas de la pantalla Componentes |
| `ejemplo.json` | Clientes y pedidos de ejemplo para los informes |
| `ayuda.json` | Ayuda contextual **generada** desde esta documentación |
| `ayuda-campos.json` | Textos de ayuda de los campos (fuente única) |
| `recorridos.json` | Pasos de los recorridos guiados |

### Definición de un campo

```json
{ "nombre": "stock", "etiqueta": "Stock total", "tipo": "number", "requerido": true, "min": 0, "paso": 1 }
```

| Propiedad | Uso |
|---|---|
| `nombre` | Clave del campo en el registro |
| `etiqueta` | Texto visible en el formulario |
| `tipo` | `text`, `email`, `tel`, `url`, `date`, `number`, `select`, `checkbox` o `textarea` |
| `requerido` | Obligatorio al guardar |
| `min`, `paso` | Límites de los números |
| `opciones` | Valores permitidos de un `select` |
| `defecto` | Valor inicial al crear |

## Formato de la copia de seguridad

**Configuración → Descargar copia JSON** genera `alfredo-copia.json`:

```json
{
  "version": 1,
  "exportado": "2026-12-15T10:30:00.000Z",
  "clientes": [ ... ],
  "productos": [ ... ],
  "pedidos": [ ... ]
}
```

Para restaurarla, la copia debe tener `version: 1`, las tres listas, registros válidos, referencias correctas entre pedidos, clientes y productos, y stock suficiente para las reservas. Procedimiento en [Administración y copias](../admin/administracion.md#restaurar-una-copia).
