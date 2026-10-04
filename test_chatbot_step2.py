from services.vocabulary import (
    find_words_in_english,
    build_gemini_context
)
from services.gemini import translate_english_to_khowar


answer = "Water is important for people, animals, and plants."

results = find_words_in_english(answer)
context = build_gemini_context(results)

print("English answer:")
print(answer)

print("\nMatched vocabulary:")
print(context or "No matching entries.")

khowar_answer = translate_english_to_khowar(answer, context)

print("\nGemini response:")
print(khowar_answer)