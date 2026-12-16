import cv2
import torch

from flask import Flask, Response, render_template_string
from torch import nn
from torchvision import models, transforms
from PIL import Image

app = Flask(__name__)

# Seleccionamos el dispositivo
dispositivo = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

print("Dispositivo:", dispositivo)

# Cargamos el entrenamiento
datos = torch.load(
    "modelo.pth",
    map_location=dispositivo,
    weights_only=True
)

categorias = datos["categorias"]

# Reconstruimos el modelo
modelo = models.resnet18(weights=None)

modelo.fc = nn.Linear(
    modelo.fc.in_features,
    len(categorias)
)

modelo.load_state_dict(datos["modelo"])
modelo.to(dispositivo)
modelo.eval()

# Transformación de las imágenes
transformacion = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

# Función de reconocimiento
def reconocer(recorte):

    rgb = cv2.cvtColor(recorte, cv2.COLOR_BGR2RGB)

    imagen = Image.fromarray(rgb)

    entrada = transformacion(imagen)
    entrada = entrada.unsqueeze(0).to(dispositivo)

    with torch.inference_mode():

        resultado = modelo(entrada)

        probabilidades = torch.softmax(
            resultado,
            dim=1
        )

        confianza, indice = probabilidades.max(dim=1)

    return (
        categorias[indice.item()],
        confianza.item()
    )


# Generador de vídeo
def generar_video():

    camara = cv2.VideoCapture(0)

    camara.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
    camara.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)

    try:

        while True:

            correcto, fotograma = camara.read()

            if not correcto:
                break

            alto, ancho = fotograma.shape[:2]

            # Región central de reconocimiento
            tamano = min(300, ancho, alto)

            x = (ancho - tamano) // 2
            y = (alto - tamano) // 2

            recorte = fotograma[
                y:y + tamano,
                x:x + tamano
            ]

            # Reconocemos el contenido
            categoria, confianza = reconocer(recorte)

            if confianza >= 0.80:

                color = (0, 255, 0)

                texto = (
                    f"{categoria}: "
                    f"{confianza * 100:.2f}%"
                )

            else:

                color = (0, 165, 255)
                texto = "Logo no reconocido"

            # Dibujamos el rectángulo
            cv2.rectangle(
                fotograma,
                (x, y),
                (x + tamano, y + tamano),
                color,
                2
            )

            # Dibujamos la categoría
            cv2.putText(
                fotograma,
                texto,
                (x, max(25, y - 15)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                color,
                2
            )

            # Mostramos el dispositivo
            cv2.putText(
                fotograma,
                f"Dispositivo: {dispositivo}",
                (20, 35),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (255, 255, 255),
                2
            )

            # Convertimos el fotograma a JPEG
            correcto, buffer = cv2.imencode(
                ".jpg",
                fotograma
            )

            if not correcto:
                continue

            yield (
                b"--frame\r\n"
                b"Content-Type: image/jpeg\r\n\r\n"
                + buffer.tobytes()
                + b"\r\n"
            )

    finally:

        camara.release()


# Ruta de vídeo
@app.route("/video")
def video():

    return Response(
        generar_video(),
        mimetype="multipart/x-mixed-replace; boundary=frame"
    )


# Interfaz web
@app.route("/")
def index():

    return render_template_string("""
        <!doctype html>
        <html lang="es">
            <head>
                <meta charset="utf-8">
                <title>Reconocimiento de logos</title>

                <style>

                    * {
                        box-sizing: border-box;
                    }

                    body {
                        background: #101010;
                        color: white;
                        font-family: sans-serif;
                        margin: 0;
                        padding: 30px;
                        text-align: center;
                    }

                    h1 {
                        font-weight: normal;
                    }

                    p {
                        color: #aaa;
                    }

                    img {
                        width: 100%;
                        max-width: 1280px;
                        border: 1px solid #444;
                        border-radius: 10px;
                    }

                </style>
            </head>

            <body>

                <h1>Reconocimiento de logos</h1>

                <p>
                    Coloca un logo dentro del recuadro central
                </p>

                <img src="/video">

            </body>
        </html>
    """)


if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        threaded=True,
        debug=False
    )