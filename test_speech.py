from pathlib import Path
from services.speech import transcribe_audio

audio_path = Path(__file__).resolve().parent / "khowar.wav"

for attempt in range(1, 3):
    print(f"\n--- Run {attempt} ---", flush=True)

    result = transcribe_audio(audio_path)

    print("\nRoman text:")
    print(result["roman_text"])

    print("\nUnmapped characters:")
    print(result["unknown_characters"])