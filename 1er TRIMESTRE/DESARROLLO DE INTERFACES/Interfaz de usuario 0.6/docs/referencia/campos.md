# Campos y validaciones

Referencia de todos los campos de los formularios: tipo, obligatoriedad, restricciones y texto de ayuda.

!!! note "Tablas generadas a partir de la aplicación"
    Las tablas de esta página se generan con `scripts/generar-ayuda.mjs` a partir de las mismas definiciones que usa la aplicación (`data/clientes.json`, `data/productos.json` y `data/ayuda-campos.json`). La columna **Ayuda** es el texto que aparece bajo cada campo en la aplicación.

## Reglas comunes

- Los campos **obligatorios** se comprueban en el navegador antes de enviar el formulario y otra vez al guardar.
- Los **números** respetan su mínimo y su paso: el stock admite enteros; el precio, céntimos.
- Los **emails** deben tener el formato `nombre@dominio.ext`.
- Las **webs** deben empezar por `http://` o `https://`.
- El **ID** lo asigna la aplicación (el mayor existente + 1) y no se puede editar.
- Los textos se guardan sin espacios al principio ni al final.

## Clientes

--8<-- "campos-clientes.md"

## Productos

--8<-- "campos-productos.md"

## Pedidos

--8<-- "campos-pedidos.md"

Reglas adicionales al guardar un pedido:

- Al menos una línea; cada producto en una sola línea.
- Cantidades enteras mayores que cero y no superiores al stock disponible (salvo en pedidos cancelados).
- Solo se pueden elegir productos **Disponibles**. Un pedido confirmado puede mantener o reducir un producto que ya tenía, aunque esté fuera de venta.
- El total se calcula en céntimos a partir del precio guardado en cada línea.

## Filtros de informes

--8<-- "campos-informes.md"

## Configuración

--8<-- "campos-configuracion.md"
