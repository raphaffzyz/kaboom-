import getpass
import hashlib
import json
import secrets
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ITERATIONS = 210000


def make_config(user, password):
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), ITERATIONS, 32).hex()
    return {"user": user, "salt": salt, "iterations": ITERATIONS, "hash": digest}


def main():
    user = input("Usuário admin: ").strip()
    password = getpass.getpass("Senha admin: ")
    if not user or not password:
        print("Usuário e senha são obrigatórios")
        return
    config = make_config(user, password)
    (ROOT / "admin.json").write_text(json.dumps(config, indent=2) + "\n")
    print("admin.json atualizado")


if __name__ == "__main__":
    main()
