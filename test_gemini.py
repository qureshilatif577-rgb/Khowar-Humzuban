from services.translator import translate

sentence = "awa hanun melptu bi astam . hate yomon biti sher w ushak de bo koyan . hateghen diti hate hal biko no betam zio gali shaw achi hatam"

translation = translate(sentence)

print("Khowar:")
print(sentence)

print("\nEnglish:")
print(translation)