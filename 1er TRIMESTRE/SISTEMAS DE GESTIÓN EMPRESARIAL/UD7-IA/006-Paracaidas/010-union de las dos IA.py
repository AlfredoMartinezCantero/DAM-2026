
import pyautogui
import requests
import base64
import io
import json
import time
import sounddevice as sd
import numpy as np

from PIL import ImageDraw
from faster_whisper import WhisperModel

# ==========================================
# CONFIGURACIÓN
# ==========================================

OLLAMA = "http://localhost:11434/api/generate"

MODELO_VISION = "qwen2.5vl:3b"
MODELO_LENGUAJE = "qwen2.5:7b"

FRECUENCIA = 16000
DURACION = 5

TAMANO = 80
PASO = 40

VELOCIDAD_RATON = 1

pyautogui.FAILSAFE = True

# ==========================================
# CARGAR WHISPER
# ==========================================

print("Cargando Whisper...")

whisper = WhisperModel(
    "small",
    device="cuda",
    compute_type="float16"
)

# ==========================================
# COMUNICACIÓN CON OLLAMA
# ==========================================

def consultar_ollama(modelo, prompt, imagen=None, formato=None):

    datos = {
        "model": modelo,
        "prompt": prompt,
        "stream": False,
        "keep_alive": "10m",
        "options": {
            "temperature": 0,
            "num_ctx": 4096,
            "num_predict": 256 if imagen is None else 16
        }
    }

    if imagen is not None:
        datos["images"] = [imagen]

    if formato is not None:
        datos["format"] = formato

    respuesta = requests.post(
        OLLAMA,
        json=datos,
        timeout=120
    )

    respuesta.raise_for_status()

    return respuesta.json().get("response", "").strip()


# ==========================================
# ESCUCHAR AL USUARIO
# ==========================================

def escuchar():

    audio = sd.rec(
        int(DURACION * FRECUENCIA),
        samplerate=FRECUENCIA,
        channels=1,
        dtype="float32"
    )

    sd.wait()

    audio = audio.flatten()

    # Evitar procesar silencios
    if np.sqrt(np.mean(audio ** 2)) < 0.003:
        return ""

    segmentos, informacion = whisper.transcribe(
        audio,
        language="es",
        beam_size=1,
        vad_filter=True,
        condition_on_previous_text=False
    )

    texto = " ".join(
        segmento.text.strip()
        for segmento in segmentos
    )

    return texto.strip()


# ==========================================
# INTERPRETAR LA INSTRUCCIÓN
# ==========================================

def interpretar(instruccion):

    prompt = """
Eres un intérprete de instrucciones para controlar
un ordenador mediante el ratón y el teclado.

Convierte la instrucción del usuario en un objeto JSON.

Acciones disponibles:

- mover: mover el ratón hacia un elemento visual.
- clic: hacer clic sobre un elemento visual.
- dobleclic: hacer doble clic sobre un elemento visual.
- clicderecho: hacer clic derecho sobre un elemento visual.
- escribir: escribir un texto.
- tecla: pulsar una tecla.
- scroll: desplazar verticalmente.
- ninguna: no hay una instrucción válida.

Devuelve exclusivamente un objeto JSON con esta estructura:

{
    "accion": "mover",
    "objetivo": "Google Chrome logo",
    "zona": "izquierda",
    "texto": "",
    "tecla": "",
    "cantidad": 0
}

El objetivo visual debe estar descrito en inglés,
incluyendo características visuales si es posible.

La zona puede ser:
- izquierda
- derecha
- superior
- inferior
- pantalla

Para iconos de aplicaciones del dock de Ubuntu,
utiliza preferentemente izquierda.

Para scroll hacia abajo, cantidad negativa.
Para scroll hacia arriba, cantidad positiva.

Para abrir una aplicación desde el dock, utiliza clic.

Si no hay una instrucción clara, utiliza ninguna.

No inventes instrucciones adicionales.

Instrucción del usuario:
""" + instruccion

    respuesta = consultar_ollama(
        MODELO_LENGUAJE,
        prompt,
        formato="json"
    )

    print("Interpretación:", respuesta)

    return json.loads(respuesta)


# ==========================================
# RECONOCER UN ELEMENTO VISUAL
# ==========================================

def reconocer(recorte, objetivo):

    recorte = recorte.resize((320, 320))

    buffer = io.BytesIO()

    recorte.save(buffer, format="PNG")

    imagen = base64.b64encode(
        buffer.getvalue()
    ).decode("utf-8")

    prompt = f"""
Does this image contain the following visual element?

{objetivo}

Only answer YES if the requested element is
clearly visible in this image.

Do not confuse it with similar elements.

Answer exclusively YES or NO.
"""

    respuesta = consultar_ollama(
        MODELO_VISION,
        prompt,
        imagen=imagen
    )

    respuesta = respuesta.strip().upper()

    print("Visión:", repr(respuesta))

    return respuesta.rstrip(".!") == "YES"


