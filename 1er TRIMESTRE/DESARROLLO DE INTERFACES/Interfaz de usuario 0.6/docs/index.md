# Ayuda de Alfredo

**Alfredo** es un espacio de gestión para un pequeño negocio: guarda **clientes**, un **catálogo de productos** con existencias y **pedidos** que reservan stock. Además prepara los pedidos para su recogida, genera **informes** en PDF, Excel, CSV y HTML e incluye un **asistente** opcional con inteligencia artificial local.

Esta documentación acompaña a la versión **0.6** de la aplicación.

![Pantalla Resumen de Alfredo con indicadores, gráfica de importes por mes y estado de los pedidos](img/capturas/resumen.png)

## ¿Qué necesitas hacer?

| Quiero… | Empieza por |
|---|---|
| Aprender a usar Alfredo en cinco minutos | [Guía rápida](guia-rapida.md) |
| Seguir una tarea completa paso a paso | [Tutorial: del pedido al informe](tutoriales/pedido-a-informe.md) |
| Saber cómo se hace algo concreto | [Manual de usuario](usuario/primeros-pasos.md) |
| Consultar qué hace un botón, un campo o un mensaje | [Guía de referencia](referencia/pantallas.md) |
| Instalar Alfredo o resolver un problema | [Instalación](admin/instalacion.md) y [Solución de problemas](admin/problemas.md) |
| Hacer o restaurar una copia de seguridad | [Administración y copias](admin/administracion.md) |
| Conocer cómo se guardan los datos | [Modelo de datos](datos/modelo.md) |
| Ampliar o mantener el código | [Arquitectura](desarrollo/arquitectura.md) |

## Ayuda dentro de la aplicación

No hace falta salir de Alfredo para consultar la ayuda:

- Pulsa el botón **?** de la cabecera o la tecla ++f1++. Se abre la ayuda **de la pantalla en la que estás**.
- Si el cursor está en un campo de un formulario, ++f1++ muestra primero la explicación **de ese campo**.
- Los campos que necesitan aclaración tienen un texto de ayuda debajo.
- Desde el panel de ayuda puedes **buscar** en todo el manual e iniciar un **recorrido guiado**.

Todo se explica en [Primeros pasos](usuario/primeros-pasos.md#la-ayuda-de-cada-pantalla).

## Cómo está organizada esta documentación

- **Guía rápida y tutoriales**: para empezar y aprender haciendo.
- **Manual de usuario**: una página por pantalla, organizada por tareas.
- **Guía de referencia**: descripción precisa de pantallas, campos, validaciones, atajos y mensajes.
- **Datos**: modelo entidad-relación, diccionario de datos y estructura de `localStorage`.
- **Instalación y administración**: requisitos, instalación, configuración, copias de seguridad y problemas frecuentes.
- **Desarrollo**: arquitectura, API del asistente (OpenAPI), referencia del código (JSDoc) y cómo se genera esta documentación.

Usa el **buscador** de la parte superior para encontrar cualquier tema. También puedes [descargar el manual completo en PDF](descargas.md).
