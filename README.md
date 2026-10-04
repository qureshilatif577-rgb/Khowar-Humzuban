# Khowar Humzuban

**A Khowar chatbot, translator, and heritage archive.**

Khowar is the language we use to share everyday thoughts, ask questions, and pass stories between generations. Khowar Humzuban brings those activities into a single web application, with a focus on the language and cultural heritage of Chitral.

Developed by **Latif Qureshi, University of Chitral**, for the university AI hackathon.

[View demo](https://khowar-humzuban-hnoy9m1z3-qureshilatif577-rgb.vercel.app/) · [View source code](https://github.com/qureshilatif577-rgb/Khowar-Humzuban)

## The problem

General-purpose AI can struggle with Khowar spelling, word forms, and words that have more than one meaning. Speech adds another difficulty: our Whisper model produces Arabic-script Khowar, while the vocabulary dataset uses Roman Khowar.

We built the project around these practical problems. It combines AI with a locally collected vocabulary dataset and gives users a chance to correct voice input before it is used.

## What we built

- **Khowar chatbot:** Users ask questions in Roman Khowar and receive answers in Roman Khowar.
- **Text translator:** Translates Khowar into English using relevant vocabulary and examples as supporting context.
- **Voice input:** Converts Khowar recordings into editable Roman text for either the chatbot or translator.
- **Heritage archive:** Displays Khowar cultural material with English translations and source credits. The initial entry is the poem *Ghoru*.

The responsive interface uses mountain imagery and a restrained visual style inspired by Chitral.

## How it works

The chatbot uses two calls to Gemini. First, the backend searches the vocabulary dataset for words in the user's question. It sends the question and matching meanings and examples to Gemini, which interprets the question in English and produces an English answer.

The backend then searches the dataset for vocabulary relevant to that answer. A second Gemini call translates the answer into Khowar using the retrieved material and Gemini's own language knowledge.

**Only relevant vocabulary is sent in each call, not the entire dataset.** Entries can contain multiple meanings and examples, while variants support different spellings and word forms. The dataset supports Gemini through prompts; it does not retrain or fine-tune the model.

For voice input, FFmpeg prepares the recording, a Khowar Whisper model transcribes it, and a transliteration function converts the Arabic-script output to Roman characters. The result appears in an editable text box. The user reviews it and chooses when to send it.

## Development and technology

We developed and tested the vocabulary lookup and text translation first, then added the two-call chatbot, speech processing, and heritage archive. The frontend connects these features through a FastAPI backend.

| Component | Technology |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Python, FastAPI |
| Answer generation and translation | Google Gemini API |
| Speech recognition | Khowar Whisper, Transformers, PyTorch |
| Audio processing | FFmpeg, SoundFile, SciPy |
| Vocabulary and heritage storage | JSON |

## Reviewing the demo

Reviewers can ask a question in Roman Khowar, translate Khowar text into English, upload a short voice recording, and browse the heritage archive. Voice recordings can be up to **30 seconds and 10 MB**. After transcription, review and correct the Roman text before submitting it.

The frontend is deployed on Vercel. The current demonstration backend runs on the developer's laptop through a temporary Cloudflare tunnel, so backend features require an arranged demo session with the server running. If the repository is private, reviewer access can be provided.

## Current limitations

This is a working prototype. Khowar translation and speech recognition can still make mistakes, and transliteration does not reliably recover missing vowels or context-dependent spellings. Manual correction is therefore part of the voice workflow. We have not established a formal accuracy score.

Each chatbot question is currently processed independently. Response time depends on Gemini and CPU speech processing, and API quotas can interrupt requests. Microphone recording also needs further testing on another device; audio-file uploads have been tested.

The next priorities are to expand and review the vocabulary, improve transliteration, grow the credited heritage collection, and move the backend to independent hosting.

## Acknowledgements

Speech recognition uses [Aizazayyubi/khowar-whisper-asr](https://huggingface.co/Aizazayyubi/khowar-whisper-asr). The *Ghoru* archive entry credits **khowari.com** as its source and **Zuhoor ul haq Danish** as the English translator. Cultural material and other third-party assets remain credited to their respective creators.
