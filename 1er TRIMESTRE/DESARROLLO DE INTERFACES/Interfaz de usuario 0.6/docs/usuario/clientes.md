---
pantalla: clientes
---

# Clientes

La pantalla Clientes guarda tu agenda: datos de contacto, empresa y observaciones de cada cliente.

<!-- ayuda:inicio -->
1. **Crear**: pulsa **+ Nuevo cliente**, completa al menos **Nombre** y **Correo electrónico** y pulsa **Crear**.
2. **Buscar**: escribe en el buscador de la cabecera (atajo <kbd>/</kbd>). No distingue tildes ni mayúsculas.
3. **Filtrar** por empresa con el desplegable **Empresa** de la tabla.
4. **Editar**: pulsa la fila o su botón **Editar**.
5. **Eliminar**: botón **Eliminar** de la fila. No se puede eliminar un cliente que tenga pedidos.
6. **Exportar CSV** descarga los clientes filtrados, en el orden en que los ves.
<!-- ayuda:fin -->

![Pantalla Clientes con indicadores, filtro por empresa y la tabla de clientes](../img/capturas/clientes.png)

## Dar de alta un cliente

1. Pulsa **+ Nuevo cliente** en la cabecera.
2. Completa los campos. Son obligatorios **Nombre** y **Correo electrónico**.
3. Pulsa **Crear**.

![Formulario de nuevo cliente en el panel lateral, con textos de ayuda bajo los campos](../img/capturas/cliente-formulario.png)

El teléfono se ordena solo: si escribes `612345678`, se guarda como `612 345 678`. Las reglas de cada campo están en [Campos y validaciones](../referencia/campos.md#clientes).

**Resultado:** aparece el aviso «Registro creado» y el cliente se añade a la tabla con el siguiente número de ID libre.

!!! tip "Alta desde el asistente"
    También puedes pedir al [asistente](asistente.md) que prepare un cliente a partir de un texto. El asistente solo rellena un borrador: el cliente no se guarda hasta que revisas el formulario y pulsas **Guardar cliente**.

## Buscar y filtrar

- El **buscador** de la cabecera busca en todos los datos visibles del cliente mientras escribes. Atajos: ++"/"++ o ++ctrl+k++.
- El desplegable **Empresa** muestra solo los clientes de una empresa.
- **Limpiar filtros** aparece cuando hay una búsqueda o un filtro activos.
- Pulsa la cabecera de una columna para **ordenar**. Si la vuelves a pulsar, cambia el sentido (↑ ↓).
- En el pie de la tabla eliges **10, 25 o 50 filas por página** y pasas de página con ← y →.

## Editar un cliente

1. Pulsa la fila del cliente o su botón **Editar**.
2. Cambia los datos y pulsa **Guardar cambios**.

## Eliminar un cliente

1. Pulsa **Eliminar** en la fila, o **Eliminar** dentro del formulario de edición.
2. Confirma en la ventana «Eliminar cliente».

!!! warning "Clientes con pedidos"
    Un cliente con pedidos, incluidos los cancelados, **no se puede eliminar**. Así no quedan pedidos sin cliente. Si ya no trabajas con él, desmarca **Cliente activo**.

## Exportar la lista

**Exportar CSV** descarga `alfredo-clientes.csv` con **todos los clientes filtrados**, no solo la página visible, y en el orden actual. El archivo está preparado para abrirse en Excel: separador `;`, codificación UTF-8 y protección contra fórmulas.
