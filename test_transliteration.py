from services.transliteration import transliterate

print("UPDATED TEST FILE")

text = input("Paste Khowar text in Arabic script: ")
result = transliterate(text)

print("\nRoman output:")
print(result["text"])

print("\nCharacters without a mapping:")
print(result["unknown_characters"])
