import { useEffect, useState } from "react";

function Heritage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const API_URL = (
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
  ).replace(/\/+$/, "");

  useEffect(() => {
    const controller = new AbortController();

    async function loadHeritage() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/heritage`, {
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            typeof data.detail === "string"
              ? data.detail
              : "The heritage collection could not be loaded."
          );
        }

        if (!Array.isArray(data.entries)) {
          throw new Error("The server returned an invalid collection.");
        }

        if (!controller.signal.aborted) {
          setEntries(data.entries);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof TypeError
            ? "Cannot reach the server. Check that FastAPI is running."
            : err.message
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadHeritage();

    return () => controller.abort();
  }, [attempt]);

  return (
    <main className="chat-app heritage-page">
      <header className="workspace-header">
        <h1>Heritage archive</h1>
        <span className="language-label">Khowar & English</span>
      </header>

      <section className="archive-intro">
        <p className="welcome-eyebrow">Language & memory</p>
        <h2>Keep our stories alive.</h2>
        <p>Poetry, stories, and voices from Chitral.</p>
      </section>

      {loading && (
        <p role="status">Loading the heritage collection…</p>
      )}

      {error && (
        <div className="archive-error">
          <p className="error" role="alert">{error}</p>
          <button
            className="begin-link"
            type="button"
            onClick={() => setAttempt((previous) => previous + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && entries.length === 0 && (
        <p>No heritage entries have been added yet.</p>
      )}

      {!loading && !error && entries.map((entry) => (
        <article className="heritage-entry" key={entry.id}>
          <div className="entry-heading">
            <span className="entry-category">{entry.category}</span>
            <h2>{entry.title}</h2>

            <div className="entry-credits">
              {entry.author && (
                <span>Author: {entry.author}</span>
              )}
              {entry.translator && (
                <span>English translation: {entry.translator}</span>
              )}
              {entry.source?.name && (
                <span>Source: {entry.source.name}</span>
              )}
            </div>
          </div>

          <div className="poem-columns">
            <section className="poem-column">
              <h3>Khowar</h3>
              <p
                className="poem-text khowar-poem"
                lang="khw"
                dir={entry.khowar_script === "Arabic" ? "rtl" : "ltr"}
              >
                {entry.khowar_text}
              </p>
            </section>

            <section className="poem-column">
              <h3>English translation</h3>
              <p className="poem-text english-poem" lang="en" dir="ltr">
                {entry.english_translation || "Translation coming soon."}
              </p>
            </section>
          </div>

          {entry.audio_url && (
            <div className="heritage-audio">
              <p>Listen to {entry.title}</p>
              <audio
                controls
                preload="none"
                src={entry.audio_url}
                aria-label={`Listen to ${entry.title}`}
              />
            </div>
          )}
        </article>
      ))}
    </main>
  );
}

export default Heritage;