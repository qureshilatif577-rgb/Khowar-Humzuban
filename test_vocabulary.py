from services.vocabulary import (
    find_words_in_sentence,
    build_gemini_context
)

sentence = "Good men are swimming in cold water."

results = find_words_in_sentence(sentence)

context = build_gemini_context(results)

print("Input:")
print(sentence)

print("\nVocabulary context:")
print(context)