#!/usr/bin/env python3

import os
import sys
import gc
import json
import random
import shutil
import hashlib
import subprocess
from pathlib import Path

os.environ["TOKENIZERS_PARALLELISM"] = "false"
os.environ["PYTORCH_CUDA_ALLOC_CONF"] = "expandable_segments:True"

import torch

from datasets import Dataset

from huggingface_hub import snapshot_download

from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    BitsAndBytesConfig,
    TrainingArguments,
    Trainer,
    set_seed
)

from transformers.trainer_utils import get_last_checkpoint

from peft import (
    LoraConfig,
    PeftModel,
    get_peft_model,
    prepare_model_for_kbit_training
)

# ============================================================
# CONFIGURACIÓN
# ============================================================

BASE = Path(__file__).resolve().parent

RECURSOS = BASE / "recursos"

ENTRADA = RECURSOS / "002-jsonl"
SALIDA = RECURSOS / "003-modelos"

LLAMA_CPP = BASE / "herramientas" / "llama.cpp"

NOMBRE_OLLAMA = "jocarsa"

SEMILLA = 42

SYSTEM_PROMPT = (
    "Eres un asistente especializado en JOCARSA, "
    "su actividad empresarial, sus productos y servicios. "
    "Responde en español de forma precisa y profesional. "
    "Si desconoces una información, indícalo sin inventar datos."
)

MODELOS = [
    "Qwen/Qwen2.5-0.5B-Instruct",
    "Qwen/Qwen2.5-1.5B-Instruct",
    "Qwen/Qwen2.5-3B-Instruct",
    "Qwen/Qwen2.5-7B-Instruct",
    "Qwen/Qwen2.5-14B-Instruct",
    "Qwen/Qwen3-0.6B",
    "Qwen/Qwen3-1.7B",
    "Qwen/Qwen3-4B",
    "Qwen/Qwen3-8B",
    "Qwen/Qwen3-14B"
]

CUANTIZACIONES = [
    "Q4_K_M",
    "Q5_K_M",
    "Q8_0",
    "Q2_K"
]

PERFILES = [
    {
        "nombre": "Prueba rápida",
        "epochs": 1,
        "contexto": 512,
        "rank": 8,
        "acumulacion": 4,
        "learning_rate": 2e-4
    },
    {
        "nombre": "Equilibrado",
        "epochs": 3,
        "contexto": 1024,
        "rank": 16,
        "acumulacion": 8,
        "learning_rate": 1e-4
    },
    {
        "nombre": "Alta calidad",
        "epochs": 5,
        "contexto": 2048,
        "rank": 32,
        "acumulacion": 16,
        "learning_rate": 5e-5
    }
]

SALIDA.mkdir(parents=True, exist_ok=True)

# ============================================================
# UTILIDADES
# ============================================================

def titulo(texto):

    print("\n" + "=" * 70)
    print(texto)
    print("=" * 70, flush=True)


def ejecutar(comando, cwd=None):

    comando = [str(x) for x in comando]

    print("\n$ " + " ".join(comando), flush=True)

    subprocess.run(
        comando,
        cwd=cwd,
        check=True
    )


def seleccionar(titulo_menu, opciones, defecto=1):

    titulo(titulo_menu)

    for i, opcion in enumerate(opciones, 1):

        if isinstance(opcion, dict):
            opcion = opcion["nombre"]

        print(f"  {i:2d}. {opcion}")

    while True:

        valor = input(
            f"\nSelecciona una opción [{defecto}]: "
        ).strip()

        if not valor:
            valor = str(defecto)

        try:

            indice = int(valor) - 1

            if 0 <= indice < len(opciones):
                return opciones[indice]

        except ValueError:
            pass

        print("Opción incorrecta.")


def limpiar_memoria():

    gc.collect()

    if torch.cuda.is_available():
        torch.cuda.empty_cache()


