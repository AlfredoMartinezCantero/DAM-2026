import pyautogui
import requests
import base64
import json
import re
from PIL import ImageDraw

# 1. Realizamos una captura de pantalla
ruta = "/home/josevicente/Escritorio/escritorio.png"

captura = pyautogui.screenshot()
captura.save(ruta)

ancho, alto = captura.size

print(f"Captura realizada: {ancho}x{alto}")

# 2. Codificamos la imagen en Base64
with open(ruta, "rb") as archivo:
    imagen = base64.b64encode(archivo.read()).decode("utf-8")

# 3. Consultamos a Ollama
print("Consultando a Ollama...")

respuesta = requests.post(
    "http://localhost:11434/api/generate",
    json={
        "model": "gemma3:4b",
        "prompt": """
Find the Google Chrome application icon in this screenshot.

Return the center coordinates of the icon normalized
between 0 and 1000.

The top-left corner is (0,0).
The bottom-right corner is (1000,1000).

Return only a JSON object:

{"encontrado": true, "x": 500, "y": 500}

If the icon is not visible:

{"encontrado": false, "x": 0, "y": 0}
        """,
        "images": [imagen],
        "stream": False,
        "options": {
            "temperature": 0,
            "num_ctx": 8192,
            "num_predict": 512
        }
    },
    timeout=300
)

respuesta.raise_for_status()

# 4. Mostramos la respuesta completa de Ollama
resultado = respuesta.json()

print("\nRespuesta completa de Ollama:")
print(json.dumps(resultado, indent=4, ensure_ascii=False))

texto = resultado.get("response", "").strip()

print("\nTexto generado:")
print(repr(texto))

# 5. Comprobamos que exista una respuesta
if not texto:
    print("ERROR: Ollama ha devuelto una respuesta vacía")
    print("Motivo:", resultado.get("done_reason"))
    exit(1)

# 6. Extraemos el JSON de la respuesta
coincidencia = re.search(r"\{[^{}]*\}", texto, re.DOTALL)

if not coincidencia:
    print("ERROR: No se ha encontrado JSON en la respuesta")
    exit(1)

try:
    datos = json.loads(coincidencia.group())
except json.JSONDecodeError as error:
    print("ERROR: JSON incorrecto:", error)
    exit(1)

print("\nDatos interpretados:", datos)

# 7. Comprobamos si ha encontrado el icono
if datos.get("encontrado") is True:

    # Coordenadas sobre la captura
    x = int(float(datos["x"]) * ancho / 1000)
    y = int(float(datos["y"]) * alto / 1000)

    x = max(0, min(x, ancho - 1))
    y = max(0, min(y, alto - 1))

    print(f"Icono encontrado en: {x}, {y}")

    # 8. Dibujamos un círculo rojo para depuración
    dibujo = ImageDraw.Draw(captura)

    dibujo.ellipse(
        (x - 20, y - 20, x + 20, y + 20),
        outline="red",
        width=4
    )

    captura.save(
        "/home/josevicente/Escritorio/deteccion.png"
    )

    # 9. Adaptamos las coordenadas a la pantalla
    pantalla_ancho, pantalla_alto = pyautogui.size()

    x = int(x * pantalla_ancho / ancho)
    y = int(y * pantalla_alto / alto)

    # 10. Movemos el ratón
    pyautogui.moveTo(x, y, duration=5)

else:
    print("No se ha encontrado Google Chrome")