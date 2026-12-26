import type { Metadata } from "next";
import { GAMES, canChange } from "@/lib/games";
import { ChangeGame } from "./change-game";

export const metadata: Metadata = {
  title: "Change a game · O Games",
  description: "Ask for a fix, a new level or any other change to a game in the arcade.",
  robots: { index: false, follow: false },
};

/** Public page (no sign-in): pick a game, pick what to change, tap ideas, then write directions. */
export default async function ChangePage({ searchParams }: { searchParams: Promise<{ game?: string }> }) {
  const { game } = await searchParams;
  const games = [...GAMES].sort((a, b) => b.added.localeCompare(a.added)).map((g) => ({ slug: g.slug, title: g.title, emoji: g.emoji, locked: !canChange(g) }));
  return (
    <main className="create">
      <a href="/o-games" className="dim back">
        ← All games
      </a>
      <header>
        <div className="logo" aria-hidden>
          🛠️
        </div>
        <h1>Change a game</h1>
        <p className="dim">Fix a bug, add something new or make it better. Pick a game, tap some ideas and tell us what to change!</p>
      </header>
      <ChangeGame games={games} start={games.some((g) => g.slug === game && !g.locked) ? game : undefined} />
    </main>
  );
}