def comprobar_sistema():

    titulo("COMPROBACIÓN DEL SISTEMA")

    if not torch.cuda.is_available():

        raise RuntimeError(
            "PyTorch no detecta ninguna GPU CUDA."
        )

    gpu = torch.cuda.get_device_properties(0)

    print(f"GPU: {gpu.name}")
    print(f"VRAM: {gpu.total_memory / 1024**3:.2f} GiB")
    print(f"CUDA: {torch.version.cuda}")
    print(f"CPU: {os.cpu_count()} núcleos lógicos")
    print(f"PyTorch: {torch.__version__}")

    for programa in ["git", "cmake", "ollama"]:

        if shutil.which(programa) is None:

            raise RuntimeError(
                f"No se encuentra el programa: {programa}"
            )

    libre = shutil.disk_usage(SALIDA).free

    print(f"Disco disponible: {libre / 1024**3:.2f} GiB")

    ejecutar(["ollama", "list"])


# ============================================================
# CARGAR DATASET JSONL
# ============================================================

def cargar_dataset():

    titulo("CARGANDO DATASET")

    registros = []
    existentes = set()

    archivos = sorted(ENTRADA.rglob("*.jsonl"))

    if not archivos:

        raise RuntimeError(
            f"No existen archivos JSONL en {ENTRADA}"
        )

    for archivo in archivos:

        print(f"Leyendo: {archivo}")

        with archivo.open("r", encoding="utf-8") as f:

            for numero, linea in enumerate(f, 1):

                try:

                    dato = json.loads(linea)

                    pregunta = dato["question"].strip()
                    respuesta = dato["answer"].strip()

                    if not pregunta or not respuesta:
                        continue

                    clave = " ".join(
                        pregunta.lower().split()
                    )

                    if clave in existentes:
                        continue

                    existentes.add(clave)

                    registros.append({
                        "question": pregunta,
                        "answer": respuesta
                    })

                except (
                    json.JSONDecodeError,
                    KeyError,
                    AttributeError,
                    TypeError
                ):

                    print(
                        f"  Línea inválida: {numero}"
                    )

    if len(registros) < 10:

        raise RuntimeError(
            "Se necesitan al menos 10 preguntas válidas."
        )

    random.Random(SEMILLA).shuffle(registros)

    print(f"Preguntas válidas: {len(registros):,}")

    return registros


# ============================================================
# DESCARGA DEL MODELO ORIGINAL
# ============================================================

def descargar_modelo(modelo_hf, destino):

    titulo("DESCARGANDO MODELO DE HUGGING FACE")

    snapshot_download(
        repo_id=modelo_hf,
        local_dir=str(destino),
        allow_patterns=[
            "*.json",
            "*.safetensors",
            "*.txt",
            "*.model",
            "*.jinja",
            "*.tiktoken",
            "LICENSE*",
            "README*"
        ]
    )

    print(f"Modelo descargado en: {destino}")


# ============================================================
# PREPARACIÓN DEL DATASET
# ============================================================

def preparar_dataset(registros, tokenizer, contexto, es_qwen3):

    titulo("TOKENIZANDO DATASET")

    ejemplos = []
    descartados = 0

    opciones = {}

    if es_qwen3:
        opciones["enable_thinking"] = False

    for registro in registros:

        mensajes = [
            {
                "role": "system",
                "content": SYSTEM_PROMPT
            },
            {
                "role": "user",
                "content": registro["question"]
            }
        ]

        prompt = tokenizer.apply_chat_template(
            mensajes,
            tokenize=False,
            add_generation_prompt=True,
            **opciones
        )

        completo = tokenizer.apply_chat_template(
            mensajes + [
                {
                    "role": "assistant",
                    "content": registro["answer"]
                }
            ],
            tokenize=False,
            add_generation_prompt=False,
            **opciones
        )

        # Para Qwen3, mantener el formato del prefijo
        # de respuesta sin razonamiento explícito.
        if not completo.startswith(prompt):

            completo = (
                prompt
                + registro["answer"]
                + tokenizer.eos_token
                + "\n"
            )

        prompt_ids = tokenizer(
            prompt,
            add_special_tokens=False
        )["input_ids"]

        input_ids = tokenizer(
            completo,
            add_special_tokens=False
        )["input_ids"]

        if len(input_ids) > contexto:

            descartados += 1
            continue

        # Encontrar el prefijo común real de tokens.
        longitud_prompt = 0

        for a, b in zip(prompt_ids, input_ids):

            if a != b:
                break

            longitud_prompt += 1

        # Entrenar exclusivamente sobre la respuesta.
        labels = (
            [-100] * longitud_prompt
            + input_ids[longitud_prompt:]
        )

        if all(x == -100 for x in labels):

            descartados += 1
            continue

        ejemplos.append({
            "input_ids": input_ids,
            "attention_mask": [1] * len(input_ids),
            "labels": labels
        })

    print(f"Ejemplos utilizables: {len(ejemplos):,}")
    print(f"Descartados por longitud/formato: {descartados:,}")

    if len(ejemplos) < 10:

        raise RuntimeError(
            "Dataset insuficiente. Aumenta el contexto."
        )

    dataset = Dataset.from_list(ejemplos)

    division = dataset.train_test_split(
        test_size=0.1,
        seed=SEMILLA
    )

    print(f"Entrenamiento: {len(division['train']):,}")
    print(f"Validación: {len(division['test']):,}")

    return division