# ==========================================
# GENERAR REGIONES DE BÚSQUEDA
# ==========================================

def generar_regiones(ancho, alto, zona):

    if zona == "izquierda":
        limites = (0, 0, min(80, ancho), alto)

    elif zona == "derecha":
        limites = (max(0, ancho - 80), 0, ancho, alto)

    elif zona == "superior":
        limites = (0, 0, ancho, min(80, alto))

    elif zona == "inferior":
        limites = (0, max(0, alto - 80), ancho, alto)

    else:
        limites = (0, 0, ancho, alto)

    xmin, ymin, xmax, ymax = limites

    for y in range(ymin, ymax, PASO):
        for x in range(xmin, xmax, PASO):

            yield (
                x,
                y,
                min(x + TAMANO, xmax),
                min(y + TAMANO, ymax)
            )


# ==========================================
# BUSCAR UN ELEMENTO EN PANTALLA
# ==========================================

def buscar_elemento(objetivo, zona):

    captura = pyautogui.screenshot().convert("RGB")

    ancho, alto = captura.size

    print(f"Buscando: {objetivo}")
    print(f"Zona: {zona}")

    for region in generar_regiones(ancho, alto, zona):

        x1, y1, x2, y2 = region

        recorte = captura.crop(region)

        print(f"Analizando región: {region}")

        if reconocer(recorte, objetivo):

            x = (x1 + x2) // 2
            y = (y1 + y2) // 2

            dibujo = ImageDraw.Draw(captura)

            dibujo.rectangle(
                region,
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

            pantalla_ancho, pantalla_alto = pyautogui.size()

            x = int(x * pantalla_ancho / ancho)
            y = int(y * pantalla_alto / alto)

            print(f"Elemento encontrado: {x}, {y}")

            return x, y

    return None


# ==========================================
# EJECUTAR INSTRUCCIÓN
# ==========================================

def ejecutar(orden):

    accion = orden.get("accion", "ninguna")
    objetivo = orden.get("objetivo", "")
    zona = orden.get("zona", "pantalla")

    if accion == "ninguna":

        print("No hay una instrucción válida.")
        return

    # Acciones visuales

    if accion in [
        "mover",
        "clic",
        "dobleclic",
        "clicderecho"
    ]:

        if not objetivo:
            print("No se ha especificado un objetivo.")
            return

        posicion = buscar_elemento(objetivo, zona)

        if posicion is None:

            print("No se ha encontrado el elemento.")
            return

        x, y = posicion

        pyautogui.moveTo(
            x,
            y,
            duration=VELOCIDAD_RATON
        )

        time.sleep(0.3)

        if accion == "clic":
            pyautogui.click()

        elif accion == "dobleclic":
            pyautogui.doubleClick(interval=0.15)

        elif accion == "clicderecho":
            pyautogui.rightClick()

    # Escribir texto

    elif accion == "escribir":

        texto = orden.get("texto", "")

        pyautogui.write(
            texto,
            interval=0.05
        )

    # Pulsar una tecla

    elif accion == "tecla":

        tecla = orden.get("tecla", "").lower()

        if tecla in pyautogui.KEYBOARD_KEYS:
            pyautogui.press(tecla)
        else:
            print("Tecla no reconocida.")
            return

    # Desplazamiento vertical

    elif accion == "scroll":

        cantidad = int(orden.get("cantidad", 0))

        cantidad = max(-20, min(20, cantidad))

        pyautogui.scroll(cantidad)

    else:
        print("Acción no soportada.")
        return

    print("Acción ejecutada.")


# ==========================================
# BUCLE PRINCIPAL INFINITO
# ==========================================

print("\nAsistente de control por voz iniciado.")
print("Pulsa Ctrl+C para terminar.")

try:

    while True:

        try:

            print("\nEscuchando...")

            instruccion = escuchar()

            if not instruccion:
                continue

            print(f"Usuario: {instruccion}")

            orden = interpretar(instruccion)

            ejecutar(orden)

            time.sleep(0.5)

            print("Volviendo a escuchar...")

        except pyautogui.FailSafeException:

            print("Parada de seguridad activada.")
            break

        except Exception as error:

            print(f"Error: {error}")

            time.sleep(1)

except KeyboardInterrupt:

    print("\nAsistente finalizado.")
