import unicodedata


LETTER_MAP = {
    "ا": "a",
    "ب": "b",
    "پ": "p",
    "ت": "t",
    "ٹ": "t",
    "ث": "s",
    "ج": "j",
    "چ": "ch",
    "ح": "kh",
    "خ": "kh",
    "ݯ": "ch",
    "ݮ": "j",
    "څ": "ch",
    "ځ": "kh",
    "د": "d",
    "ڈ": "d",
    "ذ": "z",
    "ر": "r",
    "ڑ": "r",
    "ز": "z",
    "ژ": "x",
    "ݱ": "x",
    "س": "s",
    "ش": "sh",
    "ݰ": "sh",
    "ص": "s",
    "ض": "z",
    "ط": "t",
    "ظ": "z",
    "ع": "gh",
    "غ": "gh",
    "ف": "f",
    "ق": "q",
    "ک": "k",
    "گ": "g",
    "ل": "l",
    "م": "m",
    "ن": "n",
    "و": "w",
    "ہ": "h",
    "ھ": "h",
    "ء": "a",
    "ی": "y",
    "ے": "y",
}

# Your verified Roman spellings override letter conversion.
VERIFIED_WORDS = {
    "ای": "e",
    "موش": "mosh",
    "براے": "berai",
    "ہسے": "hase",
    "میتارو": "metaro",
    "دربارہ": "darbara",
    "استاے": "astai",
}

PUNCTUATION_MAP = {
    "،": ",",
    "۔": ".",
    "؟": "?",
    "؛": ";",
}


def transliterate(text, waw="w"):
    """Use verified words first, then the supplied letter mappings."""

    if waw not in ("w", "v"):
        raise ValueError("waw must be 'w' or 'v'.")

    text = unicodedata.normalize("NFC", text)

    letter_map = {**LETTER_MAP, "و": waw}
    unknown_characters = set()

    def convert_word(word):
        if word in VERIFIED_WORDS:
            return VERIFIED_WORDS[word]

        converted = []

        for character in word:
            if character in letter_map:
                converted.append(letter_map[character])
            else:
                # Preserve characters we have no rule for.
                converted.append(character)

                if "ARABIC" in unicodedata.name(character, ""):
                    unknown_characters.add(character)

        return "".join(converted)

    output = []
    word = []

    for character in text:
        # Keep letters and combining marks together as a word.
        if unicodedata.category(character)[0] in ("L", "M"):
            word.append(character)
        else:
            if word:
                output.append(convert_word("".join(word)))
                word = []

            output.append(PUNCTUATION_MAP.get(character, character))

    if word:
        output.append(convert_word("".join(word)))

    return {
        "text": "".join(output),
        "unknown_characters": sorted(unknown_characters),
    }