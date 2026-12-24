import type { ChangeRequest } from "@/lib/change-schema";
import { changeKind, suggestion } from "@/lib/changes";
import { GAMES, gameHref } from "@/lib/games";

/** The review email for a change request: plain text, so nothing a player types can change how it looks. */
export function changeEmail(id: string, c: ChangeRequest): { subject: string; text: string } {
  const game = GAMES.find((g) => g.slug === c.game);
  const name = game?.title ?? c.game;
  const kind = changeKind(c.kind);
  const picks = c.picks.map((p) => suggestion(c.kind, p)).filter((s) => !!s);
  const where = game ? (game.url ?? `https://schuster.me${gameHref(game)}`) : "";
  return {
    subject: `O Games change request: ${name}`,
    text: [
      "A change was requested for a game in O Games (schuster.me/o-games/change).",
      "",
      `Game: ${name}${where ? ` (${where})` : ""}`,
      `What to change: ${kind ? `${kind.emoji} ${kind.label}` : c.kind}`,
      picks.length ? `Ideas picked: ${picks.map((s) => `${s.emoji} ${s.label}`).join(", ")}` : "Ideas picked: (none)",
      "",
      "Their directions:",
      c.details,
      "",
      `Request id: ${id}`,
      game?.url
        ? "This game is hosted outside the o-games repo, so make the change where it's built."
        : "To make the change, start a Claude session on the o-games repo and paste this email.",
    ].join("\n"),
  };
}
