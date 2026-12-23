"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";

/**
 * Where the FastAPI backend lives.
 * - On Vercel the frontend and backend share one domain, so this stays empty and
 *   requests go to "/api/...".
 * - Locally, set NEXT_PUBLIC_API_URL=http://localhost:8000 in frontend/.env.local.
 */
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

type Role = "user" | "coach";

interface Message {
  id: number;
  role: Role;
  text: string;
  isError?: boolean;
}

type Health = "checking" | "online" | "offline";

const STARTERS = [
  "I keep procrastinating on a big project. Where do I start?",
  "How can I calm down before a stressful meeting?",
  "Help me build a habit of exercising three times a week.",
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [health, setHealth] = useState<Health>("checking");
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Check once on load that the backend answers, so the header can show its status.
  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((r) => setHealth(r.ok ? "online" : "offline"))
      .catch(() => setHealth("offline"));
  }, []);

  // Keep the newest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  // Let the text box grow with what is typed, up to a limit set in CSS.
  useEffect(() => {
    const box = inputRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight}px`;
  }, [draft]);

  function add(role: Role, text: string, isError = false) {
    setMessages((prev) => [...prev, { id: nextId.current++, role, text, isError }]);
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || sending) return;
    add("user", message);
    setDraft("");
    setSending(true);
    try {
      const response = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        // The backend sends a readable reason in "detail" (bad key, rate limit, ...).
        add("coach", data.detail ?? `Something went wrong (status ${response.status}).`, true);
      } else {
        add("coach", data.reply ?? "(no reply)");
        setHealth("online");
      }
    } catch {
      add("coach", "Could not reach the coach. Check that the backend is running.", true);
      setHealth("offline");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    send(draft);
  }

  // Enter sends; Shift+Enter starts a new line.
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send(draft);
    }
  }

  return (
    <main className="shell">
      <header className="header">
        <div>
          <h1>Mindful Coach</h1>
          <p className="tagline">A supportive coach for stress, motivation, habits and confidence.</p>
        </div>
        <div className="header-actions">
          <span className={`status status-${health}`} title="Backend status">
            <span className="dot" aria-hidden="true" />
            {health === "checking" ? "connecting" : health}
          </span>
          {messages.length > 0 && (
            <button type="button" className="ghost" onClick={() => setMessages([])}>
              Clear
            </button>
          )}
        </div>
      </header>

      <section className="chat" aria-live="polite">
        {messages.length === 0 ? (
          <div className="empty">
            <p>What&apos;s on your mind? Try one of these, or write your own.</p>
            <div className="starters">
              {STARTERS.map((s) => (
                <button key={s} type="button" className="starter" onClick={() => send(s)} disabled={sending}>
                  {s}
                </button>
              ))}
            </div>
            <p className="note">Each message is answered on its own: the coach does not remember earlier messages.</p>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`row row-${m.role}`}>
              <div className={`bubble bubble-${m.role}${m.isError ? " bubble-error" : ""}`}>
                <span className="who">{m.role === "user" ? "You" : "Coach"}</span>
                {m.text}
              </div>
            </div>
          ))
        )}
        {sending && (
          <div className="row row-coach">
            <div className="bubble bubble-coach thinking">
              <span className="who">Coach</span>
              thinking<span className="dots" aria-hidden="true">...</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </section>

      <form className="composer" onSubmit={onSubmit}>
        <label htmlFor="message" className="sr-only">Your message</label>
        <textarea
          id="message"
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type a message. Enter to send, Shift+Enter for a new line."
          rows={1}
          maxLength={4000}
          disabled={sending}
        />
        <button type="submit" disabled={sending || !draft.trim()}>
          {sending ? "Sending" : "Send"}
        </button>
      </form>
    </main>
  );
}
