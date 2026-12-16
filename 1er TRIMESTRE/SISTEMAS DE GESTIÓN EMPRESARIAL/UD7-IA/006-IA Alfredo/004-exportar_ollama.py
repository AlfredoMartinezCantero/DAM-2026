"""Une el adaptador al modelo, lo convierte a GGUF, lo comprime y lo instala en Ollama."""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path

import torch
from peft import PeftConfig, PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer

from comun import ADAPTADOR, SALIDA, SYSTEM_PROMPT

LLAMA_CPP = Path.home() / "llama.cpp"
FUSIONADO = SALIDA / "fusionado"
GGUF = SALIDA / "alfredo-f16.gguf"  # 16 bits, sin comprimir

# Mismo formato de chat que en el entrenamiento, con el bloque <think> vacío.
# temperature 0: elige siempre la palabra más probable, igual que 003-probar.py.
MODELFILE = f'''FROM ./NOMBRE.gguf

TEMPLATE """{{{{ if .System }}}}<|im_start|>system
{{{{ .System }}}}<|im_end|>
{{{{ end }}}}{{{{ if .Prompt }}}}<|im_start|>user
{{{{ .Prompt }}}}<|im_end|>
{{{{ end }}}}<|im_start|>assistant
<think>

</think>

{{{{ .Response }}}}<|im_end|>
"""

SYSTEM """{SYSTEM_PROMPT}"""

PARAMETER temperature 0
PARAMETER repeat_penalty 1
PARAMETER stop "<|im_start|>"
PARAMETER stop "<|im_end|>"
'''


def ejecutar(*comando, carpeta=None):
    comando = [str(parte) for parte in comando]
    print("\n>", " ".join(comando), flush=True)
    subprocess.run(comando, cwd=carpeta, check=True)


def fusionar():
    """Suma los pesos LoRA a los del modelo original."""
    nombre_base = PeftConfig.from_pretrained(str(ADAPTADOR)).base_model_name_or_path
    modelo = AutoModelForCausalLM.from_pretrained(nombre_base, torch_dtype=torch.float16)
    modelo = PeftModel.from_pretrained(modelo, str(ADAPTADOR)).merge_and_unload()
    modelo.config.use_cache = True
    shutil.rmtree(FUSIONADO, ignore_errors=True)  # restos de otro modelo
    modelo.save_pretrained(str(FUSIONADO))
    AutoTokenizer.from_pretrained(str(ADAPTADOR)).save_pretrained(str(FUSIONADO))
    print("Modelo fusionado en:", FUSIONADO)


def crear_gguf():
    """Une el modelo y lo pasa al formato GGUF."""
    if not ADAPTADOR.exists():
        raise SystemExit("No hay modelo entrenado. Ejecuta antes 002-entrenar.py")

    fusionar()

    if not LLAMA_CPP.exists():
        ejecutar("git", "clone", "--depth", "1",
                 "https://github.com/ggml-org/llama.cpp.git", LLAMA_CPP)

    ejecutar(sys.executable, LLAMA_CPP / "convert_hf_to_gguf.py", FUSIONADO,
             "--outfile", GGUF, "--outtype", "f16")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--desde-gguf", action="store_true",
                        help="aprovecha el GGUF de 16 bits que ya está creado")
    parser.add_argument("--nombre", default="alfredo", help="nombre del modelo en Ollama")
    args = parser.parse_args()
    nombre = args.nombre

    for programa in ("git", "ollama", "llama-quantize"):
        if shutil.which(programa) is None:
            raise SystemExit(f"Falta instalar: {programa} (mira el README)")

    if not args.desde_gguf:
        crear_gguf()
    elif not GGUF.exists():
        raise SystemExit(f"No existe {GGUF}. Ejecuta el script sin --desde-gguf")

    # Reduce los pesos de 16 a 4 bits: ocupa unas tres veces menos.
    # Se usan nombres sin ruta para evitar problemas con las tildes de las carpetas.
    ejecutar("llama-quantize", GGUF.name, f"{nombre}.gguf", "Q4_K_M", carpeta=SALIDA)

    modelfile = f"Modelfile-{nombre}"
    (SALIDA / modelfile).write_text(MODELFILE.replace("NOMBRE", nombre), encoding="utf-8")

    ejecutar("ollama", "create", nombre, "-f", modelfile, carpeta=SALIDA)

    print(f'\nListo. Pruébalo con:  ollama run {nombre} "¿Qué es MotoLink?"')


if __name__ == "__main__":
    main()
