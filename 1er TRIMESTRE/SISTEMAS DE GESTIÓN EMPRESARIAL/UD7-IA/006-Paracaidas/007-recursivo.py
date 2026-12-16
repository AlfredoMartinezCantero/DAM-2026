import pyautogui
import requests
import base64
import io
import re
from PIL import ImageDraw, ImageFont

MODELO = "gemma3:4b"
ITERACIONES = 4

captura = pyautogui.screenshot().convert("RGB")
ancho, alto = captura.size

objetivo = """
The Google Chrome launcher icon in the Ubuntu desktop dock.

It is a large circular icon with red, green and yellow
outer sections and a blue circular center.

Ignore browser tabs, favicons, websites, text and
the browser toolbar.

Find the application launcher icon only.
"""

def consultar(imagen):

    buffer = io.BytesIO()
    imagen.save(buffer, format="PNG")

    codificada = base64.b64encode(
        buffer.getvalue()
    ).decode("utf-8")

    respuesta = requests.post(
        "http://localhost:11434/api/generate",
        json={
            "model": MODELO,
            "prompt": objetivo + """
The image is divided into 9 numbered regions.

Which region contains the center of the target icon?

Return only the region number, from 1 to 9.
Return 0 if the target is not visible.
""",
            "images": [codificada],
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

    print("Ollama:", repr(texto))

    coincidencia = re.fullmatch(r"[0-9]", texto)

    if coincidencia:
        return int(coincidencia.group())

    return 0


# Región inicial: toda la pantalla
x1, y1 = 0, 0
x2, y2 = ancho, alto

for iteracion in range(ITERACIONES):

    # Recortamos la región actual
    recorte = captura.crop((x1, y1, x2, y2))

    # Ampliamos para facilitar el reconocimiento
    imagen = recorte.resize((900, 900))

    dibujo = ImageDraw.Draw(imagen)

    fuente = ImageFont.truetype(
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        36
    )

    # Dibujamos una cuadrícula de 3x3
    for fila in range(3):
        for columna in range(3):

            numero = fila * 3 + columna + 1

            x = columna * 300
            y = fila * 300

            dibujo.rectangle(
                (x, y, x + 299, y + 299),
                outline="red",
                width=3
            )

            dibujo.text(
                (x + 10, y + 10),
                str(numero),
                font=fuente,
                fill="yellow",
                stroke_width=3,
                stroke_fill="black"
            )

    imagen.save(
        f"/home/josevicente/Escritorio/paso-{iteracion}.png"
    )

    numero = consultar(imagen)

    if numero == 0:
        print("No se ha localizado el objetivo")
        exit(1)

    fila = (numero - 1) // 3
    columna = (numero - 1) % 3

    ancho_region = (x2 - x1) / 3
    alto_region = (y2 - y1) / 3

    nuevo_x1 = int(x1 + columna * ancho_region)
    nuevo_y1 = int(y1 + fila * alto_region)

    nuevo_x2 = int(x1 + (columna + 1) * ancho_region)
    nuevo_y2 = int(y1 + (fila + 1) * alto_region)

    x1, y1 = nuevo_x1, nuevo_y1
    x2, y2 = nuevo_x2, nuevo_y2

    print(
        f"Iteración {iteracion + 1}: "
        f"región {numero}, "
        f"rectángulo {x1}, {y1}, {x2}, {y2}"
    )

# Calculamos el centro final
x = (x1 + x2) // 2
y = (y1 + y2) // 2

print(f"Posición final: {x}, {y}")

# Dibujamos el resultado
dibujo = ImageDraw.Draw(captura)

dibujo.rectangle(
    (x1, y1, x2, y2),
    outline="lime",
    width=3
)

dibujo.ellipse(
    (x - 10, y - 10, x + 10, y + 10),
    outline="red",
    width=3
)

captura.save(
    "/home/josevicente/Escritorio/deteccion.png"
)

# Movemos el ratón
pantalla_ancho, pantalla_alto = pyautogui.size()

pyautogui.moveTo(
    int(x * pantalla_ancho / ancho),
    int(y * pantalla_alto / alto),
    duration=3
)