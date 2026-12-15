# Administración y copias

Tareas de mantenimiento: copias de seguridad, restauración, vuelta a los datos iniciales, usuarios y actualización.

!!! warning "Los datos viven en el navegador"
    Los cambios se guardan en el `localStorage` de **un navegador concreto en un equipo concreto**. Borrar los datos de navegación, usar una ventana privada, cambiar de navegador o de puerto hace que no los veas. La única forma de conservarlos o moverlos es una **copia de seguridad**.

## Hacer una copia de seguridad

1. Abre **Configuración**.
2. En **Datos del espacio**, pulsa **Descargar copia JSON**.
3. El navegador descarga `alfredo-copia.json` con todos los clientes, productos y pedidos, incluida su preparación.
4. Guarda el archivo fuera del equipo (memoria USB, nube…). Te recomendamos renombrarlo con la fecha, por ejemplo `alfredo-copia-2026-12-15.json`.

**Resultado esperado:** un archivo JSON con `"version": 1` y las listas `clientes`, `productos` y `pedidos` ([formato](../datos/almacenamiento.md#formato-de-la-copia-de-seguridad)).

!!! tip "Con qué frecuencia"
    Haz una copia al final de cada jornada de trabajo y siempre antes de: restablecer datos, restaurar otra copia, borrar datos del navegador o actualizar la aplicación.

## Restaurar una copia

1. Abre **Configuración** y pulsa **Restaurar copia JSON**.
2. Elige el archivo de copia.
3. Alfredo **comprueba** la copia antes de tocar nada: formato y versión, todas las validaciones de los formularios, que cada pedido apunte a clientes y productos que existen y que haya stock para las reservas.
    - Si algo falla, aparece «No se puede restaurar la copia» con el motivo, y tus datos no cambian. Consulta los [mensajes de copia](../referencia/mensajes.md#copias-de-seguridad).
4. Si es válida, un diálogo resume su contenido (fecha y número de clientes, productos y pedidos). Pulsa **Restaurar copia**.
5. La página se recarga con los datos de la copia.

**Resultado esperado:** los indicadores de Resumen coinciden con los de la copia. Las preferencias no cambian.

La restauración **sustituye** todos los registros; no los mezcla. Si un paso de la escritura falla, Alfredo deja las tres listas como estaban.

## Restablecer los datos iniciales

Útil para empezar de cero o preparar una demostración.

1. Haz antes una copia de seguridad si quieres conservar los datos actuales.
2. En **Configuración**, pulsa **Restablecer datos iniciales** (botón rojo).
3. Confirma con **Restablecer**.

Se borran las claves de clientes, productos y pedidos y se vuelven a cargar los datos de `data/`. Las preferencias se conservan. Para tener datos con los que probar los informes, usa después **Informes → Cargar pedidos de ejemplo**.

## Usuarios y acceso

Alfredo es una aplicación **de un solo usuario y sin autenticación**:

- La pantalla de acceso (`login.html` y la demostración en Componentes) es una **maqueta de interfaz**: no comprueba credenciales.
- No hay usuarios, roles ni permisos que administrar. Quien abre el navegador del equipo tiene acceso completo.
- No hay sincronización: dos navegadores, o dos personas, tienen datos independientes. Está pensado para **una sola pestaña** abierta a la vez.

Para proteger los datos: usa una cuenta de sistema operativo con contraseña, no publiques el servidor fuera de `127.0.0.1` y guarda las copias en un lugar seguro, porque contienen datos personales de clientes (nombre, email y teléfono).

## Actualizar la aplicación

1. Haz una **copia de seguridad**.
2. Sustituye la carpeta por la nueva versión. Los datos del navegador no se tocan.
3. Arranca con `npm start` y comprueba la pantalla Resumen.
4. Si al abrirla aparece «Revisa el almacenamiento», el formato ha cambiado: restaura tu copia.

### Actualizar librerías y documentación

| Qué | Comando | Resultado |
|---|---|---|
| Dependencias de desarrollo | `npm ci` | `node_modules/` según `package-lock.json` |
| Librerías de informes y Swagger UI | `npm run lib` | Copias en `lib/` y `docs/api/swagger/` |
| Toda la documentación | `npm run docs` | `data/ayuda.json`, `docs/codigo/`, `ayuda/` y el PDF |
| Pruebas | `npm test` | Todas en verde |

## Registro de actividad

La aplicación no guarda un registro de cambios. El servidor de desarrollo muestra en la terminal la dirección al arrancar y los errores del asistente. Para investigar un problema, abre las herramientas del navegador (++f12++) y revisa la pestaña **Consola**.
