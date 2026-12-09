import requests
from pathlib import Path

url = "https://jocarsa.com/conocimiento/JOCARSA.md"

carpeta = Path("recursos/001-markdown")
archivo = carpeta / "JOCARSA.md"

try:
    # Crear la carpeta de destino
    carpeta.mkdir(parents=True, exist_ok=True)

    # Descargar el documento
    respuesta = requests.get(url, timeout=60)
    respuesta.raise_for_status()

    # Guardar el contenido original
    archivo.write_bytes(respuesta.content)

    print(f"Descarga completada: {archivo}")
    print(f"Tamaño: {archivo.stat().st_size:,} bytes")

except requests.RequestException as error:
    print(f"Error de descarga: {error}")

except OSError as error:
    print(f"Error de escritura: {error}")