# ============================================================
# COLLATOR CON PADDING DINÁMICO
# ============================================================

def crear_collator(tokenizer):

    def collator(ejemplos):

        longitud = max(
            len(x["input_ids"]) for x in ejemplos
        )

        longitud = ((longitud + 7) // 8) * 8

        ids = []
        mascaras = []
        labels = []

        for ejemplo in ejemplos:

            padding = longitud - len(
                ejemplo["input_ids"]
            )

            ids.append(
                ejemplo["input_ids"]
                + [tokenizer.pad_token_id] * padding
            )

            mascaras.append(
                ejemplo["attention_mask"]
                + [0] * padding
            )

            labels.append(
                ejemplo["labels"]
                + [-100] * padding
            )

        return {
            "input_ids": torch.tensor(
                ids, dtype=torch.long
            ),
            "attention_mask": torch.tensor(
                mascaras, dtype=torch.long
            ),
            "labels": torch.tensor(
                labels, dtype=torch.long
            )
        }

    return collator


# ============================================================
# ENTRENAMIENTO QLORA
# ============================================================

def entrenar(
    modelo_original,
    modelo_hf,
    registros,
    perfil,
    adaptador,
    checkpoints
):

    titulo("ENTRENAMIENTO QLORA")

    set_seed(SEMILLA)

    bf16 = torch.cuda.is_bf16_supported()

    dtype = (
        torch.bfloat16
        if bf16
        else torch.float16
    )

    tokenizer = AutoTokenizer.from_pretrained(
        str(modelo_original),
        trust_remote_code=False
    )

    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    tokenizer.padding_side = "right"

    dataset = preparar_dataset(
        registros,
        tokenizer,
        perfil["contexto"],
        "Qwen3-" in modelo_hf
    )

    cuantizacion = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True,
        bnb_4bit_compute_dtype=dtype
    )

    print("Cargando modelo base en 4 bits...")

    modelo = AutoModelForCausalLM.from_pretrained(
        str(modelo_original),
        quantization_config=cuantizacion,
        device_map={"": 0},
        torch_dtype=dtype,
        trust_remote_code=False,
        attn_implementation="sdpa"
    )

    modelo.config.use_cache = False

    modelo = prepare_model_for_kbit_training(
        modelo,
        use_gradient_checkpointing=True,
        gradient_checkpointing_kwargs={
            "use_reentrant": False
        }
    )

    configuracion_lora = LoraConfig(
        r=perfil["rank"],
        lora_alpha=perfil["rank"] * 2,
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
        target_modules=[
            "q_proj",
            "k_proj",
            "v_proj",
            "o_proj",
            "gate_proj",
            "up_proj",
            "down_proj"
        ]
    )

    modelo = get_peft_model(
        modelo,
        configuracion_lora
    )

    modelo.print_trainable_parameters()

    argumentos = TrainingArguments(

        output_dir=str(checkpoints),

        num_train_epochs=perfil["epochs"],

        per_device_train_batch_size=1,
        per_device_eval_batch_size=1,

        gradient_accumulation_steps=(
            perfil["acumulacion"]
        ),

        learning_rate=perfil["learning_rate"],

        warmup_ratio=0.05,
        lr_scheduler_type="cosine",

        weight_decay=0.01,
        max_grad_norm=0.3,

        optim="paged_adamw_8bit",

        bf16=bf16,
        fp16=not bf16,

        gradient_checkpointing=True,

        gradient_checkpointing_kwargs={
            "use_reentrant": False
        },

        logging_steps=5,

        save_strategy="epoch",
        eval_strategy="epoch",

        save_total_limit=2,

        load_best_model_at_end=True,
        metric_for_best_model="eval_loss",
        greater_is_better=False,

        report_to="none",

        dataloader_num_workers=0,

        remove_unused_columns=False,

        seed=SEMILLA
    )

    trainer = Trainer(
        model=modelo,
        args=argumentos,
        train_dataset=dataset["train"],
        eval_dataset=dataset["test"],
        data_collator=crear_collator(tokenizer),
        processing_class=tokenizer
    )

    ultimo_checkpoint = None

    if checkpoints.exists():

        ultimo_checkpoint = get_last_checkpoint(
            str(checkpoints)
        )

    if ultimo_checkpoint:

        print(
            f"Reanudando desde: {ultimo_checkpoint}"
        )

    resultado = trainer.train(
        resume_from_checkpoint=ultimo_checkpoint
    )

    trainer.save_model(str(adaptador))

    tokenizer.save_pretrained(str(adaptador))

    metricas = trainer.evaluate()

    (adaptador / "metricas.json").write_text(
        json.dumps(
            {
                "training": resultado.metrics,
                "evaluation": metricas
            },
            indent=2,
            ensure_ascii=False
        ),
        encoding="utf-8"
    )

    print(f"Adaptador guardado: {adaptador}")

    del trainer
    del modelo
    del tokenizer
    del dataset

    limpiar_memoria()


