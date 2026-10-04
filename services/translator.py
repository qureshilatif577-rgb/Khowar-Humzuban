from services.vocabulary import (
    find_words_in_sentence,
    build_gemini_context
)

from services.gemini import translate_khowar


def translate(sentence):
    """Complete Khowar to English translation pipeline."""

    # 1. Search for relevant words in our verified dataset
    vocabulary_results = find_words_in_sentence(sentence)

    # 2. Build context only from words that were found
    vocabulary_context = build_gemini_context(vocabulary_results)

    # 3. Send sentence + relevant vocabulary to Gemini
    translation = translate_khowar(
        sentence,
        vocabulary_context
    )

    return translation