"""Compara el modelo original con el entrenado, o permite chatear (--chat)."""
import argparse
import json

import torch
from peft import PeftConfig, PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig

from comun import ADAPTADOR, DATOS, RESULTADOS, crear_prompt

# No están en el dataset: comprueban que el modelo no ha olvidado lo que sabía.
PREGUNTAS_GENERALES = [
    "¿Cuál es la capital de Francia?",
    "¿Para qué sirve un bucle for en programación?",
]


def cargar():
    if not ADAPTADOR.exists():
        raise SystemExit("No hay modelo entrenado. Ejecuta antes 002-entrenar.py")

    nombre_base = PeftConfig.from_pretrained(str(ADAPTADOR)).base_model_name_or_path
    if not torch.cuda.is_available():
        raise SystemExit("PyTorch no detecta ninguna GPU NVIDIA. Revisa la instalación (README).")

    # Igual que al entrenar: 4 bits, porque entero (16 GB) no cabe en la gráfica.
    cuantizacion = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True,
        bnb_4bit_compute_dtype=torch.float16,
    )

    tokenizer = AutoTokenizer.from_pretrained(str(ADAPTADOR))
    modelo = AutoModelForCausalLM.from_pretrained(
        nombre_base, quantization_config=cuantizacion, device_map={"": 0}, torch_dtype=torch.float16
    )
    modelo = PeftModel.from_pretrained(modelo, str(ADAPTADOR))
    modelo.eval()
    return modelo, tokenizer


def responder(modelo, tokenizer, pregunta):
    texto = crear_prompt(tokenizer, pregunta)
    entrada = tokenizer(texto, return_tensors="pt", add_special_tokens=False).to(modelo.device)

    with torch.no_grad():
        salida = modelo.generate(
            input_ids=entrada["input_ids"],
            attention_mask=entrada["attention_mask"],
            max_new_tokens=120,
            do_sample=False,  # siempre la palabra más probable: resultado repetible
            pad_token_id=tokenizer.pad_token_id,
        )

    nuevos = salida[0][entrada["input_ids"].shape[1]:]
    return tokenizer.decode(nuevos, skip_special_tokens=True).strip()


def comparar(modelo, tokenizer):
    pruebas = []
    for linea in (DATOS / "validacion.jsonl").read_text(encoding="utf-8").splitlines():
        pregunta, respuesta = json.loads(linea)["messages"]
        pruebas.append((pregunta["content"], respuesta["content"]))
    for pregunta in PREGUNTAS_GENERALES:
        pruebas.append((pregunta, "(pregunta general, fuera del dataset)"))

    informe = [
        "# Comparación antes y después de entrenar",
        "",
        "Ninguna de estas preguntas se usó, con esta redacción, para entrenar.",
        "",
    ]

    for numero, (pregunta, esperada) in enumerate(pruebas, 1):
        with modelo.disable_adapter():  # sin LoRA = modelo original
            antes = responder(modelo, tokenizer, pregunta)
        despues = responder(modelo, tokenizer, pregunta)

        print(f"\n[{numero}/{len(pruebas)}] {pregunta}")
        print("  ANTES:  ", antes)
        print("  DESPUÉS:", despues)

        informe += [
            f"## {numero}. {pregunta}",
            "",
            f"- **Esperada:** {esperada}",
            f"- **Antes:** {' '.join(antes.split())}",
            f"- **Después:** {' '.join(despues.split())}",
            "",
        ]

    RESULTADOS.mkdir(exist_ok=True)
    destino = RESULTADOS / "comparacion.md"
    destino.write_text("\n".join(informe), encoding="utf-8")
    print("\nInforme guardado en:", destino)


def chatear(modelo, tokenizer):
    print("Escribe una pregunta, o 'salir' para terminar.")
    while True:
        pregunta = input("\nTú: ").strip()
        if pregunta.lower() == "salir":
            break
        if pregunta:
            print("IA:", responder(modelo, tokenizer, pregunta))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--chat", action="store_true", help="conversar con el modelo entrenado")
    args = parser.parse_args()

    modelo, tokenizer = cargar()
    if args.chat:
        chatear(modelo, tokenizer)
    else:
        comparar(modelo, tokenizer)


if __name__ == "__main__":
    main()
