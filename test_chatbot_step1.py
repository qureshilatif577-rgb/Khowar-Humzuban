from services.vocabulary import (
    find_words_in_sentence,
    build_gemini_context
)
from services.gemini import answer_khowar_question


question = input("Ask a question in Khowar: ").strip()

if not question:
    raise SystemExit("Please enter a question.")

results = find_words_in_sentence(question)
context = build_gemini_context(results)

print("\nMatched vocabulary:")
print(context or "No matching entries; Gemini will use its own knowledge.")

english_answer = answer_khowar_question(question, context)

print("\nGemini response:")
print(english_answer)