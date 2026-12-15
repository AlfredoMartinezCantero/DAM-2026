# Primeros pasos

Esta página explica cómo está organizada la pantalla de Alfredo, cómo moverte por ella y cómo pedir ayuda en cualquier momento.

## Partes de la pantalla

![Pantalla de Clientes con el menú lateral, la cabecera con el buscador y los botones, y la tabla de registros](../img/capturas/clientes.png)

1. **Menú lateral**: lleva a cada pantalla. La pantalla activa aparece resaltada. En pantallas estrechas, el menú se oculta y se abre con el botón ☰.
2. **Cabecera**: muestra dónde estás (por ejemplo, «Mi espacio / Clientes»). En Clientes, Productos y Pedidos incluye además el **buscador** y el botón **+ Nuevo**.
3. **Botón ?**: abre la ayuda de la pantalla actual.
4. **Contenido**: indicadores, tablas, formularios o informes, según la pantalla.
5. **Asistente IA**: botón flotante en la esquina inferior derecha. Consulta [Asistente IA](asistente.md).

## Las pantallas

| Pantalla | Para qué sirve |
|---|---|
| [Resumen](resumen.md) | Ver de un vistazo ventas confirmadas, pedidos y existencias |
| [Clientes](clientes.md) | Mantener la agenda de clientes |
| [Productos](productos.md) | Mantener el catálogo, los precios y el stock |
| [Pedidos](pedidos.md) | Registrar pedidos y reservar stock |
| [Preparación](preparacion.md) | Preparar los pedidos confirmados para su recogida |
| [Informes](informes.md) | Generar, imprimir y exportar informes |
| Manual de identidad | Consultar la marca, los colores y los componentes visuales |
| Componentes | Ver ejemplos de los componentes de la interfaz (formularios, avisos, ventanas) |
| [Configuración](configuracion.md) | Preferencias, copias de seguridad y restauración |

## Trabajar con formularios

Al crear o editar un registro se abre un **panel lateral** a la derecha:

- Los campos obligatorios se comprueban antes de guardar. Si falta alguno, el navegador señala el primero.
- Los errores de las reglas de negocio, como un email repetido o stock insuficiente, aparecen en rojo encima de los botones. Los datos que has escrito no se pierden.
- Puedes ensanchar el panel arrastrando su borde izquierdo.
- **Cancelar**, la **×** o ++esc++ cierran el panel sin guardar.

## La ayuda de cada pantalla

Alfredo tiene una ayuda **sensible al contexto**: siempre muestra lo que corresponde al sitio en el que estás.

- **Botón ? o tecla ++f1++**: abren el panel de ayuda de la pantalla actual. También puedes pulsar ++"?"++ cuando el cursor no esté en un campo de texto.
- **Ayuda de un campo**: si el cursor está en un campo con ayuda (por ejemplo, *Stock total*), ++f1++ muestra primero la explicación de ese campo.
- **Textos bajo los campos**: los campos que necesitan aclaración tienen una explicación breve debajo, que los lectores de pantalla leen al entrar en el campo.
- **Buscador de la ayuda**: dentro del panel puedes buscar en todo el manual sin salir de la aplicación.
- **Recorrido guiado**: el panel ofrece un recorrido interactivo por la pantalla. Consulta [Recorridos guiados](../tutoriales/recorridos.md).

![Panel de ayuda de la pantalla Productos con el resumen de la pantalla, los campos y el buscador](../img/capturas/ayuda-panel.png)

=== "Ayuda de un campo"

    Con el cursor en **Stock total** del formulario de producto, ++f1++ abre la ayuda con la explicación de ese campo arriba.

    ![Panel de ayuda abierto sobre el formulario de producto, encabezado por el recuadro «Campo: Stock total» con su explicación](../img/capturas/ayuda-campo.png)

=== "Buscar en la ayuda"

    Escribe en **Buscar en la ayuda**. Cada resultado abre el apartado del manual en una pestaña nueva.

    ![Buscador del panel de ayuda con la palabra «copia» y la lista de apartados del manual encontrados](../img/capturas/ayuda-busqueda.png)

Cierra el panel con la **×**, haciendo clic fuera de él o con ++esc++. El cursor vuelve al lugar en el que estaba.

## Dónde se guardan tus datos

Alfredo guarda los cambios **en el navegador** (almacenamiento local). No hay cuentas de usuario ni servidor de datos:

- Los datos son de ese navegador y ese equipo. Otro navegador o equipo empieza con los datos iniciales.
- Para llevarte los datos o protegerlos, usa **Configuración → Descargar copia JSON**. Consulta [Administración y copias](../admin/administracion.md).
