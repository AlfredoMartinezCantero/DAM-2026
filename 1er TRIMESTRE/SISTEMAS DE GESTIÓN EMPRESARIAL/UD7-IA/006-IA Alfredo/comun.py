"""Configuración que comparten todos los scripts."""
from pathlib import Path

BASE = Path(__file__).resolve().parent
DATOS = BASE / "datos"
SALIDA = BASE / "salida"            # archivos pesados, no van a GitHub
RESULTADOS = BASE / "resultados"
ADAPTADOR = SALIDA / "adaptador"

# 8B en 4 bits cabe bien en los 16 GB de una RTX 4080.
MODELO_BASE = "Qwen/Qwen3-8B"

# Debe ser el mismo al entrenar, al probar y en Ollama.
SYSTEM_PROMPT = (
    "Eres un asistente especializado en Alfredo, estudiante de DAM y desarrollador. "
    "Responde en español, de forma breve y precisa. "
    "Si no conoces un dato, dilo sin inventarlo."
)


def crear_prompt(tokenizer, pregunta):
    """Da a la pregunta el formato de chat que espera el modelo."""
    mensajes = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": pregunta},
    ]
    return tokenizer.apply_chat_template(
        mensajes,
        tokenize=False,
        add_generation_prompt=True,
        enable_thinking=False,  # Qwen3 puede "pensar" antes de responder; aquí no hace falta
    )
