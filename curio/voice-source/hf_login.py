"""
Log this computer in to Hugging Face, for models that need an account (like Indic Parler-TTS).
The login is saved on D: (tools/models/token), not on C:. You type the token yourself; it is
never printed.

    D:\\My_edtech_project\\tools\\venvs\\parler\\Scripts\\python.exe D:\\My_edtech_project\\curio\\voice-source\\hf_login.py
"""
import paths  # noqa: F401  (keeps the token and models on D:)
from huggingface_hub import login, whoami

login(add_to_git_credential=False)
print("Logged in as", whoami()["name"])
