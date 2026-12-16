# IA local entrenada con mis datos

**RA6 · Sistemas de Gestión Empresarial · 2.º DAM**

Un asistente que se ejecuta en mi ordenador y responde sobre mi perfil y mis proyectos como desarrollador. Parte de Qwen3-8B, un modelo abierto que no sabe nada de mí, y lo ajusta con preguntas y respuestas escritas sobre mis datos.

## Cómo funciona

| Paso | Archivo | Qué hace |
|---|---|---|
| 0 | `000-entorno.ps1` | Instala las librerías y comprueba la gráfica |
| 1 | `001-crear_dataset.py` | Convierte `datos/alfredo.txt` en dos archivos JSONL |
| 2 | `002-entrenar.py` | Ajusta el modelo con QLoRA |
| 3 | `003-probar.py` | Compara las respuestas de antes y de después |
| 4 | `004-exportar_ollama.py` | Une, convierte, comprime e instala el modelo en Ollama |

`comun.py` guarda lo que comparten los scripts: rutas, modelo e instrucciones del asistente.

## Ejecución

Requisitos: Windows, gráfica NVIDIA con 16 GB de memoria, 32 GB de RAM, Python, Git, Ollama, llama.cpp (`winget install -e --id ggml.llamacpp`) y unos 60 GB libres.

```powershell
powershell -ExecutionPolicy Bypass -File .\000-entorno.ps1
$py = "$HOME\.venv-ia\Scripts\python.exe"

& $py 001-crear_dataset.py
& $py 002-entrenar.py
& $py 003-probar.py
& $py 004-exportar_ollama.py
ollama run alfredo "¿Qué es MotoLink?"
```

Para comprobar que todo está bien instalado antes de descargar el modelo grande, se puede hacer un ensayo con uno pequeño: `& $py 002-entrenar.py --modelo Qwen/Qwen3-0.6B`.

Para conversar sin pasar por Ollama: `& $py 003-probar.py --chat`.

## Chatbot

`chatbot/iniciar.bat` abre un chat en el navegador con un doble clic. Arranca Ollama si está apagado, elige el modelo y sirve la página en `localhost`.

- **Con una gráfica NVIDIA de 8 GB o más** usa `alfredo-8b`.
- **En los demás equipos**, como un portátil, usa `alfredo-4b`.

Si el modelo no está en Ollama, lo instala desde `chatbot/modelos/`, donde hay que poner los archivos `.gguf` que crea el paso 4 con `--nombre alfredo-8b` o `--nombre alfredo-4b`. No se suben a GitHub por su tamaño.

No necesita Python: la página habla directamente con Ollama y el lanzador es un script de PowerShell.

## Decisiones

**Los datos.** Son 49 datos distintos, cada uno con varias formas de preguntarlo. En 43 de ellos, la última forma no se entrena: se reserva para validar. Así se ve si el modelo ha aprendido el dato o solo ha memorizado una frase. Quedan 185 ejemplos de entrenamiento y 43 de validación.

**Preguntas sin respuesta.** Hay ejemplos sobre datos privados o desconocidos en los que la respuesta correcta es «no tengo esa información», para que el modelo invente menos.

**El modelo.** Qwen3-8B es uno de los que usamos en clase y, en 4 bits, cabe en una RTX 4080. Qwen3.5-9B es más nuevo, pero [la guía de Unsloth](https://unsloth.ai/docs/de/modelle/qwen3.5/fine-tune) desaconseja entrenarlo en 4 bits, y en 16 bits pide 22 GB de memoria gráfica.

**QLoRA.** El modelo original se carga comprimido en 4 bits y no se modifica. Solo se entrenan unas matrices pequeñas añadidas a sus capas (LoRA). Por eso se puede hacer en una gráfica doméstica.

**Solo se aprende la respuesta.** En `labels`, los tokens de la pregunta valen -100, que significa «no calcules error aquí».

**Se guarda la mejor época.** Si el error de validación empieza a subir, el modelo está memorizando. Al terminar se recupera la época con menor error.

## Cambios respecto al código de clase

- Funciona en Windows: no hay rutas de Linux y `llama.cpp` se instala ya compilado.
- La validación usa preguntas reformuladas en lugar de un 10 % al azar.
- Se comparan las respuestas del modelo original y del entrenado.

## Primera versión y mejora

La primera versión se entrenó con 138 ejemplos. La mejor época fue la 5, con un error de validación de 0,072; a partir de la 6 subió a 0,080, señal de que el modelo empezaba a memorizar.

Al leer las respuestas, 8 de las 43 preguntas reservadas tenían datos falsos: por ejemplo, inventaba los nombres de mis padres y mezclaba Wilds Build Planner con Jujutsu Gesture Lab. Un error de validación bajo no garantiza que todo sea correcto.

Para la segunda versión añadí 47 ejemplos: más formas de preguntar los datos que fallaban y más casos en los que debe decir que no lo sabe. Las 43 preguntas de validación son las mismas, para poder comparar, aunque al elegir los ejemplos nuevos a partir de esos fallos la segunda medida es algo optimista.

| | Primera versión | Segunda versión |
|---|---|---|
| Ejemplos de entrenamiento | 138 | 185 |
| Mejor época | 5 | 7 |
| Error de validación | 0,072 | 0,031 |
| Respuestas con datos falsos (de 43) | 8 | 2 |

Las respuestas con datos falsos las he contado leyéndolas una a una.

**Fallos que quedan.** Dice que Jujutsu Gesture Lab no necesita webcam, aunque luego explica que la usa, y llama «aplicación web» a MotoLink, que es de Android. En otras tres preguntas no inventa nada, pero tampoco contesta a lo que se pregunta.

**Un efecto no deseado.** La primera versión decía cuál es la capital de Francia y la segunda se niega a responder. Al añadir tantos ejemplos de «no lo sé», el modelo los aplica también a cosas que sí sabía. Se podría corregir añadiendo preguntas generales al entrenamiento.

## Prueba con un modelo más pequeño

También entrené Qwen3-4B con los mismos 185 ejemplos, pensando en un portátil sin gráfica potente.

| | Qwen3-8B | Qwen3-4B |
|---|---|---|
| Error de validación | 0,031 | 0,037 |
| Respuestas con datos falsos (de 43) | 2 | 9 |

El error de validación es casi igual, pero el pequeño inventa bastante más: por ejemplo, dice que MotoLink tendrá un sistema de pedidos. Por eso el modelo elegido es el de 8B, y el de 4B queda para equipos que no puedan con él.

## Resultados

Cada `comparacion` tiene las respuestas de antes y de después, y cada `historial`, la evolución del error durante el entrenamiento.

- `comparacion-8b.md` e `historial-8b.json`: modelo final.
- `comparacion-4b.md` e `historial-4b.json`: modelo pequeño.
- `comparacion-v1.md` e `historial-v1.json`: primera versión del de 8B, con 138 ejemplos.

Al ejecutar los scripts se crean `comparacion.md` e `historial.json`.

La carpeta `salida/`, con los modelos, no se sube a GitHub por su tamaño.
