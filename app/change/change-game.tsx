"use client";

import { useEffect, useState } from "react";
import { CHANGE_KINDS, MAX_DETAILS, MIN_DETAILS, WRITING_HELP, changeKind } from "@/lib/changes";

// Saved on this device only (shared with "Create a new game"; keys start with "o-games:").
const DEVICE_KEY = "o-games:device";

type GameOption = { slug: string; title: string; emoji: string; locked: boolean };
type Status = "idle" | "sending" | "sent";

function deviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export function ChangeGame({ games, start }: { games: GameOption[]; start?: string }) {
  const [open, setOpen] = useState<boolean | null>(null);
  const [game, setGame] = useState(start ?? "");
  const [step, setStep] = useState(start ? 1 : 0);
  const [kind, setKind] = useState("");
  const [picks, setPicks] = useState<string[]>([]);
  const [details, setDetails] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/o-games/api/changes")
      .then((r) => r.json())
      .then((b: { open?: boolean }) => setOpen(!!b.open))
      .catch(() => setOpen(false));
  }, []);

  const picked = games.find((g) => g.slug === game);
  const k = changeKind(kind);
  const enough = details.trim().length >= MIN_DETAILS;

  function chooseKind(id: string) {
    if (id !== kind) setPicks([]);
    setKind(id);
  }

  function toggle(id: string) {
    setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  async function send() {
    setError("");
    setStatus("sending");
    try {
      const res = await fetch("/o-games/api/changes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game, kind, picks, details, website, device: deviceId() }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(res.status === 400 ? "Please check your answers and try again." : (body.error ?? "Sorry, it didn't send."));
      setStatus("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sorry, it didn't send.");
      setStatus("idle");
    }
  }

  function another(sameGame: boolean) {
    if (!sameGame) setGame("");
    setKind("");
    setPicks([]);
    setDetails("");
    setStep(sameGame ? 1 : 0);
    setStatus("idle");
  }

  const changeable = games.filter((g) => !g.locked);
  const locked = games.filter((g) => g.locked);

  if (changeable.length === 0) {
    return (
      <section className="panel">
        <h2>No games to change yet!</h2>
        <p className="dim">Once there are games in the arcade, you can ask for changes here.</p>
        <a className="btn" href="/o-games/create">
          Create a new game
        </a>
      </section>
    );
  }

  return (
    <section className="panel" aria-live="polite">
      {status === "sent" ? (
        <div className="done">
          <div className="big" aria-hidden>
            🎉
          </div>
          <h2>Your change is sent!</h2>
          <p>A grown-up will read it and see about making the change to {picked?.title ?? "the game"}.</p>
          <div className="row">
            <button type="button" className="btn" onClick={() => another(true)}>
              Another change to this game
            </button>
            <button type="button" className="btn ghost" onClick={() => another(false)}>
              Change a different game
            </button>
            <a className="btn ghost" href="/o-games">
              Back to the games
            </a>
          </div>
        </div>
      ) : step === 0 ? (
        <>
          <p className="dim">Step 1 of 3</p>
          <h2>Which game do you want to change?</h2>
          {locked.length > 0 && <OlderGamesNotice locked={locked} />}
          <div className="choices">
            {changeable.map((g) => (
              <button
                key={g.slug}
                type="button"
                className={`choice${game === g.slug ? " on" : ""}`}
                aria-pressed={game === g.slug}
                onClick={() => setGame(g.slug)}
              >
                <span aria-hidden>{g.emoji}</span> {g.title}
              </button>
            ))}
          </div>
          <div className="row">
            <button type="button" className="btn" disabled={!game} onClick={() => setStep(1)}>
              Next →
            </button>
          </div>
        </>
      ) : step === 1 ? (
        <>
          <p className="dim">
            Step 2 of 3 · {picked?.emoji} {picked?.title}
          </p>
          <h2>What do you want to change?</h2>
          <div className="choices">
            {CHANGE_KINDS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`choice${kind === c.id ? " on" : ""}`}
                aria-pressed={kind === c.id}
                onClick={() => chooseKind(c.id)}
              >
                <span aria-hidden>{c.emoji}</span> {c.label}
              </button>
            ))}
          </div>
          {k && <p className="tip">💡 {k.tip}</p>}
          {k && k.suggestions.length > 0 && (
            <>
              <h3>Need ideas? Tap any that fit (or none)</h3>
              <div className="chips">
                {k.suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`chip${picks.includes(s.id) ? " on" : ""}`}
                    aria-pressed={picks.includes(s.id)}
                    onClick={() => toggle(s.id)}
                  >
                    <span aria-hidden>{s.emoji}</span> {s.label}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => setStep(0)}>
              ← Back
            </button>
            <button type="button" className="btn" disabled={!k} onClick={() => setStep(2)}>
              Next →
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="dim">
            Step 3 of 3 · {picked?.emoji} {picked?.title} · {k?.emoji} {k?.label}
          </p>
          <h2>Tell us exactly what to change</h2>
          {picks.length > 0 && k && (
            <p className="tip">
              ✅ Your ideas:{" "}
              {picks
                .map((p) => k.suggestions.find((s) => s.id === p))
                .filter((s) => !!s)
                .map((s) => `${s.emoji} ${s.label}`)
                .join(", ")}
            </p>
          )}
          <div className="tip">
            ✏️ Good directions answer:
            <ul className="help">
              {WRITING_HELP.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>
          <label className="field">
            <span>Your directions</span>
            <textarea value={details} maxLength={MAX_DETAILS} rows={6} onChange={(e) => setDetails(e.target.value)} placeholder={k?.example} />
            <small className="dim">
              {details.length}/{MAX_DETAILS}. Don&apos;t write your name, school or address.
            </small>
          </label>
          {/* A trap for robots: hidden from people, so only robots fill it in. */}
          <input className="trap" tabIndex={-1} autoComplete="off" aria-hidden value={website} onChange={(e) => setWebsite(e.target.value)} name="website" />
          {open === false && <p className="tip">📮 The change box opens soon.</p>}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => setStep(1)}>
              ← Back
            </button>
            <button type="button" className="btn" disabled={!k || !enough || status === "sending" || open === false} onClick={send}>
              {status === "sending" ? "Sending…" : "Send my change 🚀"}
            </button>
          </div>
          {details.trim().length > 0 && !enough && <p className="dim">Write a little more to send it (at least {MIN_DETAILS} letters).</p>}
        </>
      )}
    </section>
  );
}

/** The older games were made on ChatGPT and live there, so they can't be changed until they're moved here. */
function OlderGamesNotice({ locked }: { locked: GameOption[] }) {
  return (
    <p className="tip">
      🔒 Only the new games can be changed here. The older games ({locked.map((g) => `${g.emoji} ${g.title}`).join(", ")}) were made on ChatGPT and
      need to be moved to O Games before they can be updated.
    </p>
  );
}
