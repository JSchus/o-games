import { z } from "zod";
import { MAX_DETAILS, MAX_SUGGESTIONS, MIN_DETAILS, changeKind, suggestion } from "@/lib/changes";
import { GAMES, canChange } from "@/lib/games";

/** What the "Change a game" page sends. `website` is a hidden trap field that only robots fill in. */
export const changeSchema = z
  .object({
    game: z.string().refine((slug) => GAMES.some((g) => g.slug === slug && canChange(g)), "Pick one of the games that can be changed"),
    kind: z.string().refine((id) => !!changeKind(id), "Pick what to change"),
    picks: z.array(z.string()).max(MAX_SUGGESTIONS).default([]),
    details: z.string().trim().min(MIN_DETAILS, `Tell us a little more (at least ${MIN_DETAILS} letters).`).max(MAX_DETAILS),
    device: z.string().regex(/^[0-9a-f-]{36}$/, "Bad device"),
    website: z.string().max(200).optional(),
  })
  .refine((c) => c.picks.every((p) => !!suggestion(c.kind, p)), { message: "Pick ideas from the list", path: ["picks"] })
  .transform((c) => ({ ...c, picks: [...new Set(c.picks)] }));
export type ChangeRequest = z.output<typeof changeSchema>;
