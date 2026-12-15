# Referencia del código

La referencia de clases y métodos se genera con **[JSDoc](https://jsdoc.app/)** a partir de los comentarios `/** … */` del código fuente.

[Abrir la referencia del código](../codigo/index.html){ .md-button .md-button--primary }

## Qué incluye

| Sección | Contenido |
|---|---|
| [`Alfredo.iu`](../codigo/Alfredo.iu.html) | Todas las clases de la interfaz |
| [`AplicacionIU`](../codigo/Alfredo.iu.AplicacionIU.html) | Arranque, navegación y atajos de teclado |
| [`ModuloDatos`](../codigo/Alfredo.iu.ModuloDatos.html) · [`ModuloPedidos`](../codigo/Alfredo.iu.ModuloPedidos.html) | Validación y guardado de registros |
| [`CopiaSeguridad`](../codigo/Alfredo.iu.CopiaSeguridad.html) | Copia, restauración y restablecimiento |
| [`AyudaIU`](../codigo/Alfredo.iu.AyudaIU.html) · [`RecorridoIU`](../codigo/Alfredo.iu.RecorridoIU.html) | Ayuda contextual y recorridos |
| [`DatosInforme`](../codigo/Alfredo.iu.DatosInforme.html) · [`PlantillaPDF`](../codigo/Alfredo.iu.PlantillaPDF.html) | Informes |
| [`api/chat`](../codigo/module-api_chat.html) | Puente con Ollama |

## Convenciones

```js
/**
 * Comprueba una copia antes de restaurarla.
 * @param {*} copia Contenido del archivo JSON.
 * @param {Object<string, ModuloDatos>} modulos Módulos de la aplicación.
 * @returns {{clientes: number, productos: number, pedidos: number, exportado: string}}
 * @throws {Error} Con un mensaje para el usuario si la copia no se puede restaurar.
 */
static validar(copia, modulos) { … }
```

- Las clases se documentan con `@memberof Alfredo.iu`, porque se definen dentro de funciones autoejecutables.
- Los métodos internos llevan `@private` y no aparecen en la referencia.
- Los mensajes de error que ve el usuario se escriben en `@throws`.

Para regenerarla: `npm run docs:codigo` (configuración en `jsdoc.json`).
