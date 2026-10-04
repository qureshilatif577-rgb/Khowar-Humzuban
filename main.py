from fastapi import FastAPI, HTTPException, UploadFile, File
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Lock
from services.heritage import get_heritage_entries

import os
from dotenv import load_dotenv

import subprocess

import soundfile as sf

from services.speech import transcribe_audio
from pydantic import BaseModel

from services.chatbot import chat

from fastapi.middleware.cors import CORSMiddleware

from services.translator import translate

speech_lock = Lock()

app = FastAPI()

load_dotenv()

allowed_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TranslationRequest(BaseModel):
    text: str


@app.get("/")
def home():
    return {"success": True, "message": "Khowar Humzuban API is running"}


@app.post("/translate")
def translate_text(request: TranslationRequest):

    try:
        english_translation = translate(request.text)

        # Gemini quota exceeded
        if "quota exceeded" in english_translation.lower():
            raise HTTPException(
                status_code=429,
                detail="Translation quota exceeded. Please try again later.",
            )

        # Gemini temporarily unavailable
        if "currently busy" in english_translation.lower():
            raise HTTPException(
                status_code=503,
                detail="Translation service is temporarily busy. Please try again.",
            )

        return {"success": True, "khowar": request.text, "english": english_translation}

    except HTTPException:
        raise

    except Exception as error:

        # Keep the real error in server logs
        print("Translation error:", error)

        # Do not expose internal errors to users
        raise HTTPException(
            status_code=500, detail="Translation service encountered an error."
        )


@app.post("/chat")
def chat_text(request: TranslationRequest):
    question = request.text.strip()

    if not question:
        raise HTTPException(status_code=400, detail="Please enter a question.")

    try:
        result = chat(question)

        return {"success": True, **result}

    except RuntimeError as error:
        message = str(error)

        if "quota exceeded" in message.lower():
            status_code = 429
        elif "currently busy" in message.lower():
            status_code = 503
        else:
            status_code = 502

        raise HTTPException(status_code=status_code, detail=message)

    except Exception as error:
        print("Chatbot error:", error)

        raise HTTPException(
            status_code=500, detail="Chatbot encountered an error. Please try again."
        )


@app.post("/transcribe")
def transcribe_voice(file: UploadFile = File(...)):
    try:
        extension = Path(file.filename or "").suffix.lower()
        allowed_extensions = {".wav", ".webm", ".ogg", ".mp4", ".m4a"}

        if extension not in allowed_extensions:
            raise HTTPException(
                status_code=400,
                detail="Please upload WAV, WebM, OGG, MP4, or M4A audio.",
            )

        max_size = 10 * 1024 * 1024
        audio_bytes = file.file.read(max_size + 1)

        if not audio_bytes:
            raise HTTPException(status_code=400, detail="The audio file is empty.")

        if len(audio_bytes) > max_size:
            raise HTTPException(
                status_code=413, detail="Please use an audio file smaller than 10 MB."
            )

        with TemporaryDirectory() as temp_dir:
            input_path = Path(temp_dir) / f"input{extension}"
            output_path = Path(temp_dir) / "converted.wav"

            input_path.write_bytes(audio_bytes)

            try:
                subprocess.run(
                    [
                        "ffmpeg",
                        "-nostdin",
                        "-hide_banner",
                        "-loglevel",
                        "error",
                        "-y",
                        "-protocol_whitelist",
                        "file,pipe",
                        "-i",
                        str(input_path),
                        "-map",
                        "0:a:0",
                        "-vn",
                        # Decode enough to detect recordings over 30 seconds.
                        "-t",
                        "31",
                        "-ac",
                        "1",
                        "-ar",
                        "16000",
                        "-c:a",
                        "pcm_s16le",
                        str(output_path),
                    ],
                    check=True,
                    capture_output=True,
                    timeout=30,
                )

            except FileNotFoundError:
                raise HTTPException(
                    status_code=503,
                    detail="FFmpeg was not found. Restart the backend terminal.",
                )

            except subprocess.TimeoutExpired:
                raise HTTPException(
                    status_code=408,
                    detail="Audio conversion took too long. Try a shorter recording.",
                )

            except subprocess.CalledProcessError as error:
                print("FFmpeg error:", error.stderr.decode("utf-8", errors="replace"))
                raise HTTPException(
                    status_code=400,
                    detail="Cannot read this recording. Please try another audio file.",
                )

            info = sf.info(output_path)

            if info.frames == 0:
                raise HTTPException(
                    status_code=400, detail="The recording contains no audio."
                )

            if info.duration > 30:
                raise HTTPException(
                    status_code=400,
                    detail="Please use a recording of 30 seconds or less.",
                )

            with speech_lock:
                result = transcribe_audio(output_path)

        return {"success": True, **result}

    except HTTPException:
        raise

    except sf.LibsndfileError:
        raise HTTPException(
            status_code=400,
            detail="Cannot read the converted audio. Try another recording.",
        )

    except Exception as error:
        print("Transcription error:", error)

        raise HTTPException(
            status_code=500, detail="Transcription failed. Check the server terminal."
        )

    finally:
        file.file.close()


@app.get("/heritage")
def list_heritage():
    try:
        entries = get_heritage_entries()

        return {"success": True, "entries": entries}

    except Exception as error:
        print("Heritage loading error:", error)

        raise HTTPException(
            status_code=500, detail="The heritage collection could not be loaded."
        )
