---
pantalla: configuracion
---

# Configuración

Preferencias de visualización y gestión de los datos guardados en el navegador.

<!-- ayuda:inicio -->
- **Tablas compactas** reduce la altura de las filas.
- **Umbral de stock bajo**: los productos con stock disponible igual o inferior se marcan como stock bajo. También lo usa el informe de inventario.
- **Descargar copia JSON** guarda clientes, productos y pedidos en un archivo.
- **Restaurar copia JSON** sustituye los registros por los de una copia, después de comprobarla y de pedirte confirmación.
- **Restablecer datos iniciales** borra los registros guardados y vuelve a los datos de ejemplo de la aplicación.
- Las preferencias se guardan al cambiarlas.
<!-- ayuda:fin -->

![Pantalla Configuración con las preferencias de visualización y el panel Datos del espacio](../img/capturas/configuracion.png)

## Preferencias

| Preferencia | Efecto |
|---|---|
| Tablas compactas | Filas más bajas en todas las tablas |
| Umbral de stock bajo | Valor entre 0 y 99 999. Por defecto, 5 |

Cada cambio se guarda al momento y muestra el aviso «Preferencias guardadas». Se conservan al volver a abrir Alfredo en el mismo navegador.

## Datos del espacio

El panel muestra cuántos registros hay de cada tipo y cuánto ocupan. Desde él:

- **Descargar copia JSON**: crea `alfredo-copia.json` con todos los registros. Guárdalo en un lugar seguro.
- **Restaurar copia JSON**: elige un archivo de copia. Alfredo lo comprueba, te muestra cuántos registros contiene y pide confirmación antes de sustituir nada.
- **Restablecer datos iniciales**: borra los registros guardados en este navegador, después de pedir confirmación.

Estas tareas se explican paso a paso en [Administración y copias](../admin/administracion.md).
