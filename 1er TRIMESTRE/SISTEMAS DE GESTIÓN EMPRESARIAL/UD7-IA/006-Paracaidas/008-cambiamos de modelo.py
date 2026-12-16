import pyautogui
import requests
import base64
import json
import re
import io
from PIL import ImageDraw

MODELO = "qwen2.5vl:3b"

# Capturamos la pantalla
captura = pyautogui.screenshot().convert("RGB")
ancho, alto = captura.size

buffer = io.BytesIO()
captura.save(buffer, format="PNG")

imagen = base64.b64encode(
    buffer.getvalue()
).decode("utf-8")

# Consultamos al modelo
respuesta = requests.post(
    "http://localhost:11434/api/generate",
    json={
        "model": "qwen2.5vl:3b",
        "prompt": """
Locate the Google Chrome application launcher icon
in the Ubuntu desktop dock.

Ignore browser tabs and favicons.

Return the bounding box of the launcher icon
as a JSON object with the key bbox_2d,
containing xmin, ymin, xmax, ymax.

Use normalized coordinates from 0 to 1000.

Return null if the icon is not visible.
        """,
        "images": [imagen],
        "stream": False,
        "options": {
            "temperature": 0,
            "num_ctx": 8192,
            "num_predict": 256
        }
    },
    timeout=300
)

respuesta.raise_for_status()

texto = respuesta.json().get("response", "").strip()

print("Respuesta:", texto)

# Extraemos las coordenadas
coincidencia = re.search(
    r'"bbox_2d"\s*:\s*(\[[^\]]+\])',
    texto
)

if not coincidencia:
    print("No se ha encontrado el icono")
    exit(1)

bbox = json.loads(coincidencia.group(1))

if len(bbox) != 4:
    print("Coordenadas incorrectas")
    exit(1)

x1, y1, x2, y2 = bbox

if not (0 <= x1 < x2 <= 1000 and
        0 <= y1 < y2 <= 1000):
    print("Coordenadas fuera de rango")
    exit(1)

# Convertimos a coordenadas reales
x1 = int(x1 * ancho / 1000)
x2 = int(x2 * ancho / 1000)
y1 = int(y1 * alto / 1000)
y2 = int(y2 * alto / 1000)

x = (x1 + x2) // 2
y = (y1 + y2) // 2

print(f"Rectángulo: {x1}, {y1}, {x2}, {y2}")
print(f"Centro: {x}, {y}")

# Dibujamos el resultado
dibujo = ImageDraw.Draw(captura)

dibujo.rectangle(
    (x1, y1, x2, y2),
    outline="red",
    width=4
)

dibujo.ellipse(
    (x - 5, y - 5, x + 5, y + 5),
    fill="red"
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