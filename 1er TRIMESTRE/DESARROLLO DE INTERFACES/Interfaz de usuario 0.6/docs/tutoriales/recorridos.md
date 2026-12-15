# Recorridos guiados en la aplicación

Además de los tutoriales de este manual, Alfredo incluye **recorridos guiados interactivos**. La aplicación resalta cada control y explica para qué sirve, mientras cambia de pantalla por ti.

![Recorrido guiado resaltando el buscador de la pantalla Clientes, con la tarjeta «Paso 3 de 8»](../img/capturas/recorrido.png)

## Cómo iniciar un recorrido

- **La primera vez** que abres Alfredo, el Resumen muestra el aviso «¿Es tu primera vez en Alfredo?». Pulsa **Empezar recorrido**. Si eliges **Ahora no**, el aviso no vuelve a aparecer.
- **En cualquier momento**: pulsa **?** o ++f1++ y, en el panel de ayuda, pulsa **Iniciar recorrido**. Se propone el recorrido que corresponde a la pantalla actual.

## Cómo se maneja

| Control | Acción |
|---|---|
| **Siguiente** / **Terminar** | Pasa al paso siguiente. En el último paso, termina el recorrido |
| **Anterior** | Vuelve al paso anterior |
| **Salir del recorrido** o ++esc++ | Termina el recorrido en cualquier momento |
| ++tab++ | Recorre los botones de la tarjeta; el foco no sale de ella mientras el recorrido está abierto |

Al terminar, el foco vuelve al botón **?** de la cabecera, para que puedas repetir el recorrido cuando quieras.

## Recorridos disponibles

--8<-- "recorridos.md"

!!! note "Para quien mantiene la aplicación"
    Los recorridos se definen en `data/recorridos.json`: cada paso indica la pantalla (`ruta`), el control que se resalta (`selector`), un título y un texto. La tabla anterior se genera a partir de ese archivo, así que la documentación y la aplicación no se pueden desincronizar. Más detalles en [Cómo se genera esta documentación](../desarrollo/documentacion.md).