# ============================================================
# FUSIÓN DEL ADAPTADOR CON EL MODELO ORIGINAL
# ============================================================

def fusionar(modelo_original, adaptador, fusionado):

    titulo("FUSIONANDO MODELO Y ADAPTADOR LORA")

    print("Cargando modelo original en CPU y 16 bits...")

    torch.set_num_threads(os.cpu_count() or 4)

    modelo = AutoModelForCausalLM.from_pretrained(
        str(modelo_original),
        torch_dtype=torch.float16,
        device_map={"": "cpu"},
        low_cpu_mem_usage=True,
        trust_remote_code=False
    )

    modelo = PeftModel.from_pretrained(
        modelo,
        str(adaptador)
    )

    print("Fusionando pesos...")

    modelo = modelo.merge_and_unload(
        safe_merge=True
    )

    modelo.config.use_cache = True

    modelo.save_pretrained(
        str(fusionado),
        safe_serialization=True,
        max_shard_size="2GB"
    )

    tokenizer = AutoTokenizer.from_pretrained(
        str(adaptador)
    )

    tokenizer.save_pretrained(str(fusionado))

    del modelo
    del tokenizer

    limpiar_memoria()

    print(f"Modelo fusionado: {fusionado}")


# ============================================================
# INSTALAR LLAMA.CPP
# ============================================================

