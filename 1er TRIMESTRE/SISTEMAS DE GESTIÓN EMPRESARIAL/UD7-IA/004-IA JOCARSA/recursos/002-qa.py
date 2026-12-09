import requests
import json
import hashlib
import time
import re
from pathlib import Path

# ============================================================
# CONFIGURACIÓN
# ============================================================

BASE = Path(__file__).resolve().parent

ENTRADA = BASE / "recursos" / "001-markdown"
SALIDA = BASE / "recursos" / "002-jsonl"

OLLAMA_URL = "http://localhost:11434/api/chat"
MODELO = "gemma3:4b "

TAMANO_FRAGMENTO = 4000
SOLAPAMIENTO = 400
PREGUNTAS_POR_FRAGMENTO = 15
MAX_REINTENTOS = 5

SALIDA.mkdir(parents=True, exist_ok=True)

ARCHIVO_PROGRESO = SALIDA / "progreso.json"

sesion = requests.Session()

# ============================================================
# PROGRESO PERSISTENTE
# ============================================================

try:
    progreso = json.loads(
        ARCHIVO_PROGRESO.read_text(encoding="utf-8")
    )
except (FileNotFoundError, json.JSONDecodeError):
    progreso = {}

def guardar_progreso():
    temporal = ARCHIVO_PROGRESO.with_suffix(".tmp")

    temporal.write_text(
        json.dumps(progreso, ensure_ascii=False, indent=2),
        encoding="utf-8"
    )

    temporal.replace(ARCHIVO_PROGRESO)

# ============================================================
# DIVISIÓN DEL DOCUMENTO
# ============================================================

def fragmentar(texto):

    inicio = 0

    while inicio < len(texto):

        final = min(
            inicio + TAMANO_FRAGMENTO,
            len(texto)
        )

        # Intentar cortar al final de un párrafo
        if final < len(texto):

            corte = texto.rfind(
                "\n\n",
                inicio + TAMANO_FRAGMENTO // 2,
                final
            )

            if corte != -1:
                final = corte

        fragmento = texto[inicio:final].strip()

        if fragmento:
            yield fragmento

        if final >= len(texto):
            break

        inicio = max(inicio + 1, final - SOLAPAMIENTO)

# ============================================================
# IDENTIFICADORES Y DUPLICADOS
# ============================================================

def calcular_hash(texto):

    return hashlib.sha256(
        texto.encode("utf-8")
    ).hexdigest()


def normalizar(texto):

    texto = texto.lower().strip()
    texto = re.sub(r"[^\w\s]", "", texto)
    texto = re.sub(r"\s+", " ", texto)

    return texto


def cargar_preguntas_existentes(archivo):

    preguntas = set()

    if archivo.exists():

        with archivo.open("r", encoding="utf-8") as f:

            for linea in f:

                try:
                    dato = json.loads(linea)

                    preguntas.add(
                        normalizar(dato["question"])
                    )

                except (json.JSONDecodeError, KeyError):
                    continue

    return preguntas

# ============================================================
# CONSULTA A OLLAMA
# ============================================================

