import {
  STATES,
  ROUNDS,
  PHRASING_MODES,
  DEFAULT_CONFIG,
  AVATARS,
} from './constants.mjs';
import { DEFAULT_PACK } from './trivia-pack.mjs';

export function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/^(what|who)\s+(is|are|was|were)\s+/i, '')
    .replace(/^(the|a|an)\s+/i, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function checkAnswerMatch(submittedText, clue) {
  const guess = normalizeText(submittedText);
  if (!guess) return false;
  const targets = [clue.answer, ...(clue.aliases || [])].map(normalizeText).filter(Boolean);
  for (const target of targets) {
    if (guess === target) return true;
    // Allow minor typo tolerance on longer answers (<= 1 edit for >=5 chars, <= 2 for >=9 chars)
    const maxDist = target.length >= 9 ? 2 : target.length >= 5 ? 1 : 0;
    if (maxDist > 0 && levenshtein(guess, target) <= maxDist) return true;
  }
  return false;
}

export function evaluateResponse({ phrasing, answerText, clue, phrasingMode }) {
  const accepted = (clue.accepted_phrasing || ['What is']).map((p) => p.toLowerCase().trim());
  const phrasingNorm = String(phrasing || '').toLowerCase().trim();
  const phrasingCorrect = accepted.includes(phrasingNorm);
  const answerCorrect = checkAnswerMatch(answerText, clue);

  if (phrasingMode === PHRASING_MODES.STRICT) {
    return {
      isCorrect: phrasingCorrect && answerCorrect,
      answerCorrect,
      phrasingCorrect,
      bonusMultiplier: 1.0,
      reason: !answerCorrect
        ? 'Incorrect answer'
        : !phrasingCorrect
          ? `Wrong phrasing! Expected "${clue.accepted_phrasing.join(' / ')}"`
          : 'Correct!',
    };
  }

  // ASSISTED mode: core answer is enough, correct phrasing grants +20% bonus
  return {
    isCorrect: answerCorrect,
    answerCorrect,
    phrasingCorrect,
    bonusMultiplier: answerCorrect && phrasingCorrect ? 1.2 : 1.0,
    reason: !answerCorrect
      ? 'Incorrect answer'
      : phrasingCorrect
        ? 'Correct + 20% Phrasing Bonus!'
        : 'Core answer accepted (no phrasing bonus)',
  };
}

export function getDailyDoubleMaxWager(playerScore, round, board) {
  let highestOnBoard = round === ROUNDS.DOUBLE ? 2000 : 1000;
  if (board && board.length) {
    for (const cat of board) {
      for (const c of cat.clues) {
        if (c.value > highestOnBoard) highestOnBoard = c.value;
      }
    }
  }
  return Math.max(playerScore, highestOnBoard);
}

export class JeopardyEngine {
  constructor({ roomCode = 'LOCAL', config = {}, pack = DEFAULT_PACK } = {}) {
    this.roomCode = roomCode;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.pack = pack;
    this.state = STATES.LOBBY;
    this.round = ROUNDS.SINGLE;
    this.players = new Map(); // id -> player obj
    this.hostId = null;
    this.boardControlPlayerId = null;

    this.board = [];
    this.activeClue = null; // { catIndex, clueIndex, data, revealedAt, buzzOpenedAt, attemptedPlayerIds: Set }
    this.activeBuzzer = null; // { playerId, buzzTimeMs, expiresAt }
    this.dailyDouble = null; // { playerId, wager, maxWager }
    this.lastResult = null;

    this.finalJeopardy = {
      eligiblePlayerIds: [],
      wagers: {},   // playerId -> number
      answers: {},  // playerId -> { phrasing, answerText }
      results: [],  // evaluated final results
      deadlineAt: null,
    };
  }

  addPlayer({ id, name, avatarId, isBot = false, botPersona = null, isHost = false, isSpectator = false }) {
    const avatar = AVATARS.find((a) => a.id === avatarId) || AVATARS[this.players.size % AVATARS.length];
    const player = {
      id,
      name: String(name || 'Player').slice(0, 20),
      avatarId: avatar.id,
      avatar,
      isBot,
      botPersona,
      isSpectator,
      connected: true,
      score: 0,
      lastDelta: 0,
      streak: 0,
      bestStreak: 0,
      correctCount: 0,
      attemptCount: 0,
      buzzTimesMs: [],
      lockoutUntil: 0,
    };
    this.players.set(id, player);
    if (isHost || !this.hostId) {
      this.hostId = id;
    }
    return player;
  }

  removePlayer(id) {
    this.players.delete(id);
    if (this.hostId === id) {
      const next = Array.from(this.players.values()).find((p) => !p.isBot && p.connected);
      this.hostId = next ? next.id : null;
    }
  }

  setPack(pack) {
    this.pack = pack;
  }

  updateConfig(partial) {
    this.config = { ...this.config, ...partial };
  }

  getActiveContestants() {
    return Array.from(this.players.values()).filter((p) => !p.isSpectator);
  }

  startGame(startingRound = ROUNDS.SINGLE) {
    const contestants = this.getActiveContestants();
    if (contestants.length === 0) {
      throw new Error('At least one player is required to start.');
    }
    for (const p of contestants) {
      p.score = 0;
      p.lastDelta = 0;
      p.streak = 0;
      p.bestStreak = 0;
      p.correctCount = 0;
      p.attemptCount = 0;
      p.buzzTimesMs = [];
      p.lockoutUntil = 0;
    }
    this.boardControlPlayerId = contestants[0].id;
    this._loadRound(startingRound);
    return this.getPublicState();
  }

  _loadRound(round) {
    this.round = round;
    this.activeClue = null;
    this.activeBuzzer = null;
    this.dailyDouble = null;
    this.lastResult = null;

    if (round === ROUNDS.FINAL) {
      this._initFinalJeopardy();
      return;
    }

    const source = round === ROUNDS.DOUBLE ? this.pack.double : this.pack.single;
    this.board = source.map((cat, catIndex) => ({
      title: cat.title,
      catIndex,
      clues: cat.clues.map((c, clueIndex) => ({
        ...c,
        catIndex,
        clueIndex,
        used: false,
      })),
    }));
    this.state = STATES.BOARD;
  }

  selectClue(playerId, catIndex, clueIndex, now = Date.now()) {
    if (this.state !== STATES.BOARD) {
      throw new Error('Cannot select a clue right now.');
    }
    const cat = this.board[catIndex];
    if (!cat || !cat.clues[clueIndex]) {
      throw new Error('Invalid clue coordinates.');
    }
    const clue = cat.clues[clueIndex];
    if (clue.used) {
      throw new Error('Clue has already been played.');
    }

    clue.used = true;
    const chooser = this.players.get(playerId) || this.players.get(this.boardControlPlayerId);
    this.activeClue = {
      catIndex,
      clueIndex,
      category: cat.title,
      data: clue,
      revealedAt: now,
      buzzOpenedAt: null,
      attemptedPlayerIds: new Set(),
    };
    this.activeBuzzer = null;
    this.lastResult = null;

    if (clue.is_daily_double && chooser && !chooser.isSpectator) {
      const maxWager = getDailyDoubleMaxWager(chooser.score, this.round, this.board);
      this.dailyDouble = {
        playerId: chooser.id,
        wager: null,
        minWager: 5,
        maxWager,
      };
      this.state = STATES.DAILY_DOUBLE;
    } else {
      this.state = STATES.CLUE_REVEAL;
    }
    return this.getPublicState();
  }

  submitDailyDoubleWager(playerId, amount) {
    if (this.state !== STATES.DAILY_DOUBLE || !this.dailyDouble) {
      throw new Error('Not awaiting a Daily Double wager.');
    }
    if (this.dailyDouble.playerId !== playerId) {
      throw new Error('Only the player who triggered the Daily Double can wager.');
    }
    const wager = Math.floor(Number(amount));
    if (Number.isNaN(wager) || wager < this.dailyDouble.minWager || wager > this.dailyDouble.maxWager) {
      throw new Error(`Wager must be between $${this.dailyDouble.minWager} and $${this.dailyDouble.maxWager}.`);
    }
    this.dailyDouble.wager = wager;
    const answerMs = this.config.easyTimers ? this.config.answerWindowMs * 1.5 : this.config.answerWindowMs;
    this.activeBuzzer = {
      playerId,
      buzzTimeMs: 0,
      expiresAt: Date.now() + answerMs,
    };
    this.state = STATES.PHRASING_ANSWER;
    return this.getPublicState();
  }

  openBuzzers(now = Date.now()) {
    if (this.state !== STATES.CLUE_REVEAL || !this.activeClue) {
      return this.getPublicState();
    }
    this.activeClue.buzzOpenedAt = now;
    this.state = STATES.BUZZ_OPEN;
    return this.getPublicState();
  }

  attemptBuzz(playerId, now = Date.now()) {
    const player = this.players.get(playerId);
    if (!player || player.isSpectator) {
      return { accepted: false, reason: 'Spectators cannot buzz.' };
    }
    if (!this.activeClue) {
      return { accepted: false, reason: 'No active clue.' };
    }
    if (this.activeClue.attemptedPlayerIds.has(playerId)) {
      return { accepted: false, reason: 'Already attempted this clue.' };
    }

    // Early buzz before BUZZ_OPEN -> authentic 250ms lockout penalty
    if (this.state === STATES.CLUE_REVEAL) {
      player.lockoutUntil = now + this.config.earlyBuzzLockoutMs;
      return {
        accepted: false,
        lockedOut: true,
        lockoutMs: this.config.earlyBuzzLockoutMs,
        reason: `Early buzz! Locked out for ${this.config.earlyBuzzLockoutMs}ms.`,
      };
    }

    if (this.state !== STATES.BUZZ_OPEN) {
      return { accepted: false, reason: 'Buzzers are closed.' };
    }

    if (player.lockoutUntil > now) {
      return {
        accepted: false,
        lockedOut: true,
        lockoutMs: player.lockoutUntil - now,
        reason: 'Still in early-buzz lockout!',
      };
    }

    const buzzTimeMs = Math.max(1, now - (this.activeClue.buzzOpenedAt || now));
    player.buzzTimesMs.push(buzzTimeMs);
    const answerMs = this.config.easyTimers ? this.config.answerWindowMs * 1.5 : this.config.answerWindowMs;

    this.activeBuzzer = {
      playerId,
      buzzTimeMs,
      expiresAt: now + answerMs,
    };
    this.state = STATES.PHRASING_ANSWER;
    return { accepted: true, buzzTimeMs };
  }

  submitAnswer(playerId, { phrasing, answerText }) {
    if (this.state !== STATES.PHRASING_ANSWER || !this.activeBuzzer || this.activeBuzzer.playerId !== playerId) {
      throw new Error('It is not your turn to answer.');
    }
    const player = this.players.get(playerId);
    const clue = this.activeClue.data;
    const isDD = Boolean(this.dailyDouble);
    const baseValue = isDD ? this.dailyDouble.wager : clue.value;

    const evalRes = evaluateResponse({
      phrasing,
      answerText,
      clue,
      phrasingMode: this.config.phrasingMode,
    });

    player.attemptCount += 1;
    this.activeClue.attemptedPlayerIds.add(playerId);

    let delta = 0;
    if (evalRes.isCorrect) {
      delta = Math.round(baseValue * evalRes.bonusMultiplier);
      player.score += delta;
      player.correctCount += 1;
      player.streak += 1;
      player.bestStreak = Math.max(player.bestStreak, player.streak);
      this.boardControlPlayerId = playerId;
    } else {
      delta = -baseValue;
      player.score += delta;
      player.streak = 0;
    }
    player.lastDelta = delta;

    const remainingContestants = this.getActiveContestants().filter(
      (p) => !this.activeClue.attemptedPlayerIds.has(p.id)
    );

    this.lastResult = {
      playerId,
      playerName: player.name,
      phrasing,
      answerText,
      delta,
      ...evalRes,
      correctAnswer: `${clue.accepted_phrasing[0]} ${clue.answer}?`,
      reboundAvailable: !evalRes.isCorrect && !isDD && remainingContestants.length > 0,
    };

    if (evalRes.isCorrect || isDD || remainingContestants.length === 0) {
      this.activeBuzzer = null;
      this.dailyDouble = null;
      this.state = STATES.RESULT;
    } else {
      // Rebound: reopen buzzers for remaining contestants
      this.activeBuzzer = null;
      this.activeClue.buzzOpenedAt = Date.now();
      this.state = STATES.BUZZ_OPEN;
    }

    return this.lastResult;
  }

  timeoutClue() {
    if (this.state === STATES.PHRASING_ANSWER && this.activeBuzzer) {
      return this.submitAnswer(this.activeBuzzer.playerId, { phrasing: '', answerText: '' });
    }
    if ((this.state === STATES.BUZZ_OPEN || this.state === STATES.CLUE_REVEAL) && this.activeClue) {
      const clue = this.activeClue.data;
      this.lastResult = {
        playerId: null,
        playerName: 'Time Expired',
        phrasing: '',
        answerText: '',
        delta: 0,
        isCorrect: false,
        answerCorrect: false,
        phrasingCorrect: false,
        reason: 'No one buzzed in time.',
        correctAnswer: `${clue.accepted_phrasing[0]} ${clue.answer}?`,
        reboundAvailable: false,
      };
      this.activeBuzzer = null;
      this.state = STATES.RESULT;
      return this.lastResult;
    }
    return null;
  }

  advanceFromResult() {
    if (this.state !== STATES.RESULT) return this.getPublicState();

    const remainingClues = this.board.reduce(
      (sum, cat) => sum + cat.clues.filter((c) => !c.used).length,
      0
    );

    if (remainingClues > 0) {
      this.activeClue = null;
      this.lastResult = null;
      this.state = STATES.BOARD;
      return this.getPublicState();
    }

    if (this.round === ROUNDS.SINGLE) {
      // Lowest-scoring contestant gets board control to start Double Jeopardy (authentic rule)
      const sorted = [...this.getActiveContestants()].sort((a, b) => a.score - b.score);
      if (sorted[0]) this.boardControlPlayerId = sorted[0].id;
      this._loadRound(ROUNDS.DOUBLE);
      return this.getPublicState();
    }

    if (this.round === ROUNDS.DOUBLE) {
      this._loadRound(ROUNDS.FINAL);
      return this.getPublicState();
    }

    this.state = STATES.PODIUM;
    return this.getPublicState();
  }

  skipToNextRound() {
    if (this.round === ROUNDS.SINGLE) {
      this._loadRound(ROUNDS.DOUBLE);
    } else if (this.round === ROUNDS.DOUBLE) {
      this._loadRound(ROUNDS.FINAL);
    } else {
      this.state = STATES.PODIUM;
    }
    return this.getPublicState();
  }

  _initFinalJeopardy() {
    const contestants = this.getActiveContestants();
    const eligible = [];
    for (const p of contestants) {
      if (p.score > 0) {
        eligible.push(p.id);
      } else if (this.config.friendlyFinalMode) {
        p.score = 1000;
        p.lastDelta = 1000;
        eligible.push(p.id);
      }
    }

    if (eligible.length === 0) {
      this.state = STATES.PODIUM;
      return;
    }

    const wagerMs = this.config.easyTimers ? this.config.finalWagerMs * 1.5 : this.config.finalWagerMs;
    this.finalJeopardy = {
      eligiblePlayerIds: eligible,
      wagers: {},
      answers: {},
      results: [],
      deadlineAt: Date.now() + wagerMs,
    };
    this.state = STATES.FINAL_JEOPARDY_WAGER;
  }

  submitFinalWager(playerId, amount) {
    if (this.state !== STATES.FINAL_JEOPARDY_WAGER) {
      throw new Error('Not in Final Jeopardy wager phase.');
    }
    if (!this.finalJeopardy.eligiblePlayerIds.includes(playerId)) {
      throw new Error('Player is not eligible for Final Jeopardy.');
    }
    const player = this.players.get(playerId);
    const wager = Math.floor(Number(amount));
    if (Number.isNaN(wager) || wager < 0 || wager > player.score) {
      throw new Error(`Final wager must be between $0 and $${player.score}.`);
    }
    this.finalJeopardy.wagers[playerId] = wager;

    const allWagered = this.finalJeopardy.eligiblePlayerIds.every(
      (id) => this.finalJeopardy.wagers[id] !== undefined
    );
    if (allWagered) {
      const answerMs = this.config.easyTimers ? this.config.finalAnswerMs * 1.5 : this.config.finalAnswerMs;
      this.finalJeopardy.deadlineAt = Date.now() + answerMs;
      this.state = STATES.FINAL_JEOPARDY_ANSWER;
    }
    return this.getPublicState();
  }

  submitFinalAnswer(playerId, { phrasing, answerText }) {
    if (this.state !== STATES.FINAL_JEOPARDY_ANSWER) {
      throw new Error('Not in Final Jeopardy answer phase.');
    }
    if (!this.finalJeopardy.eligiblePlayerIds.includes(playerId)) {
      throw new Error('Player is not eligible for Final Jeopardy.');
    }
    this.finalJeopardy.answers[playerId] = { phrasing, answerText };

    const allAnswered = this.finalJeopardy.eligiblePlayerIds.every(
      (id) => this.finalJeopardy.answers[id] !== undefined
    );
    if (allAnswered) {
      this.resolveFinalJeopardy();
    }
    return this.getPublicState();
  }

  resolveFinalJeopardy() {
    const clue = this.pack.final;
    const results = [];
    for (const id of this.finalJeopardy.eligiblePlayerIds) {
      const player = this.players.get(id);
      const wager = this.finalJeopardy.wagers[id] ?? 0;
      const ans = this.finalJeopardy.answers[id] || { phrasing: '', answerText: '' };
      const evalRes = evaluateResponse({
        phrasing: ans.phrasing,
        answerText: ans.answerText,
        clue,
        phrasingMode: this.config.phrasingMode,
      });
      const delta = evalRes.isCorrect ? Math.round(wager * evalRes.bonusMultiplier) : -wager;
      player.score += delta;
      player.lastDelta = delta;
      player.attemptCount += 1;
      if (evalRes.isCorrect) {
        player.correctCount += 1;
        player.streak += 1;
      } else {
        player.streak = 0;
      }
      results.push({
        playerId: id,
        playerName: player.name,
        avatar: player.avatar,
        wager,
        phrasing: ans.phrasing,
        answerText: ans.answerText,
        delta,
        finalScore: player.score,
        ...evalRes,
      });
    }
    this.finalJeopardy.results = results;
    this.state = STATES.FINAL_JEOPARDY_REVEAL;
    return this.getPublicState();
  }

  finishToPodium() {
    this.state = STATES.PODIUM;
    return this.getPublicState();
  }

  getPublicState() {
    const players = Array.from(this.players.values()).map((p) => {
      const avgBuzzMs = p.buzzTimesMs.length
        ? Math.round(p.buzzTimesMs.reduce((a, b) => a + b, 0) / p.buzzTimesMs.length)
        : null;
      const accuracyPct = p.attemptCount ? Math.round((p.correctCount / p.attemptCount) * 100) : 0;
      return {
        id: p.id,
        name: p.name,
        avatarId: p.avatarId,
        avatar: p.avatar,
        isBot: p.isBot,
        isSpectator: p.isSpectator,
        connected: p.connected,
        score: p.score,
        lastDelta: p.lastDelta,
        streak: p.streak,
        bestStreak: p.bestStreak,
        correctCount: p.correctCount,
        attemptCount: p.attemptCount,
        accuracyPct,
        avgBuzzMs,
      };
    });

    const sanitizedBoard = this.board.map((cat) => ({
      title: cat.title,
      catIndex: cat.catIndex,
      clues: cat.clues.map((c) => ({
        value: c.value,
        used: c.used,
        catIndex: c.catIndex,
        clueIndex: c.clueIndex,
      })),
    }));

    const showAnswer = this.state === STATES.RESULT || this.state === STATES.FINAL_JEOPARDY_REVEAL;

    return {
      roomCode: this.roomCode,
      state: this.state,
      round: this.round,
      packTitle: this.pack.title,
      config: this.config,
      hostId: this.hostId,
      boardControlPlayerId: this.boardControlPlayerId,
      players,
      board: sanitizedBoard,
      activeClue: this.activeClue
        ? {
            catIndex: this.activeClue.catIndex,
            clueIndex: this.activeClue.clueIndex,
            category: this.activeClue.category,
            value: this.activeClue.data.value,
            clue: this.activeClue.data.clue,
            choices: this.activeClue.data.choices || null,
            isDailyDouble: Boolean(this.dailyDouble),
            attemptedPlayerIds: Array.from(this.activeClue.attemptedPlayerIds),
            answer: showAnswer ? this.activeClue.data.answer : null,
            acceptedPhrasing: showAnswer ? this.activeClue.data.accepted_phrasing : null,
          }
        : null,
      activeBuzzer: this.activeBuzzer,
      dailyDouble: this.dailyDouble,
      lastResult: this.lastResult,
      finalJeopardy: {
        category: this.pack.final.category,
        clue:
          this.state === STATES.FINAL_JEOPARDY_ANSWER ||
          this.state === STATES.FINAL_JEOPARDY_REVEAL ||
          this.state === STATES.PODIUM
            ? this.pack.final.clue
            : null,
        choices:
          this.state === STATES.FINAL_JEOPARDY_ANSWER
            ? this.pack.final.choices || null
            : null,
        correctAnswer:
          this.state === STATES.FINAL_JEOPARDY_REVEAL || this.state === STATES.PODIUM
            ? `${this.pack.final.accepted_phrasing[0]} ${this.pack.final.answer}?`
            : null,
        eligiblePlayerIds: this.finalJeopardy.eligiblePlayerIds,
        wageredPlayerIds: Object.keys(this.finalJeopardy.wagers),
        answeredPlayerIds: Object.keys(this.finalJeopardy.answers),
        results: this.state === STATES.FINAL_JEOPARDY_REVEAL || this.state === STATES.PODIUM
          ? this.finalJeopardy.results
          : [],
        deadlineAt: this.finalJeopardy.deadlineAt,
      },
    };
  }
}
