import Heritage from "./heritage";
import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

function App() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("chat");

  const [transcribing, setTranscribing] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState("");
  const [recording, setRecording] = useState(false);
  const [startingMicrophone, setStartingMicrophone] = useState(false);

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const stopTimerRef = useRef(null);
  const mountedRef = useRef(false);

  const busy =
    loading || transcribing || recording || startingMicrophone;

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      clearTimeout(stopTimerRef.current);

      const recorder = recorderRef.current;

      if (recorder) {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        recorder.onerror = null;

        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function newConversation() {
    if (busy) return;

    setMode("chat");
    setMessages([]);
    setQuestion("");
    setError("");
    setVoiceNotice("");
  }

  function changeMode(nextMode) {
    if (busy || nextMode === mode) return;

    setMode(nextMode);
    setMessages([]);
    setError("");
    setVoiceNotice("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const text = question.trim();
    if (!text || busy) return;

    setLoading(true);
    setError("");

    try {
      const endpoint = mode === "chat" ? "chat" : "translate";

      const response = await fetch(`${API_URL}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Your request could not be completed."
        );
      }

      const answer =
        mode === "chat" ? data.khowar_answer : data.english;

      if (!data.success || typeof answer !== "string" || !answer.trim()) {
        throw new Error("No answer was returned.");
      }

      if (!mountedRef.current) return;

      setMessages((previous) => [
        ...previous,
        { role: "user", text },
        { role: "assistant", text: answer },
      ]);

      setQuestion("");
      setVoiceNotice("");
    } catch (err) {
      if (!mountedRef.current) return;

      setError(
        err instanceof TypeError
          ? "Cannot reach the server. Check that FastAPI is running."
          : err.message
      );
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }

  async function transcribeFile(file) {
    setError("");
    setVoiceNotice("");

    if (!/\.(wav|webm|ogg|mp4|m4a)$/i.test(file.name)) {
      setError("Please choose WAV, WebM, OGG, MP4, or M4A audio.");
      return;
    }

    if (file.size === 0) {
      setError("The recording is empty. Please try again.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Please choose a recording smaller than 10 MB.");
      return;
    }

    setTranscribing(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_URL}/transcribe`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Transcription failed."
        );
      }

      if (
        !data.success ||
        typeof data.roman_text !== "string" ||
        !data.roman_text.trim()
      ) {
        throw new Error("No transcription was returned.");
      }

      if (!mountedRef.current) return;

      // Let the user correct the transcript before sending.
      setQuestion(data.roman_text);

      const unknown = Array.isArray(data.unknown_characters)
        ? data.unknown_characters
        : [];

      setVoiceNotice(
        "Review the text and correct spelling before sending." +
        (unknown.length
          ? ` Unconverted characters: ${unknown.join(" ")}`
          : "")
      );
    } catch (err) {
      if (!mountedRef.current) return;

      setError(
        err instanceof TypeError
          ? "Cannot reach the server. Check that FastAPI is running."
          : err.message
      );
    } finally {
      if (mountedRef.current) {
        setTranscribing(false);
      }
    }
  }

  function handleAudioUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || busy) return;

    void transcribeFile(file);
  }

  function stopRecording() {
    clearTimeout(stopTimerRef.current);

    const recorder = recorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  async function startRecording() {
    if (busy) return;

    setError("");
    setVoiceNotice("");

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError(
        "Microphone recording is unavailable. Open the app on localhost or HTTPS, or upload an audio file."
      );
      return;
    }

    const formats = [
      { mime: "audio/webm;codecs=opus", extension: "webm" },
      { mime: "audio/webm", extension: "webm" },
      { mime: "audio/ogg;codecs=opus", extension: "ogg" },
      { mime: "audio/mp4", extension: "mp4" },
    ];

    const format = formats.find((item) =>
      MediaRecorder.isTypeSupported(item.mime)
    );

    if (!format) {
      setError(
        "Your browser does not support our recording formats. Please upload an audio file."
      );
      return;
    }

    setStartingMicrophone(true);

    let stream;

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      const recorder = new MediaRecorder(stream, {
        mimeType: format.mime,
      });

      recorderRef.current = recorder;

      const chunks = [];
      let recordingFailed = false;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onerror = () => {
        recordingFailed = true;

        if (mountedRef.current) {
          setError("Recording failed. Please try again.");
        }

        stopRecording();
      };

      recorder.onstop = () => {
        clearTimeout(stopTimerRef.current);
        stream.getTracks().forEach((track) => track.stop());

        streamRef.current = null;
        recorderRef.current = null;

        if (!mountedRef.current) return;

        setRecording(false);

        if (recordingFailed) return;

        const file = new File(
          chunks,
          `recording.${format.extension}`,
          { type: recorder.mimeType || format.mime }
        );

        // Only transcribe. Sending to Gemini remains manual.
        void transcribeFile(file);
      };

      recorder.start();
      setRecording(true);

      // Leave a margin below the backend's 30-second limit.
      stopTimerRef.current = window.setTimeout(stopRecording, 29000);
    } catch (err) {
      stream?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recorderRef.current = null;

      if (!mountedRef.current) return;

      setRecording(false);

      if (err.name === "NotAllowedError") {
        setError(
          "Microphone permission was denied. Allow microphone access in your browser and try again."
        );
      } else if (err.name === "NotFoundError") {
        setError("No microphone was found. Connect one and try again.");
      } else if (err.name === "NotReadableError") {
        setError(
          "The microphone could not be opened. Check whether another application is using it."
        );
      } else {
        setError("Could not start recording. Please try again.");
      }
    } finally {
      if (mountedRef.current) {
        setStartingMicrophone(false);
      }
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <svg
            className="brand-logo"
            viewBox="0 0 180 80"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M8 69 48 32 64 43 92 9 132 52 146 42 174 69
       125 59 93 40 71 59 49 49Z"
              fill="#194a3b"
            />

            <path
              d="m92 9-19 35 18-12 20 16-12-23Z"
              fill="#faf9f5"
            />

            <path
              d="m48 32-13 20 14-8 10 5Z"
              fill="#faf9f5"
            />

            <path
              d="M133 13h26a5 5 0 0 1 5 5v13a5 5 0 0 1-5 5h-13l-9 8v-8h-4a5 5 0 0 1-5-5V18a5 5 0 0 1 5-5Z"
              fill="#ad5e42"
            />

            <circle cx="138" cy="25" r="1.7" fill="white" />
            <circle cx="146" cy="25" r="1.7" fill="white" />
            <circle cx="154" cy="25" r="1.7" fill="white" />
          </svg>
          <span className="brand-name">Khowar Humzuban</span>
          <span className="brand-caption">
            Language, people, heritage
          </span>
        </div>

        <button
          className="new-conversation"
          type="button"
          disabled={busy}
          onClick={newConversation}
        >
          <span aria-hidden="true">+</span>
          New conversation
        </button>
        <nav className="sidebar-nav" aria-label="Choose a tool">
          <button
            type="button"
            aria-pressed={mode === "chat"}
            disabled={busy}
            onClick={() => changeMode("chat")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 3-2Z" />
              <circle cx="7" cy="10" r=".8" fill="currentColor" />
              <circle cx="12" cy="10" r=".8" fill="currentColor" />
              <circle cx="17" cy="10" r=".8" fill="currentColor" />
            </svg>
            <span>Chatbot</span>
          </button>

          <button
            type="button"
            aria-pressed={mode === "translate"}
            disabled={busy}
            onClick={() => changeMode("translate")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 5h12M9 2v3M12 5c-1 6-4 9-9 12M5 8c2 4 5 7 9 9M14 22l4-11 4 11M15.5 18h5" />
            </svg>
            <span>Text translator</span>
          </button>

          <button
            type="button"
            aria-pressed={mode === "heritage"}
            disabled={busy}
            onClick={() => changeMode("heritage")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 5C9 3 5 3 2 4v16c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1ZM12 5v16" />
            </svg>

            <span>Heritage archive</span>
          </button>
        </nav>

        <div className="sidebar-note">
          <p>A place for our language.</p>
          <span>Rooted in Chitral.</span>
        </div>
      </aside>


      {mode === "heritage" ? (
        <Heritage />
      ) : (
        <main className="chat-app">
          <header className="workspace-header">
            <h1>{mode === "chat" ? "Chatbot" : "Text translator"}</h1>
            <span className="language-label">
              {mode === "chat" ? "Khowar" : "Khowar → English"}
            </span>
          </header>

          <div className="workspace-content">
            {messages.length === 0 && (
              <section className="welcome-panel">
                <img
                  className="mountain-illustration"
                  src="/images/chitral-mountains-v2.png"
                  alt=""
                />
                <p className="welcome-eyebrow">
                  Your language. Your connection.
                </p>

                <h2>
                  {mode === "chat"
                    ? "A conversation begins in Khowar."
                    : "Your words, across languages."}
                </h2>

                <p className="welcome-description">
                  {mode === "chat"
                    ? "Ask a question, share a thought, or speak in your own language."
                    : "Write or record Khowar, review your words, and translate into English."}
                </p>

                <button
                  className="begin-link"
                  type="button"
                  disabled={busy}
                  onClick={() => document.getElementById("question")?.focus()}
                >
                  {mode === "chat" ? "Ask a question" : "Start translating"}
                  <span aria-hidden="true">→</span>
                </button>
              </section>
            )}

            <section
              className={`conversation-thread ${messages.length === 0 ? "conversation-thread-empty" : ""
                }`}
              aria-label="Conversation"
              aria-live="polite"
              aria-busy={loading}
            >
              {messages.map((message, index) => (
                <article
                  key={index}
                  className={`message ${message.role}`}
                >
                  <strong>
                    {message.role === "user" ? "You" : "Khowar Humzuban"}
                  </strong>
                  <p>{message.text}</p>
                </article>
              ))}

              {loading && (
                <p className="processing-notice" role="status">
                  {mode === "chat"
                    ? "Preparing your answer…"
                    : "Translating your text…"}
                </p>
              )}
            </section>

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            <form className="composer-form" onSubmit={handleSubmit}>
              <div className="composer">
                <input
                  id="audio-file"
                  className="visually-hidden"
                  type="file"
                  accept=".wav,.webm,.ogg,.mp4,.m4a"
                  onChange={handleAudioUpload}
                  disabled={busy}
                  tabIndex={-1}
                  aria-label="Upload an audio recording"
                />

                <button
                  className="composer-icon attachment-button"
                  type="button"
                  disabled={busy}
                  onClick={() => document.getElementById("audio-file")?.click()}
                  aria-label="Upload an audio recording"
                  title="Upload audio"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m21 11-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8L15 6" />
                  </svg>
                </button>

                <div className="composer-editor">
                  <label className="visually-hidden" htmlFor="question">
                    {mode === "chat" ? "Your Khowar question" : "Khowar text"}
                  </label>

                  <textarea
                    id="question"
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder={
                      mode === "chat"
                        ? "Write your question in Roman Khowar…"
                        : "Write in Roman Khowar to translate…"
                    }
                    rows={2}
                    disabled={busy}
                    required
                    aria-describedby="composer-help"
                  />

                  <span className="composer-caption">Text or voice</span>
                </div>

                <div className="composer-actions">
                  <button
                    className={`composer-icon microphone-button ${recording ? "is-recording" : ""
                      }`}
                    type="button"
                    onClick={recording ? stopRecording : startRecording}
                    disabled={!recording && busy}
                    aria-label={recording ? "Stop recording" : "Record your voice"}
                    title={recording ? "Stop recording" : "Record your voice"}
                  >
                    {recording ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <rect x="6" y="6" width="12" height="12" rx="2" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="9" y="2" width="6" height="12" rx="3" />
                        <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" />
                      </svg>
                    )}
                  </button>

                  <button
                    className="composer-icon send-button"
                    type="submit"
                    disabled={busy || !question.trim()}
                    aria-label={mode === "chat" ? "Send question" : "Translate text"}
                    title={mode === "chat" ? "Send" : "Translate"}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" />
                    </svg>
                  </button>
                </div>
              </div>

              <p className="composer-help" id="composer-help">
                Speak naturally. Review and correct your text before sending.
                Audio: up to 30 seconds and 10 MB. Transcription replaces your draft.
              </p>

              {startingMicrophone && (
                <p className="processing-notice" role="status">
                  Allow microphone access in your browser to begin.
                </p>
              )}

              {recording && (
                <p className="recording-notice" role="status">
                  Recording… Press the stop icon when finished.
                  Recording stops automatically after about 29 seconds.
                </p>
              )}

              {transcribing && (
                <p className="processing-notice" role="status">
                  Converting your recording into text…
                </p>
              )}

              {voiceNotice && (
                <p className="voice-notice" role="status">
                  {voiceNotice}
                </p>
              )}
            </form>

            {messages.length === 0 && (
              <section className="heritage-preview">
                <figure className="heritage-photo">
                  <img
                    src="/images/chitral-heritage.jpg"
                    alt="A mountain valley with snow-covered peaks, buildings, and a winding blue river."
                    loading="lazy"
                  />
                </figure>

                <div className="heritage-copy">
                  <p className="welcome-eyebrow">Language & memory</p>

                  <h2>Keep our stories alive.</h2>

                  <p>
                    Explore the poetry, stories, and voices that connect
                    us to Chitral.
                  </p>

                  <button
                    className="begin-link"
                    type="button"
                    disabled={busy}
                    onClick={() => changeMode("heritage")}
                  >
                    Explore the archive <span aria-hidden="true">→</span>
                  </button>
                </div>
              </section>
            )}
          </div>
        </main>
      )}
    </div>
  );
}

export default App;