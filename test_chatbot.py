from services.chatbot import chat


question = input("Ask a question in Khowar: ")

try:
    result = chat(question)

    print("\nQuestion vocabulary:")
    print(result["question_words"])

    print("\nEnglish answer:")
    print(result["english_answer"])

    print("\nAnswer vocabulary:")
    print(result["answer_words"])

    print("\nKhowar answer:")
    print(result["khowar_answer"])

except Exception as error:
    print("\nChatbot error:", error)