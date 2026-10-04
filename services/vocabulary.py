import json
from pathlib import Path
import re

BASE_DIR = Path(__file__).resolve().parent.parent
VOCABULARY_FILE = BASE_DIR / "data" / "khowar_vocabulary.json"


def load_vocabulary():
    """Load the Khowar vocabulary dataset."""

    with open(VOCABULARY_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


VOCABULARY = load_vocabulary()
VOCABULARY_INDEX = {}

for entry in VOCABULARY:
    main_word = entry["khowar"].strip().lower()

    VOCABULARY_INDEX[main_word] = entry

    for variant in entry.get("variants", []):
        VOCABULARY_INDEX[variant.strip().lower()] = entry
def find_word(khowar_word):
    """Find a Khowar word or one of its variants."""

    khowar_word = khowar_word.strip().lower()

    entry = VOCABULARY_INDEX.get(khowar_word)

    if entry:
        return {
            "khowar": entry["khowar"],
            "meanings": entry["meanings"]
        }

    return None

def find_words_in_sentence(sentence):
    """Find vocabulary words that appear in a Khowar sentence."""

    sentence_words = re.findall(r"\b[\w'-]+\b", sentence.lower())

    found_words = []
    added_words = set()

    for word in sentence_words:

        if word in VOCABULARY_INDEX:

            entry = VOCABULARY_INDEX[word]

            main_word = entry["khowar"]

            # Avoid adding the same vocabulary entry twice
            if main_word not in added_words:

                found_words.append({
                    "khowar": entry["khowar"],
                    "meanings": entry["meanings"]
                })

                added_words.add(main_word)

    return found_words

def build_gemini_context(results):
    """Build a small vocabulary context for Gemini."""

    if not results:
        return ""

    context = "Relevant Khowar vocabulary:\n\n"

    for result in results:
        context += f"Khowar word: {result['khowar']}\n"

        for meaning in result["meanings"]:
            context += f"Meaning: {meaning['english']}\n"
            context += f"Khowar example: {meaning['example_khowar']}\n"
            context += f"English example: {meaning['example_english']}\n"
            context += "\n"

    return context

ENGLISH_WORD_FORMS = {
    "swimming": "swim",
    "swims": "swim",
    "swam": "swim",
    "swum": "swim",
    "lifting": "lift",
    "lifted": "lift",
    "lifts": "lift",
    "men": "man",
    "eggs": "egg",
    "songs": "song",
    "potatoes": "potato",
}


def normalize_english_words(text):
    words = re.findall(r"\b[\w'-]+\b", text.lower())

    return [
        ENGLISH_WORD_FORMS.get(word, word)
        for word in words
    ]

def find_words_in_english(sentence):
    """Find dataset entries whose English meanings appear in the answer."""

    sentence_words = normalize_english_words(sentence)

    found_words = []
    added_words = set()

    for entry in VOCABULARY:
        matched = False

        for meaning in entry["meanings"]:
            # Example: "well/good/best" becomes three alternatives.
            alternatives = re.split(r"[/,;]", meaning["english"].lower())

            for alternative in alternatives:
                meaning_words = normalize_english_words(alternative.strip())

                # Match "lift" when the dictionary meaning is "to lift".
                if meaning_words[:1] == ["to"]:
                    meaning_words = meaning_words[1:]

                if not meaning_words:
                    continue

                length = len(meaning_words)

                for index in range(len(sentence_words) - length + 1):
                    if sentence_words[index:index + length] == meaning_words:
                        matched = True
                        break

                if matched:
                    break

            if matched:
                break

        main_word = entry["khowar"].strip().lower()

        if matched and main_word not in added_words:
            found_words.append({
                "khowar": entry["khowar"],
                "meanings": entry["meanings"]
            })
            added_words.add(main_word)

    return found_words