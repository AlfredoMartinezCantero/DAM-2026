import pyautogui
import requests
import base64
import re
import io
from PIL import ImageDraw, ImageFont

MODELO = "gemma3:4b"
COLUMNAS = 12
FILAS = 8

# 1. Capturamos la pantalla
captura = pyautogui.screenshot().convert("RGB")
ancho, alto = captura.size

ancho_celda = ancho / COLUMNAS
alto_celda = alto / FILAS

# 2. Dibujamos una cuadrícula numerada
imagen = captura.copy()
dibujo = ImageDraw.Draw(imagen)

fuente = ImageFont.truetype(
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    22
)

for fila in range(FILAS):
    for columna in range(COLUMNAS):

        numero = fila * COLUMNAS + columna + 1

        x = int(columna * ancho_celda)
        y = int(fila * alto_celda)

        dibujo.rectangle(
            (
                x,
                y,
                int(x + ancho_celda),
                int(y + alto_celda)
            ),
            outline="red",
            width=2
        )

        dibujo.text(
            (x + 5, y + 5),
            str(numero),
            font=fuente,
            fill="yellow",
            stroke_width=2,
            stroke_fill="black"
        )

imagen.save("/home/josevicente/Escritorio/cuadricula.png")

# 3. Codificamos la imagen
buffer = io.BytesIO()
imagen.save(buffer, format="PNG")

base64_imagen = base64.b64encode(
    buffer.getvalue()
).decode("utf-8")

# 4. Consultamos a Ollama
respuesta = requests.post(
    "http://localhost:11434/api/generate",
    json={
        "model": MODELO,
        "prompt": """
This screenshot contains a numbered red grid.

Find the Google Chrome application icon.
It is a circular red, green and yellow icon
with a blue center.

Return ONLY the number of the grid cell
containing the center of the Chrome icon.

If Chrome is not visible, return 0.

Do not explain your answer.
        """,
        "images": [base64_imagen],
        "stream": False,
        "options": {
            "temperature": 0,
            "num_ctx": 8192,
            "num_predict": 32
        }
    },
    timeout=300
)

respuesta.raise_for_status()

texto = respuesta.json().get("response", "").strip()

print("Respuesta:", repr(texto))

# 5. Interpretamos el número
coincidencia = re.fullmatch(r"\d+", texto)

if not coincidencia:
    print("Respuesta no válida")
    exit(1)

numero = int(coincidencia.group())

if numero == 0:
    print("Chrome no encontrado")
    exit()

if not 1 <= numero <= COLUMNAS * FILAS:
    print("Celda fuera de rango")
    exit(1)

# 6. Calculamos la posición de la celda
fila = (numero - 1) // COLUMNAS
columna = (numero - 1) % COLUMNAS

x = int((columna + 0.5) * ancho_celda)
y = int((fila + 0.5) * alto_celda)

print(f"Celda: {numero}")
print(f"Coordenadas: {x}, {y}")

# 7. Guardamos una imagen de comprobación
dibujo = ImageDraw.Draw(imagen)

dibujo.ellipse(
    (x - 20, y - 20, x + 20, y + 20),
    outline="lime",
    width=5
)

imagen.save("/home/josevicente/Escritorio/deteccion.png")

# 8. Movemos el ratón
pantalla_ancho, pantalla_alto = pyautogui.size()

pyautogui.moveTo(
    int(x * pantalla_ancho / ancho),
    int(y * pantalla_alto / alto),
    duration=3
)