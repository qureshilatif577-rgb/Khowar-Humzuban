import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
HERITAGE_FILE = BASE_DIR / "data" / "heritage.json"


def get_heritage_entries():
    """Read the heritage collection."""

    with open(HERITAGE_FILE, "r", encoding="utf-8-sig") as file:
        entries = json.load(file)

    if not isinstance(entries, list):
        raise ValueError("heritage.json must contain a JSON array.")

    return entries