def preparar_llama_cpp():

    titulo("PREPARANDO LLAMA.CPP")

    LLAMA_CPP.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    if not LLAMA_CPP.exists():

        ejecutar([
            "git",
            "clone",
            "--depth", "1",
            "https://github.com/ggml-org/llama.cpp.git",
            LLAMA_CPP
        ])

    build = LLAMA_CPP / "build"

    cuantizador = build / "bin" / "llama-quantize"

    if not cuantizador.exists():

        ejecutar([
            "cmake",
            "-S", LLAMA_CPP,
            "-B", build,
            "-DCMAKE_BUILD_TYPE=Release",
            "-DGGML_CUDA=OFF",
            "-DLLAMA_CURL=OFF",
            "-DLLAMA_BUILD_TESTS=OFF"
        ])

        ejecutar([
            "cmake",
            "--build", build,
            "--config", "Release",
            "--target", "llama-quantize",
            "-j", str(os.cpu_count() or 4)
        ])

    # Entorno separado para evitar conflictos entre
    # dependencias de entrenamiento y conversión.

    entorno = LLAMA_CPP / ".venv-convert"

    python_convert = entorno / "bin" / "python"

    if not python_convert.exists():

        ejecutar([
            sys.executable,
            "-m", "venv",
            entorno
        ])

    requirements = (
        LLAMA_CPP
        / "requirements"
        / "requirements-convert_hf_to_gguf.txt"
    )

    if not requirements.exists():
        requirements = LLAMA_CPP / "requirements.txt"

    ejecutar([
        python_convert,
        "-m", "pip",
        "install",
        "-r", requirements
    ])

    return cuantizador, python_convert


# ============================================================
# CONVERSIÓN A GGUF
# ============================================================

def convertir_gguf(
    fusionado,
    destino,
    python_convert
):

    titulo("CONVIRTIENDO A GGUF FP16")

    conversor = LLAMA_CPP / "convert_hf_to_gguf.py"

    if not conversor.exists():

        raise RuntimeError(
            f"No se encuentra el conversor: {conversor}"
        )

    ejecutar([
        python_convert,
        conversor,
        fusionado,
        "--outfile", destino,
        "--outtype", "f16"
    ])

    print(f"GGUF generado: {destino}")

    print(
        f"Tamaño: {destino.stat().st_size / 1024**3:.2f} GiB"
    )


# ============================================================
# CUANTIZACIÓN
# ============================================================

def cuantizar(
    cuantizador,
    origen,
    destino,
    tipo
):

    titulo(f"CUANTIZANDO MODELO A {tipo}")

    ejecutar([
        cuantizador,
        origen,
        destino,
        tipo,
        str(os.cpu_count() or 4)
    ])

    original = origen.stat().st_size
    comprimido = destino.stat().st_size

    print(
        f"Tamaño original: "
        f"{original / 1024**3:.2f} GiB"
    )

    print(
        f"Tamaño cuantizado: "
        f"{comprimido / 1024**3:.2f} GiB"
    )

    print(
        f"Reducción: "
        f"{(1 - comprimido / original) * 100:.2f}%"
    )


# ============================================================
# CREAR MODELO DE OLLAMA
# ============================================================

def importar_ollama(gguf, carpeta, nombre):

    titulo("IMPORTANDO MODELO EN OLLAMA")

    modelfile = carpeta / "Modelfile"

    contenido = f'''FROM ./{gguf.name}

PARAMETER temperature 0.2
PARAMETER top_p 0.9
PARAMETER num_ctx 4096
PARAMETER repeat_penalty 1.05

SYSTEM """
{SYSTEM_PROMPT}
"""
'''

    modelfile.write_text(
        contenido,
        encoding="utf-8"
    )

    ejecutar(
        [
            "ollama",
            "create",
            nombre,
            "-f", modelfile
        ],
        cwd=carpeta
    )

    ejecutar([
        "ollama",
        "show",
        nombre
    ])


# ============================================================
# CONTROL DE ETAPAS
# ============================================================

def etapa(carpeta, nombre, funcion):

    marcador = carpeta / f".{nombre}.ok"

    if marcador.exists():

        print(f"\n[OMITIDO] {nombre}: ya completado")

        return

    funcion()

    marcador.write_text(
        "OK\n",
        encoding="utf-8"
    )


# ============================================================
# PROGRAMA PRINCIPAL
# ============================================================

