from functools import lru_cache
from math import gcd
from time import perf_counter

import soundfile as sf
import torch
from scipy.signal import resample_poly
from transformers import (
    WhisperProcessor,
    WhisperForConditionalGeneration,
)

from services.transliteration import transliterate


MODEL_ID = "Aizazayyubi/khowar-whisper-asr"


@lru_cache(maxsize=1)
def load_whisper():
    """Load once and reuse during this Python process."""

    print("Loading Whisper processor...", flush=True)
    processor = WhisperProcessor.from_pretrained(MODEL_ID)

    print("Loading Whisper model weights...", flush=True)
    model = WhisperForConditionalGeneration.from_pretrained(
        MODEL_ID
    )

    model = model.to("cpu")
    model.eval()

    return processor, model


def transcribe_audio(audio_path):
    """Return original transcription and editable Roman Khowar."""

    total_started = perf_counter()

    print("Reading and preparing audio...", flush=True)
    started = perf_counter()

    audio, sample_rate = sf.read(
        audio_path,
        dtype="float32",
        always_2d=True
    )

    if len(audio) == 0:
        raise ValueError("The audio file is empty.")

    duration = len(audio) / sample_rate

    if duration > 30:
        raise ValueError(
            "Please use a recording of 30 seconds or less."
        )

    # Convert stereo to mono.
    audio = audio.mean(axis=1)

    target_rate = 16000

    if sample_rate != target_rate:
        divisor = gcd(sample_rate, target_rate)

        audio = resample_poly(
            audio,
            up=target_rate // divisor,
            down=sample_rate // divisor
        ).astype("float32")

    print(
        f"Audio ready: {duration:.1f} seconds. "
        f"Preparation took {perf_counter() - started:.1f} seconds.",
        flush=True
    )

    print("Getting Whisper model...", flush=True)
    started = perf_counter()

    processor, model = load_whisper()

    print(
        f"Model ready after {perf_counter() - started:.1f} seconds.",
        flush=True
    )

    print("Preparing model input...", flush=True)
    started = perf_counter()

    inputs = processor(
        audio,
        sampling_rate=target_rate,
        return_tensors="pt",
        return_attention_mask=True
    )

    print(
        f"Input ready after {perf_counter() - started:.1f} seconds.",
        flush=True
    )

    print("Transcribing audio on CPU...", flush=True)
    started = perf_counter()

    with torch.inference_mode():
        predicted_ids = model.generate(
            input_features=inputs.input_features,
            attention_mask=inputs.attention_mask,
            task="transcribe",
            return_timestamps=False,
            max_new_tokens=440
        )

    print(
        f"Transcription finished in "
        f"{perf_counter() - started:.1f} seconds.",
        flush=True
    )

    print("Decoding and converting to Roman Khowar...", flush=True)
    started = perf_counter()

    original_text = processor.batch_decode(
        predicted_ids,
        skip_special_tokens=True,
        clean_up_tokenization_spaces=False
    )[0].strip()

    if not original_text:
        raise ValueError(
            "No transcription was produced. Try speaking clearly."
        )

    roman_result = transliterate(original_text)

    print(
        f"Text conversion finished in "
        f"{perf_counter() - started:.1f} seconds.",
        flush=True
    )

    print(
        f"Total processing time: "
        f"{perf_counter() - total_started:.1f} seconds.",
        flush=True
    )

    return {
        "original_text": original_text,
        "roman_text": roman_result["text"],
        "unknown_characters": roman_result["unknown_characters"]
    }