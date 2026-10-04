from services.vocabulary import (
    find_words_in_english,
    build_gemini_context
)

sentence = "A good man can swim in cold water."

results = find_words_in_english(sentence)
context = build_gemini_context(results)

print("English input:")
print(sentence)

print("\nRelevant vocabulary:")
print(context)