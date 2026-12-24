/**
 * The "Change a game" page: what a player can ask to change in a game that's already in the arcade.
 * Shared by the page and the server (the form check is in change-schema.ts, kept out of the page bundle).
 */
export type Suggestion = { id: string; label: string; emoji: string };
export type ChangeKind = {
  id: string;
  label: string;
  emoji: string;
  /** A short game-design tip shown once this kind is picked. */
  tip: string;
  /** Ready-made ideas to tap (any number, or none). */
  suggestions: Suggestion[];
  /** Example for the "describe it" box. */
  example: string;
};

export const CHANGE_KINDS: ChangeKind[] = [
  {
    id: "fix",
    label: "Fix something broken",
    emoji: "🐛",
    tip: "Bug hunters help a lot! Say exactly what you did right before it went wrong.",
    suggestions: [
      { id: "freezes", label: "It freezes or stops", emoji: "🧊" },
      { id: "stuck", label: "I get stuck somewhere", emoji: "🪤" },
      { id: "button", label: "A button doesn't work", emoji: "🔘" },
      { id: "slow", label: "It's slow or laggy", emoji: "🐢" },
      { id: "screen", label: "It looks wrong on my screen", emoji: "📱" },
      { id: "save", label: "My progress doesn't save", emoji: "💾" },
    ],
    example: "e.g. On level 2, when I jump on the red box I fall through the floor.",
  },
  {
    id: "add",
    label: "Add something new",
    emoji: "✨",
    tip: "The best new things give players a new choice or a new goal, not just more of the same.",
    suggestions: [
      { id: "level", label: "A new level or world", emoji: "🌋" },
      { id: "character", label: "A new character", emoji: "🦊" },
      { id: "enemy", label: "A new enemy or boss", emoji: "🐉" },
      { id: "power", label: "A new power-up", emoji: "⚡" },
      { id: "shop", label: "New things to buy", emoji: "🛒" },
      { id: "mode", label: "A new mode (like 2 players)", emoji: "🎲" },
    ],
    example: "e.g. Add a lava world after the meadow, with a fire dragon boss at the end.",
  },
  {
    id: "harder",
    label: "Make it harder",
    emoji: "💪",
    tip: "Make it harder a little at a time, so players feel challenged but not stuck.",
    suggestions: [
      { id: "faster", label: "Faster enemies", emoji: "💨" },
      { id: "more", label: "More enemies", emoji: "👹" },
      { id: "time", label: "Less time", emoji: "⏱️" },
      { id: "boss", label: "A tougher boss", emoji: "🐲" },
      { id: "lives", label: "Fewer lives", emoji: "💔" },
      { id: "hardmode", label: "A hard mode to choose", emoji: "🔥" },
    ],
    example: "e.g. After level 3 the pitches should get faster and curve more.",
  },
  {
    id: "easier",
    label: "Make it easier",
    emoji: "🙂",
    tip: "If a part feels unfair, say which part. Small help like a hint or a checkpoint can fix it.",
    suggestions: [
      { id: "lives", label: "More lives", emoji: "❤️" },
      { id: "hints", label: "Hints", emoji: "💡" },
      { id: "checkpoints", label: "Checkpoints", emoji: "🚩" },
      { id: "practice", label: "A practice mode", emoji: "🎯" },
      { id: "slower", label: "A slower start", emoji: "🐌" },
      { id: "explain", label: "Better instructions", emoji: "📖" },
    ],
    example: "e.g. The first boss is too hard. Give me a checkpoint right before it.",
  },
  {
    id: "looks",
    label: "Change how it looks",
    emoji: "🎨",
    tip: "Good game art helps players see what matters: what's dangerous, what's a prize, where to go.",
    suggestions: [
      { id: "colors", label: "Brighter colors", emoji: "🌈" },
      { id: "backgrounds", label: "New backgrounds", emoji: "🏞️" },
      { id: "characters", label: "Cooler characters", emoji: "🦸" },
      { id: "effects", label: "Sparkles and explosions", emoji: "💥" },
      { id: "bigger", label: "Bigger buttons or words", emoji: "🔍" },
      { id: "night", label: "A night or dark mode", emoji: "🌙" },
    ],
    example: "e.g. Make the coins sparkle and the background look like a sunset.",
  },
  {
    id: "sound",
    label: "Change sounds or music",
    emoji: "🎵",
    tip: "Sounds tell players what just happened. A great 'you got it!' sound feels amazing.",
    suggestions: [
      { id: "music", label: "Add music", emoji: "🎶" },
      { id: "effects", label: "More sound effects", emoji: "🔊" },
      { id: "win", label: "A victory sound", emoji: "🎺" },
      { id: "levelmusic", label: "Different music per level", emoji: "🎼" },
      { id: "mute", label: "A mute button", emoji: "🔇" },
      { id: "volume", label: "Louder or quieter", emoji: "🎚️" },
    ],
    example: "e.g. Play a big cheer when I hit a home run.",
  },
  {
    id: "controls",
    label: "Change the controls",
    emoji: "🎮",
    tip: "Great controls feel like they read your mind. Say what you pressed and what you wanted to happen.",
    suggestions: [
      { id: "touch", label: "Easier on a phone or tablet", emoji: "👆" },
      { id: "keys", label: "Different keyboard keys", emoji: "⌨️" },
      { id: "controller", label: "Use a game controller", emoji: "🕹️" },
      { id: "move", label: "Move faster or jump higher", emoji: "🦘" },
      { id: "pause", label: "A pause button", emoji: "⏸️" },
      { id: "choose", label: "Let me pick my controls", emoji: "⚙️" },
    ],
    example: "e.g. On my iPad the jump button is too small and too close to the edge.",
  },
  {
    id: "rewards",
    label: "Better prizes and rewards",
    emoji: "🏆",
    tip: "Rewards feel best when players can see what's coming next and work toward it.",
    suggestions: [
      { id: "coins", label: "More coins", emoji: "🪙" },
      { id: "badges", label: "Badges or trophies", emoji: "🏅" },
      { id: "unlocks", label: "Things to unlock", emoji: "🔓" },
      { id: "daily", label: "A daily prize", emoji: "🎁" },
      { id: "highscores", label: "A high-score list", emoji: "📈" },
      { id: "collection", label: "A collection book", emoji: "📚" },
    ],
    example: "e.g. Give a gold trophy for winning without losing a life.",
  },
  {
    id: "other",
    label: "Something else",
    emoji: "💭",
    tip: "Any idea is welcome! Explain it like you're telling a friend.",
    suggestions: [],
    example: "e.g. Let me name my team and pick its colors.",
  },
];

/** Prompts shown above the "describe it" box, to help a player write clear directions. */
export const WRITING_HELP = ["Where in the game?", "What happens now?", "What should happen instead?"];

export const MAX_DETAILS = 1000;
export const MIN_DETAILS = 10;
export const MAX_SUGGESTIONS = 6;

export function changeKind(id: string): ChangeKind | undefined {
  return CHANGE_KINDS.find((k) => k.id === id);
}

export function suggestion(kind: string, id: string): Suggestion | undefined {
  return changeKind(kind)?.suggestions.find((s) => s.id === id);
}