def generar_preguntas(fragmento, documento):

    sistema = """
Eres un especialista en generación de datasets de entrenamiento
para modelos de inteligencia artificial.

Tu objetivo es transformar documentación corporativa de JOCARSA
en preguntas y respuestas de máxima utilidad.

REGLAS OBLIGATORIAS:

1. Utiliza exclusivamente la información proporcionada.
2. No inventes información, precios, productos ni funcionalidades.
3. Cada pregunta debe mencionar explícitamente JOCARSA.
4. Si se habla de un producto, menciona también su nombre exacto.
5. Cada pregunta debe entenderse de forma independiente.
6. Cada respuesta debe entenderse de forma independiente.
7. Evita referencias como "este producto", "la empresa",
   "el sistema anterior" o "según el documento".
8. Genera preguntas variadas, naturales y útiles.
9. Incluye preguntas comerciales, técnicas y funcionales.
10. No generes preguntas redundantes.
11. Escribe en español.
12. Las respuestas deben ser completas, precisas y autocontenidas.
13. Si no hay suficiente información, genera menos preguntas.
14. Devuelve exclusivamente un objeto JSON válido.

FORMATO:

{
    "qa": [
        {
            "question": "Pregunta sobre JOCARSA",
            "answer": "Respuesta completa",
            "product": "Nombre del producto o JOCARSA",
            "category": "Categoría temática"
        }
    ]
}
"""

    prompt = f"""
DOCUMENTO DE ORIGEN: {documento}

Genera hasta {PREGUNTAS_POR_FRAGMENTO} preguntas y respuestas
a partir del siguiente fragmento.

CONTENIDO:

{fragmento}
"""

    payload = {
        "model": MODELO,
        "stream": False,
        "format": "json",
        "keep_alive": "30m",
        "messages": [
            {
                "role": "system",
                "content": sistema
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        "options": {
            "temperature": 0.2,
            "num_ctx": 8192,
            "num_predict": 4096
        }
    }

    for intento in range(1, MAX_REINTENTOS + 1):

        try:

            respuesta = sesion.post(
                OLLAMA_URL,
                json=payload,
                timeout=600
            )

            respuesta.raise_for_status()

            contenido = respuesta.json()["message"]["content"]

            datos = json.loads(contenido)

            preguntas = datos["qa"]

            if not isinstance(preguntas, list):
                raise ValueError("Formato incorrecto")

            return preguntas

        except (
            requests.RequestException,
            json.JSONDecodeError,
            KeyError,
            ValueError
        ) as error:

            print(
                f"  Error {intento}/{MAX_REINTENTOS}: {error}",
                flush=True
            )

            time.sleep(intento * 2)

    return None

# ============================================================
# PROCESAMIENTO DE DOCUMENTOS
# ============================================================

def procesar_documento(archivo):

    texto = archivo.read_text(encoding="utf-8")

    fragmentos = list(fragmentar(texto))

    destino = SALIDA / (
        archivo.relative_to(ENTRADA).with_suffix(".jsonl")
    )

    destino.parent.mkdir(parents=True, exist_ok=True)

    existentes = cargar_preguntas_existentes(destino)

    documento = str(archivo.relative_to(ENTRADA))

    total = len(fragmentos)
    generadas = 0

    print("\n" + "=" * 70)
    print(f"Documento: {documento}")
    print(f"Caracteres: {len(texto):,}")
    print(f"Fragmentos: {total}")
    print(f"Preguntas existentes: {len(existentes)}")
    print(f"Modelo: {MODELO}")
    print("=" * 70)

    with destino.open("a", encoding="utf-8") as salida:

        for indice, fragmento in enumerate(fragmentos, 1):

            identificador = calcular_hash(
                documento + "\n" + fragmento
            )

            porcentaje = indice / total * 100

            if identificador in progreso:

                print(
                    f"[{porcentaje:6.2f}%] "
                    f"{indice}/{total} | Ya procesado",
                    flush=True
                )

                continue

            print(
                f"[{porcentaje:6.2f}%] "
                f"{indice}/{total} | Generando...",
                flush=True
            )

            inicio = time.time()

            preguntas = generar_preguntas(
                fragmento,
                documento
            )

            if preguntas is None:

                print("  Fragmento pendiente por error")
                continue

            nuevas = 0

            for dato in preguntas:

                if not isinstance(dato, dict):
                    continue

                pregunta = str(
                    dato.get("question", "")
                ).strip()

                respuesta = str(
                    dato.get("answer", "")
                ).strip()

                producto = str(
                    dato.get("product", "JOCARSA")
                ).strip() or "JOCARSA"

                categoria = str(
                    dato.get("category", "general")
                ).strip()

                if not pregunta or not respuesta:
                    continue

                if "jocarsa" not in pregunta.lower():
                    continue

                clave = normalizar(pregunta)

                if clave in existentes:
                    continue

                registro = {
                    "question": pregunta,
                    "answer": respuesta,
                    "company": "JOCARSA",
                    "product": producto,
                    "category": categoria,
                    "source": documento,
                    "chunk": indice,
                    "source_hash": identificador
                }

                salida.write(
                    json.dumps(
                        registro,
                        ensure_ascii=False
                    ) + "\n"
                )

                salida.flush()

                existentes.add(clave)

                nuevas += 1
                generadas += 1

                print(f"  + {pregunta}", flush=True)

            # Registrar el fragmento completado
            progreso[identificador] = {
                "documento": documento,
                "fragmento": indice,
                "preguntas": nuevas
            }

            guardar_progreso()

            duracion = time.time() - inicio

            print(
                f"  OK | {nuevas} nuevas preguntas | "
                f"{duracion:.1f}s | "
                f"Total: {len(existentes)}",
                flush=True
            )

    print(f"\nDocumento procesado: {documento}")
    print(f"Nuevas preguntas: {generadas}")
    print(f"Dataset: {destino}")

# ============================================================
# PROGRAMA PRINCIPAL
# ============================================================

def main():

    if not ENTRADA.exists():

        print(f"No existe la carpeta: {ENTRADA}")
        return

    archivos = sorted(ENTRADA.rglob("*.md"))

    if not archivos:

        print("No se han encontrado documentos Markdown.")
        return

    print(f"Documentos encontrados: {len(archivos)}")

    for archivo in archivos:
        procesar_documento(archivo)

    print("\n" + "=" * 70)
    print("PROCESAMIENTO FINALIZADO")
    print(f"Datasets disponibles en: {SALIDA}")
    print("=" * 70)


if __name__ == "__main__":

    try:
        main()

    except KeyboardInterrupt:

        print("\nProcesamiento interrumpido.")
        print("El progreso anterior se ha conservado.")
        print("Ejecuta nuevamente el script para continuar.")