def main():

    comprobar_sistema()

    modelo_hf = seleccionar(
        "SELECCIONA EL MODELO QWEN",
        MODELOS,
        defecto=2
    )

    perfil = seleccionar(
        "SELECCIONA EL PERFIL DE ENTRENAMIENTO",
        PERFILES,
        defecto=2
    )

    tipo_cuantizacion = seleccionar(
        "SELECCIONA LA CUANTIZACIÓN FINAL",
        CUANTIZACIONES,
        defecto=1
    )

    nombre = input(
        f"\nNombre del modelo Ollama [{NOMBRE_OLLAMA}]: "
    ).strip() or NOMBRE_OLLAMA

    registros = cargar_dataset()

    # Identificador único según modelo, dataset
    # y configuración de entrenamiento.

    configuracion = {
        "modelo": modelo_hf,
        "perfil": perfil,
        "dataset": registros,
        "system": SYSTEM_PROMPT
    }

    identificador = hashlib.sha256(
        json.dumps(
            configuracion,
            sort_keys=True,
            ensure_ascii=False
        ).encode("utf-8")
    ).hexdigest()[:12]

    nombre_base = modelo_hf.split("/")[-1]

    carpeta = SALIDA / (
        nombre_base + "-" + identificador
    )

    carpeta.mkdir(
        parents=True,
        exist_ok=True
    )

    modelo_original = (
        SALIDA / "base" / nombre_base
    )

    adaptador = carpeta / "adaptador"
    checkpoints = carpeta / "checkpoints"
    fusionado = carpeta / "fusionado"

    gguf_fp16 = carpeta / "modelo-f16.gguf"

    gguf_final = carpeta / (
        f"modelo-{tipo_cuantizacion}.gguf"
    )

    (carpeta / "configuracion.json").write_text(
        json.dumps(
            {
                "modelo": modelo_hf,
                "perfil": perfil,
                "cuantizacion": tipo_cuantizacion,
                "preguntas": len(registros),
                "nombre_ollama": nombre
            },
            ensure_ascii=False,
            indent=2
        ),
        encoding="utf-8"
    )

    titulo("RESUMEN DEL ENTRENAMIENTO")

    print(f"Modelo: {modelo_hf}")
    print(f"Perfil: {perfil['nombre']}")
    print(f"Épocas: {perfil['epochs']}")
    print(f"Contexto: {perfil['contexto']}")
    print(f"LoRA rank: {perfil['rank']}")
    print(f"Preguntas: {len(registros):,}")
    print(f"Cuantización: {tipo_cuantizacion}")
    print(f"Modelo Ollama: {nombre}")
    print(f"Destino: {carpeta}")

    etapa(
        carpeta,
        "descarga",
        lambda: descargar_modelo(
            modelo_hf,
            modelo_original
        )
    )

    etapa(
        carpeta,
        "entrenamiento",
        lambda: entrenar(
            modelo_original,
            modelo_hf,
            registros,
            perfil,
            adaptador,
            checkpoints
        )
    )

    etapa(
        carpeta,
        "fusion",
        lambda: fusionar(
            modelo_original,
            adaptador,
            fusionado
        )
    )

    cuantizador, python_convert = preparar_llama_cpp()

    etapa(
        carpeta,
        "conversion",
        lambda: convertir_gguf(
            fusionado,
            gguf_fp16,
            python_convert
        )
    )

    etapa(
        carpeta,
        f"cuantizacion-{tipo_cuantizacion}",
        lambda: cuantizar(
            cuantizador,
            gguf_fp16,
            gguf_final,
            tipo_cuantizacion
        )
    )

    importar_ollama(
        gguf_final,
        carpeta,
        nombre
    )

    titulo("PROCESO COMPLETADO")

    print(f"Modelo Hugging Face: {modelo_hf}")
    print(f"Adaptador LoRA: {adaptador}")
    print(f"Modelo fusionado: {fusionado}")
    print(f"GGUF cuantizado: {gguf_final}")
    print(f"Modelo Ollama: {nombre}")

    print("\nPara conversar con el modelo:\n")

    print(f"    ollama run {nombre}")

    print("\nPara realizar una prueba:\n")

    print(
        f'    ollama run {nombre} "¿Qué es JOCARSA?"'
    )


if __name__ == "__main__":

    try:

        main()

    except KeyboardInterrupt:

        print("\nProceso interrumpido.")
        print("Ejecuta nuevamente con las mismas opciones")
        print("para recuperar las etapas completadas.")

    except Exception as error:

        print(f"\nERROR: {error}")

        raise