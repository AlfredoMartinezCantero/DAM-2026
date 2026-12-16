# Instalacion en Windows (PowerShell). Sin tildes a proposito, por compatibilidad.
# El entorno va en la carpeta de usuario: dentro del repositorio las rutas
# superarian el limite de 260 caracteres de Windows.

$entorno = "$HOME\.venv-ia"
$py = "$entorno\Scripts\python.exe"

if (-not (Test-Path $py)) { python -m venv $entorno }

& $py -m pip install --upgrade pip
& $py -m pip install torch --index-url https://download.pytorch.org/whl/cu128
& $py -m pip install "transformers>=4.51.3,<5" "peft>=0.15,<1" accelerate bitsandbytes datasets sentencepiece protobuf

& $py -c "import torch; print('GPU:', torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'NO DETECTADA')"
