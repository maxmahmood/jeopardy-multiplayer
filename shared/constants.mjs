export const STATES = Object.freeze({
  LOBBY: 'LOBBY',
  BOARD: 'BOARD',
  CLUE_REVEAL: 'CLUE_REVEAL',
  BUZZ_OPEN: 'BUZZ_OPEN',
  PHRASING_ANSWER: 'PHRASING_ANSWER',
  RESULT: 'RESULT',
  DAILY_DOUBLE: 'DAILY_DOUBLE',
  FINAL_JEOPARDY_WAGER: 'FINAL_JEOPARDY_WAGER',
  FINAL_JEOPARDY_ANSWER: 'FINAL_JEOPARDY_ANSWER',
  FINAL_JEOPARDY_REVEAL: 'FINAL_JEOPARDY_REVEAL',
  PODIUM: 'PODIUM',
});

export const ROUNDS = Object.freeze({
  SINGLE: 'SINGLE',
  DOUBLE: 'DOUBLE',
  FINAL: 'FINAL',
});

export const PHRASING_OPTIONS = Object.freeze([
  'What is',
  'What are',
  'Who is',
  'Who are',
]);

export const PHRASING_MODES = Object.freeze({
  STRICT: 'STRICT',       // Wrong phrasing deducts full clue value even if answer matches
  ASSISTED: 'ASSISTED',   // Correct phrasing awards +20% bonus; wrong phrasing still accepts core answer without bonus
});

export const THEMES = Object.freeze([
  { id: 'ios-clean', label: 'iOS Clean', desc: 'Frosted glass & crisp motion' },
  { id: 'futuristic-neon', label: 'Futuristic Neon', desc: 'Obsidian telemetry HUD' },
  { id: 'minimal-studio', label: 'Minimal Studio', desc: 'Classic cobalt precision' },
  { id: 'easy-accessible', label: 'Easy Mode', desc: 'Large targets & calmer timers' },
]);

export const AVATARS = Object.freeze([
  { id: 'dramatic-cat', name: 'Dramatic Cat', emoji: '🙀', frame: 'gold', emote: '✨🙀✨' },
  { id: 'caffeinated-raccoon', name: 'Caffeinated Raccoon', emoji: '🦝', frame: 'cyan', emote: '☕🦝⚡' },
  { id: 'galaxy-brain', name: 'Galaxy Brain', emoji: '🧠', frame: 'violet', emote: '🌌🧠🚀' },
  { id: 'disco-toaster', name: 'Disco Toaster', emoji: '🍞', frame: 'amber', emote: '🕺🍞🪩' },
  { id: 'tuxedo-potato', name: 'Tuxedo Potato', emoji: '🥔', frame: 'slate', emote: '🎩🥔🥂' },
  { id: 'cyber-owl', name: 'Cyber Owl', emoji: '🦉', frame: 'emerald', emote: '🤖🦉💎' },
  { id: 'pixel-duck', name: 'Pixel Duck', emoji: '🦆', frame: 'sky', emote: '👾🦆🏆' },
  { id: 'drama-llama', name: 'Drama Llama', emoji: '🦙', frame: 'rose', emote: '🎭🦙🔥' },
]);

export const BOT_PERSONAS = Object.freeze([
  {
    id: 'bot-byte',
    name: 'Prof. Byte',
    avatarId: 'cyber-owl',
    minBuzzMs: 420,
    maxBuzzMs: 950,
    accuracy: 0.84,
    phrasingAccuracy: 0.92,
    wagerAggression: 0.55,
    specialty: 'AI & FUTURE TECH',
  },
  {
    id: 'bot-trashpanda',
    name: 'Chaos Raccoon',
    avatarId: 'caffeinated-raccoon',
    minBuzzMs: 260,
    maxBuzzMs: 680,
    accuracy: 0.66,
    phrasingAccuracy: 0.72,
    wagerAggression: 0.88,
    specialty: 'INTERNET & POP CULTURE',
  },
  {
    id: 'bot-nova',
    name: 'Zen Nova',
    avatarId: 'galaxy-brain',
    minBuzzMs: 580,
    maxBuzzMs: 1200,
    accuracy: 0.78,
    phrasingAccuracy: 0.95,
    wagerAggression: 0.4,
    specialty: 'SCIENCE & COSMOS',
  },
]);

export const DEFAULT_CONFIG = Object.freeze({
  phrasingMode: PHRASING_MODES.STRICT,
  friendlyFinalMode: false,     // If true, players <= $0 receive $1,000 comeback stake for Final Jeopardy
  easyTimers: false,            // Multiplies clue/answer timers by 1.5x
  clueReadMs: 2600,             // Time before BUZZ_OPEN (prevents instant spam; buzzing early triggers lockout)
  buzzWindowMs: 7000,           // How long buzzer stays open
  answerWindowMs: 12000,        // Time to pick phrasing + answer after buzzing in
  earlyBuzzLockoutMs: 250,      // Authentic 250ms lockout penalty for buzzing before BUZZ_OPEN
  finalWagerMs: 25000,
  finalAnswerMs: 30000,
  brandTitle: 'JEOPARDY STUDIO',
});
