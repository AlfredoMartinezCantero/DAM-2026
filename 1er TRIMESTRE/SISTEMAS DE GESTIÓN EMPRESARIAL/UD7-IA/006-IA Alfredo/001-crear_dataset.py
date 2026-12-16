"""Convierte datos/alfredo.txt en dos archivos JSONL: entrenamiento y validación."""
import json

from comun import DATOS


def leer_bloques(ruta):
    """Devuelve una lista de (preguntas, respuesta)."""
    bloques = []
    preguntas = []

    for numero, linea in enumerate(ruta.read_text(encoding="utf-8").splitlines(), 1):
        linea = linea.strip()

        if not linea or linea.startswith("#"):
            continue

        if linea.startswith("P:"):
            preguntas.append(linea[2:].strip())
        elif linea.startswith("R:"):
            if not preguntas:
                raise ValueError(f"Línea {numero}: hay una respuesta sin preguntas")
            bloques.append((preguntas, linea[2:].strip()))
            preguntas = []
        else:
            raise ValueError(f"Línea {numero}: debe empezar por P:, R: o #")

    if preguntas:
        raise ValueError("El último bloque no tiene respuesta")

    return bloques


def comprobar_repetidas(bloques):
    vistas = set()
    for preguntas, _ in bloques:
        for pregunta in preguntas:
            if pregunta.lower() in vistas:
                raise ValueError(f"Pregunta repetida: {pregunta}")
            vistas.add(pregunta.lower())


def guardar_jsonl(ruta, ejemplos):
    with ruta.open("w", encoding="utf-8") as archivo:
        for pregunta, respuesta in ejemplos:
            mensajes = [
                {"role": "user", "content": pregunta},
                {"role": "assistant", "content": respuesta},
            ]
            archivo.write(json.dumps({"messages": mensajes}, ensure_ascii=False) + "\n")


def main():
    bloques = leer_bloques(DATOS / "alfredo.txt")
    comprobar_repetidas(bloques)

    entrenamiento = []
    validacion = []

    for preguntas, respuesta in bloques:
        # La última forma de preguntar no se entrena: sirve para comprobar
        # si el modelo aprendió el dato o solo memorizó la frase.
        if len(preguntas) >= 4:
            validacion.append((preguntas[-1], respuesta))
            preguntas = preguntas[:-1]

        for pregunta in preguntas:
            entrenamiento.append((pregunta, respuesta))

    guardar_jsonl(DATOS / "entrenamiento.jsonl", entrenamiento)
    guardar_jsonl(DATOS / "validacion.jsonl", validacion)

    print(f"Datos distintos: {len(bloques)}")
    print(f"Ejemplos de entrenamiento: {len(entrenamiento)}")
    print(f"Ejemplos de validación: {len(validacion)}")


if __name__ == "__main__":
    main()
