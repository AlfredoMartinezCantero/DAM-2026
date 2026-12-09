python3 -m venv .venv-rag
.venv-rag/bin/python -m pip install --upgrade pip
.venv-rag/bin/python -m pip install chromadb requests
.venv-rag/bin/python -m pip check
ollama pull bge-m3
.venv-rag/bin/python 004-rag.py