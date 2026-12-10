"""
Keeps every voice tool on the D: drive, inside D:\\My_edtech_project\\tools.

Import this first in any voice script, before torch, transformers or huggingface_hub:
it points their model downloads, caches and temporary files at tools/ instead of C:.
"""
import os
import tempfile
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[2] / "tools"
MODELS = TOOLS / "models"  # Hugging Face models (and the login token, if any)
SCRATCH = TOOLS / "scratch"
TMP = SCRATCH / "tmp"
TMP.mkdir(parents=True, exist_ok=True)

os.environ["HF_HOME"] = str(MODELS)
os.environ["TORCH_HOME"] = str(MODELS / "torch")
os.environ["PIP_CACHE_DIR"] = str(TOOLS / "cache" / "pip")
os.environ["XDG_CACHE_HOME"] = str(TOOLS / "cache")
for k in ("TMP", "TEMP", "TMPDIR"):
    os.environ[k] = str(TMP)
tempfile.tempdir = str(TMP)
