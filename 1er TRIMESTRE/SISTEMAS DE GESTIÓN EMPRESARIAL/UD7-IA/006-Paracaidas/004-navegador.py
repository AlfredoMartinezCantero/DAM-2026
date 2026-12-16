import pyautogui
import requests
import base64
import json

# 1. Realizamos una captura de pantalla
ruta = "/home/josevicente/Escritorio/escritorio.jpg"

captura = pyautogui.screenshot()
captura.save(ruta)

ancho, alto = captura.size

# 2. Codificamos la imagen en Base64
with open(ruta, "rb") as archivo:
    imagen = base64.b64encode(archivo.read()).decode("utf-8")

# 3. Consultamos a Ollama
respuesta = requests.post(
    "http://localhost:11434/api/generate",
    json={
        "model": "qwen3-vl:4b",
        "prompt": """
            Localiza el icono de Google Chrome en esta captura
            de pantalla.

            Devuelve las coordenadas del centro del icono,
            normalizadas entre 0 y 1000.

            El origen (0,0) está en la esquina superior izquierda.
            La esquina inferior derecha es (1000,1000).

            Responde exclusivamente con este formato JSON:

            {"encontrado": true, "x": 500, "y": 500}

            Si no encuentras el icono, devuelve:

            {"encontrado": false, "x": 0, "y": 0}
        """,
        "images": [imagen],
        "stream": False,
        "format": "json",
        "options": {
            "temperature": 0
        }
    },
    timeout=120
)

respuesta.raise_for_status()

# 4. Interpretamos la respuesta
datos = json.loads(respuesta.json()["response"])

print(datos)

# 5. Movemos el ratón
if datos["encontrado"]:
    ancho_pantalla, alto_pantalla = pyautogui.size()

    x = int(datos["x"] * ancho_pantalla / 1000)
    y = int(datos["y"] * alto_pantalla / 1000)

    x = max(0, min(x, ancho_pantalla - 1))
    y = max(0, min(y, alto_pantalla - 1))

    print(f"Icono encontrado en: {x}, {y}")

    pyautogui.moveTo(x, y, duration=5)
else:
    print("No se ha encontrado Google Chrome")