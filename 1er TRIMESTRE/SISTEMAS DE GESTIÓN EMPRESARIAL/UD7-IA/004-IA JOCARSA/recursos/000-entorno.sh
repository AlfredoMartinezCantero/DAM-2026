sudo apt install -y git cmake build-essential python3-venv libcurl4-openssl-dev

python3 -m venv .venv
source .venv/bin/activate

pip install --upgrade pip

pip install torch --index-url https://download.pytorch.org/whl/cu128

pip install \
    "transformers>=4.51.3,<5" \
    "peft>=0.15,<1" \
    accelerate \
    bitsandbytes \
    datasets \
    safetensors \
    sentencepiece \
    huggingface_hub \
    protobuf \
    requests