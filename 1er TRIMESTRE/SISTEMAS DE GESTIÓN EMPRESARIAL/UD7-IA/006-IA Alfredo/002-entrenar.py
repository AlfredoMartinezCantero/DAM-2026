"""Ajusta Qwen3 con mis datos mediante QLoRA. Necesita una GPU NVIDIA."""
import argparse
import json

import torch
from datasets import Dataset
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    BitsAndBytesConfig,
    DataCollatorForSeq2Seq,
    Trainer,
    TrainingArguments,
    set_seed,
)

from comun import ADAPTADOR, DATOS, MODELO_BASE, RESULTADOS, SALIDA, crear_prompt


def cargar_dataset(ruta, tokenizer):
    """Pasa cada conversación a tokens."""
    ejemplos = []

    for linea in ruta.read_text(encoding="utf-8").splitlines():
        pregunta, respuesta = json.loads(linea)["messages"]

        texto_pregunta = crear_prompt(tokenizer, pregunta["content"])
        texto_respuesta = respuesta["content"] + tokenizer.eos_token

        ids_pregunta = tokenizer(texto_pregunta, add_special_tokens=False)["input_ids"]
        ids_respuesta = tokenizer(texto_respuesta, add_special_tokens=False)["input_ids"]

        ejemplos.append({
            "input_ids": ids_pregunta + ids_respuesta,
            "attention_mask": [1] * (len(ids_pregunta) + len(ids_respuesta)),
            # -100 = "no calcules error aquí": solo se aprende la respuesta.
            "labels": [-100] * len(ids_pregunta) + ids_respuesta,
        })

    return Dataset.from_list(ejemplos)


def cargar_modelo(nombre, dtype):
    """Carga el modelo en 4 bits y le añade las capas LoRA entrenables."""
    cuantizacion = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True,
        bnb_4bit_compute_dtype=dtype,
    )
    modelo = AutoModelForCausalLM.from_pretrained(
        nombre,
        quantization_config=cuantizacion,
        device_map={"": 0},
        torch_dtype=dtype,
    )
    modelo.config.use_cache = False
    modelo = prepare_model_for_kbit_training(
        modelo, gradient_checkpointing_kwargs={"use_reentrant": False}
    )

    lora = LoraConfig(
        r=16,
        lora_alpha=32,
        lora_dropout=0.05,
        task_type="CAUSAL_LM",
        target_modules=[
            "q_proj", "k_proj", "v_proj", "o_proj",
            "gate_proj", "up_proj", "down_proj",
        ],
    )
    modelo = get_peft_model(modelo, lora)
    modelo.print_trainable_parameters()
    return modelo


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--modelo", default=MODELO_BASE)
    parser.add_argument("--epocas", type=int, default=8)
    parser.add_argument("--lr", type=float, default=2e-4)
    parser.add_argument("--lote", type=int, default=4)
    args = parser.parse_args()

    if not torch.cuda.is_available():
        raise SystemExit("PyTorch no detecta ninguna GPU NVIDIA. Revisa la instalación (README).")

    set_seed(42)
    print("GPU:", torch.cuda.get_device_name(0))

    bf16 = torch.cuda.is_bf16_supported()
    dtype = torch.bfloat16 if bf16 else torch.float16

    tokenizer = AutoTokenizer.from_pretrained(args.modelo)
    entrenamiento = cargar_dataset(DATOS / "entrenamiento.jsonl", tokenizer)
    validacion = cargar_dataset(DATOS / "validacion.jsonl", tokenizer)
    print(f"Entrenamiento: {len(entrenamiento)} | Validación: {len(validacion)}")

    modelo = cargar_modelo(args.modelo, dtype)

    configuracion = TrainingArguments(
        output_dir=str(SALIDA / "checkpoints"),
        num_train_epochs=args.epocas,
        per_device_train_batch_size=args.lote,
        per_device_eval_batch_size=args.lote,
        learning_rate=args.lr,
        lr_scheduler_type="cosine",
        bf16=bf16,
        fp16=not bf16,
        gradient_checkpointing=True,
        gradient_checkpointing_kwargs={"use_reentrant": False},
        logging_steps=10,
        eval_strategy="epoch",
        save_strategy="epoch",
        save_total_limit=1,
        # Al acabar se queda con la época que menos falló en validación.
        load_best_model_at_end=True,
        metric_for_best_model="eval_loss",
        greater_is_better=False,
        report_to="none",
        seed=42,
    )

    trainer = Trainer(
        model=modelo,
        args=configuracion,
        train_dataset=entrenamiento,
        eval_dataset=validacion,
        data_collator=DataCollatorForSeq2Seq(tokenizer, label_pad_token_id=-100),
    )

    print("Error de validación antes de entrenar:", round(trainer.evaluate()["eval_loss"], 3))
    trainer.train()
    print("Error de validación después de entrenar:", round(trainer.evaluate()["eval_loss"], 3))

    trainer.save_model(str(ADAPTADOR))
    tokenizer.save_pretrained(str(ADAPTADOR))

    # Historial del entrenamiento, para poder enseñar cómo baja el error.
    RESULTADOS.mkdir(exist_ok=True)
    (RESULTADOS / "historial.json").write_text(
        json.dumps(trainer.state.log_history, indent=2), encoding="utf-8"
    )
    print("Adaptador guardado en:", ADAPTADOR)


if __name__ == "__main__":
    main()
