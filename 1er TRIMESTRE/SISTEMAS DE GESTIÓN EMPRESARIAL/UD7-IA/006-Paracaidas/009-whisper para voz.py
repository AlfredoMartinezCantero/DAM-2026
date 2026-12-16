from faster_whisper import WhisperModel
import sounddevice as sd
import numpy as np

# Configuración
frecuencia = 16000
duracion = 5

# Cargamos el modelo
modelo = WhisperModel(
    "small",
    device="cuda",
    compute_type="float16"
)

print("Escuchando... Pulsa Ctrl+C para terminar.")

try:
    while True:
        # Capturamos audio del micrófono
        audio = sd.rec(
            int(duracion * frecuencia),
            samplerate=frecuencia,
            channels=1,
            dtype="float32"
        )

        sd.wait()

        # Convertimos el audio en un array unidimensional
        audio = audio.flatten()

        # Detectamos y transcribimos la voz
        segmentos, informacion = modelo.transcribe(
            audio,
            language="es",
            beam_size=1,
            vad_filter=True
        )

        # Mostramos el texto detectado
        for segmento in segmentos:
            print(segmento.text.strip(), flush=True)

except KeyboardInterrupt:
    print("\nEscucha finalizada.")