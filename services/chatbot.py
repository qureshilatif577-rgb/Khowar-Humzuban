from services.vocabulary import (
    find_words_in_sentence,
    find_words_in_english,
    build_gemini_context
)

from services.gemini import (
    answer_khowar_question,
    translate_english_to_khowar
)


def check_response(response):
    """Stop the pipeline if Gemini returns an error or empty response."""

    if not response or not response.strip():
        raise RuntimeError("Gemini returned an empty response.")

    # Your current ask_gemini function returns these error messages.
    error_messages = {
        "Gemini API quota exceeded. Please try again later.",
        "Gemini services are currently busy. Please try again later."
    }

    if response.strip() in error_messages:
        raise RuntimeError(response)

    return response.strip()


def chat(question):
    """Answer a Khowar question using two Gemini calls."""

    question = question.strip()

    if not question:
        raise ValueError("Please enter a question.")

    # 1. Retrieve vocabulary for the Khowar question.
    question_words = find_words_in_sentence(question)
    question_context = build_gemini_context(question_words)

    # 2. Gemini understands the question and answers in English.
    english_answer = check_response(
        answer_khowar_question(question, question_context)
    )

    # 3. Retrieve vocabulary for the English answer.
    answer_words = find_words_in_english(english_answer)
    answer_context = build_gemini_context(answer_words)

    # 4. Gemini translates the answer into Khowar.
    khowar_answer = check_response(
        translate_english_to_khowar(
            english_answer,
            answer_context
        )
    )

    return {
        "question": question,
        "english_answer": english_answer,
        "khowar_answer": khowar_answer,
        "question_words": [
            entry["khowar"] for entry in question_words
        ],
        "answer_words": [
            entry["khowar"] for entry in answer_words
        ]
    }