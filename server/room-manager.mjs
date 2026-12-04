import crypto from 'node:crypto';
import {
  STATES,
  BOT_PERSONAS,
  PHRASING_OPTIONS,
} from '../shared/constants.mjs';
import { JeopardyEngine } from '../shared/engine.mjs';
import { parseCustomPackCSV } from '../shared/trivia-pack.mjs';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(existing) {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!existing.has(code)) return code;
  }
  return crypto.randomBytes(2).toString('hex').toUpperCase();
}

export class RoomManager {
  constructor() {
    this.rooms = new Map(); // code -> room wrapper
    this.socketMeta = new Map(); // conn.id -> { roomCode, playerId }
  }

  handleConnection(conn) {
    conn.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        conn.send({ type: 'ERROR', message: 'Invalid JSON payload.' });
        return;
      }
      this._routeMessage(conn, msg);
    });

    conn.on('close', () => {
      this._handleDisconnect(conn);
    });
  }

  _routeMessage(conn, msg) {
    try {
      switch (msg.type) {
        case 'CREATE_ROOM':
          return this._createRoom(conn, msg);
        case 'JOIN_ROOM':
          return this._joinRoom(conn, msg);
        case 'ADD_BOT':
          return this._addBot(conn, msg);
        case 'REMOVE_BOT':
          return this._removeBot(conn, msg);
        case 'UPDATE_CONFIG':
          return this._updateConfig(conn, msg);
        case 'IMPORT_CSV_PACK':
          return this._importCsvPack(conn, msg);
        case 'START_GAME':
          return this._startGame(conn);
        case 'SELECT_CLUE':
          return this._selectClue(conn, msg);
        case 'SUBMIT_DD_WAGER':
          return this._submitDailyDoubleWager(conn, msg);
        case 'BUZZ':
          return this._attemptBuzz(conn);
        case 'SUBMIT_ANSWER':
          return this._submitAnswer(conn, msg);
        case 'ADVANCE_RESULT':
          return this._advanceResult(conn);
        case 'SKIP_ROUND':
          return this._skipRound(conn);
        case 'SUBMIT_FINAL_WAGER':
          return this._submitFinalWager(conn, msg);
        case 'SUBMIT_FINAL_ANSWER':
          return this._submitFinalAnswer(conn, msg);
        case 'FINISH_PODIUM':
          return this._finishPodium(conn);
        case 'SEND_EMOTE':
          return this._sendEmote(conn, msg);
        default:
          conn.send({ type: 'ERROR', message: `Unknown action: ${msg.type}` });
      }
    } catch (err) {
      conn.send({ type: 'ERROR', message: err.message || 'Action failed.' });
    }
  }

  _getRoomContext(conn) {
    const meta = this.socketMeta.get(conn.id);
    if (!meta) throw new Error('Not connected to a room.');
    const room = this.rooms.get(meta.roomCode);
    if (!room) throw new Error('Room no longer exists.');
    return { room, playerId: meta.playerId };
  }

  _createRoom(conn, { name, avatarId, config = {} }) {
    const code = generateRoomCode(this.rooms);
    const engine = new JeopardyEngine({ roomCode: code, config });
    const playerId = crypto.randomUUID();
    engine.addPlayer({ id: playerId, name: name || 'Host', avatarId, isHost: true });

    const room = {
      code,
      engine,
      sockets: new Map([[playerId, conn]]),
      timers: new Set(),
      createdAt: Date.now(),
    };
    this.rooms.set(code, room);
    this.socketMeta.set(conn.id, { roomCode: code, playerId });

    conn.send({ type: 'ROOM_JOINED', roomCode: code, playerId, state: engine.getPublicState() });
  }

  _joinRoom(conn, { roomCode, name, avatarId, isSpectator = false, reconnectPlayerId = null }) {
    const code = String(roomCode || '').trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) throw new Error(`Room "${code}" not found.`);

    let playerId = reconnectPlayerId;
    if (playerId && room.engine.players.has(playerId)) {
      const existing = room.engine.players.get(playerId);
      existing.connected = true;
      room.sockets.set(playerId, conn);
    } else {
      playerId = crypto.randomUUID();
      room.engine.addPlayer({
        id: playerId,
        name: name || `Player ${room.engine.players.size + 1}`,
        avatarId,
        isSpectator: Boolean(isSpectator),
      });
      room.sockets.set(playerId, conn);
    }

    this.socketMeta.set(conn.id, { roomCode: code, playerId });
    conn.send({ type: 'ROOM_JOINED', roomCode: code, playerId, state: room.engine.getPublicState() });
    this._broadcastState(room);
  }

  _addBot(conn, { personaId }) {
    const { room, playerId } = this._getRoomContext(conn);
    if (room.engine.hostId !== playerId) throw new Error('Only the host can add bots.');

    const usedIds = new Set(Array.from(room.engine.players.values()).map((p) => p.botPersona?.id));
    const persona =
      BOT_PERSONAS.find((b) => b.id === personaId) ||
      BOT_PERSONAS.find((b) => !usedIds.has(b.id)) ||
      BOT_PERSONAS[0];

    const botId = `bot-${crypto.randomUUID().slice(0, 6)}`;
    room.engine.addPlayer({
      id: botId,
      name: persona.name,
      avatarId: persona.avatarId,
      isBot: true,
      botPersona: persona,
    });
    this._broadcastState(room);
  }

  _removeBot(conn, { botId }) {
    const { room, playerId } = this._getRoomContext(conn);
    if (room.engine.hostId !== playerId) throw new Error('Only the host can remove bots.');
    room.engine.removePlayer(botId);
    this._broadcastState(room);
  }

  _updateConfig(conn, { config }) {
    const { room, playerId } = this._getRoomContext(conn);
    if (room.engine.hostId !== playerId) throw new Error('Only the host can update settings.');
    room.engine.updateConfig(config || {});
    this._broadcastState(room);
  }

  _importCsvPack(conn, { csvText, title }) {
    const { room, playerId } = this._getRoomContext(conn);
    if (room.engine.hostId !== playerId) throw new Error('Only the host can import trivia packs.');
    const pack = parseCustomPackCSV(csvText, title || 'Custom Host Pro Pack');
    room.engine.setPack(pack);
    this._broadcast(room, { type: 'TOAST', message: `Loaded custom pack: ${pack.title}` });
    this._broadcastState(room);
  }

  _startGame(conn) {
    const { room, playerId } = this._getRoomContext(conn);
    if (room.engine.hostId !== playerId) throw new Error('Only the host can start the game.');
    this._clearTimers(room);
    room.engine.startGame();
    this._broadcastState(room);
    this._maybeTriggerBotBoardPick(room);
  }

  _selectClue(conn, { catIndex, clueIndex }) {
    const { room, playerId } = this._getRoomContext(conn);
    const isHost = room.engine.hostId === playerId;
    const hasControl = room.engine.boardControlPlayerId === playerId;
    if (!isHost && !hasControl) {
      throw new Error('Waiting for the player in board control (or Host) to pick a clue.');
    }
    this._clearTimers(room);
    room.engine.selectClue(playerId, catIndex, clueIndex);
    this._broadcastState(room);
    this._schedulePostClueSelect(room);
  }

  _schedulePostClueSelect(room) {
    const { engine } = room;
    if (engine.state === STATES.CLUE_REVEAL) {
      const readMs = engine.config.easyTimers ? engine.config.clueReadMs * 1.3 : engine.config.clueReadMs;
      this._setTimer(room, () => {
        if (engine.state !== STATES.CLUE_REVEAL) return;
        engine.openBuzzers();
        this._broadcastState(room);
        this._scheduleBuzzWindow(room);
        this._scheduleBotBuzzes(room);
      }, readMs);
    } else if (engine.state === STATES.DAILY_DOUBLE) {
      const ddPlayer = engine.players.get(engine.dailyDouble.playerId);
      if (ddPlayer?.isBot) {
        this._setTimer(room, () => {
          if (engine.state !== STATES.DAILY_DOUBLE) return;
          const maxW = engine.dailyDouble.maxWager;
          const wager = Math.max(5, Math.min(maxW, Math.round(maxW * (ddPlayer.botPersona?.wagerAggression || 0.5) / 100) * 100 || 200));
          engine.submitDailyDoubleWager(ddPlayer.id, wager);
          this._broadcastState(room);
          this._scheduleBotAnswer(room, ddPlayer);
        }, 1400);
      }
    }
  }

  _submitDailyDoubleWager(conn, { wager }) {
    const { room, playerId } = this._getRoomContext(conn);
    this._clearTimers(room);
    room.engine.submitDailyDoubleWager(playerId, wager);
    this._broadcastState(room);
    this._scheduleAnswerTimeout(room);
  }

  _attemptBuzz(conn) {
    const { room, playerId } = this._getRoomContext(conn);
    const res = room.engine.attemptBuzz(playerId);
    if (!res.accepted) {
      conn.send({ type: 'BUZZ_REJECTED', ...res });
      return;
    }
    this._clearTimers(room);
    this._broadcast(room, { type: 'BUZZ_ACCEPTED', playerId, buzzTimeMs: res.buzzTimeMs });
    this._broadcastState(room);
    this._scheduleAnswerTimeout(room);
  }

  _submitAnswer(conn, { phrasing, answerText }) {
    const { room, playerId } = this._getRoomContext(conn);
    this._clearTimers(room);
    const result = room.engine.submitAnswer(playerId, { phrasing, answerText });
    this._broadcast(room, { type: 'ANSWER_RESULT', result });
    this._broadcastState(room);

    if (room.engine.state === STATES.BUZZ_OPEN) {
      this._scheduleBuzzWindow(room);
      this._scheduleBotBuzzes(room);
    }
  }

  _advanceResult(conn) {
    const { room } = this._getRoomContext(conn);
    this._clearTimers(room);
    room.engine.advanceFromResult();
    this._broadcastState(room);
    this._afterStateTransition(room);
  }

  _skipRound(conn) {
    const { room, playerId } = this._getRoomContext(conn);
    if (room.engine.hostId !== playerId) throw new Error('Only the host can skip rounds.');
    this._clearTimers(room);
    room.engine.skipToNextRound();
    this._broadcastState(room);
    this._afterStateTransition(room);
  }

  _submitFinalWager(conn, { wager }) {
    const { room, playerId } = this._getRoomContext(conn);
    room.engine.submitFinalWager(playerId, wager);
    this._broadcastState(room);
    if (room.engine.state === STATES.FINAL_JEOPARDY_ANSWER) {
      this._scheduleBotFinalAnswers(room);
    }
  }

  _submitFinalAnswer(conn, { phrasing, answerText }) {
    const { room, playerId } = this._getRoomContext(conn);
    room.engine.submitFinalAnswer(playerId, { phrasing, answerText });
    this._broadcastState(room);
  }

  _finishPodium(conn) {
    const { room } = this._getRoomContext(conn);
    room.engine.finishToPodium();
    this._broadcastState(room);
  }

  _sendEmote(conn, { emote }) {
    const { room, playerId } = this._getRoomContext(conn);
    const player = room.engine.players.get(playerId);
    if (!player) return;
    this._broadcast(room, {
      type: 'PLAYER_EMOTE',
      playerId,
      playerName: player.name,
      emote: String(emote || player.avatar.emote).slice(0, 12),
    });
  }

  _afterStateTransition(room) {
    if (room.engine.state === STATES.BOARD) {
      this._maybeTriggerBotBoardPick(room);
    } else if (room.engine.state === STATES.FINAL_JEOPARDY_WAGER) {
      this._scheduleBotFinalWagers(room);
    }
  }

  _scheduleBuzzWindow(room) {
    const { engine } = room;
    const ms = engine.config.easyTimers ? engine.config.buzzWindowMs * 1.4 : engine.config.buzzWindowMs;
    this._setTimer(room, () => {
      if (engine.state !== STATES.BUZZ_OPEN) return;
      const result = engine.timeoutClue();
      this._broadcast(room, { type: 'ANSWER_RESULT', result });
      this._broadcastState(room);
    }, ms);
  }

  _scheduleAnswerTimeout(room) {
    const { engine } = room;
    const ms = engine.config.easyTimers ? engine.config.answerWindowMs * 1.5 : engine.config.answerWindowMs;
    this._setTimer(room, () => {
      if (engine.state !== STATES.PHRASING_ANSWER) return;
      const result = engine.timeoutClue();
      this._broadcast(room, { type: 'ANSWER_RESULT', result });
      this._broadcastState(room);
      if (engine.state === STATES.BUZZ_OPEN) {
        this._scheduleBuzzWindow(room);
        this._scheduleBotBuzzes(room);
      }
    }, ms);
  }

  _maybeTriggerBotBoardPick(room) {
    const { engine } = room;
    const controller = engine.players.get(engine.boardControlPlayerId);
    if (!controller || !controller.isBot || engine.state !== STATES.BOARD) return;

    this._setTimer(room, () => {
      if (engine.state !== STATES.BOARD) return;
      const available = [];
      engine.board.forEach((cat, ci) => {
        cat.clues.forEach((c, li) => {
          if (!c.used) available.push({ ci, li });
        });
      });
      if (!available.length) return;
      const pick = available[Math.floor(Math.random() * available.length)];
      engine.selectClue(controller.id, pick.ci, pick.li);
      this._broadcastState(room);
      this._schedulePostClueSelect(room);
    }, 1300);
  }

  _scheduleBotBuzzes(room) {
    const { engine } = room;
    if (engine.state !== STATES.BUZZ_OPEN || !engine.activeClue) return;
    const bots = engine.getActiveContestants().filter(
      (p) => p.isBot && !engine.activeClue.attemptedPlayerIds.has(p.id)
    );
    for (const bot of bots) {
      const persona = bot.botPersona || BOT_PERSONAS[0];
      const willBuzz = Math.random() < 0.78;
      if (!willBuzz) continue;
      const delay = persona.minBuzzMs + Math.random() * (persona.maxBuzzMs - persona.minBuzzMs);
      this._setTimer(room, () => {
        if (engine.state !== STATES.BUZZ_OPEN) return;
        const res = engine.attemptBuzz(bot.id);
        if (res.accepted) {
          this._clearTimers(room);
          this._broadcast(room, { type: 'BUZZ_ACCEPTED', playerId: bot.id, buzzTimeMs: res.buzzTimeMs });
          this._broadcastState(room);
          this._scheduleBotAnswer(room, bot);
        }
      }, delay);
    }
  }

  _scheduleBotAnswer(room, bot) {
    const { engine } = room;
    this._setTimer(room, () => {
      if (engine.state !== STATES.PHRASING_ANSWER || engine.activeBuzzer?.playerId !== bot.id) return;
      const clue = engine.activeClue.data;
      const persona = bot.botPersona || BOT_PERSONAS[0];
      const bonus = engine.activeClue.category === persona.specialty ? 0.1 : 0;
      const getsAnswer = Math.random() < Math.min(0.95, persona.accuracy + bonus);
      const getsPhrasing = Math.random() < persona.phrasingAccuracy;

      const phrasing = getsPhrasing
        ? clue.accepted_phrasing[0]
        : PHRASING_OPTIONS.find((p) => !clue.accepted_phrasing.includes(p)) || 'Who are';
      const wrongChoice = (clue.choices || []).find((c) => c !== clue.answer) || 'Quantum Toaster';
      const answerText = getsAnswer ? clue.answer : wrongChoice;

      const result = engine.submitAnswer(bot.id, { phrasing, answerText });
      this._broadcast(room, { type: 'ANSWER_RESULT', result });
      this._broadcastState(room);
      if (engine.state === STATES.BUZZ_OPEN) {
        this._scheduleBuzzWindow(room);
        this._scheduleBotBuzzes(room);
      }
    }, 1500);
  }

  _scheduleBotFinalWagers(room) {
    const { engine } = room;
    for (const id of engine.finalJeopardy.eligiblePlayerIds) {
      const p = engine.players.get(id);
      if (!p?.isBot) continue;
      this._setTimer(room, () => {
        if (engine.state !== STATES.FINAL_JEOPARDY_WAGER) return;
        const wager = Math.round((p.score * (p.botPersona?.wagerAggression || 0.5)) / 100) * 100;
        engine.submitFinalWager(p.id, Math.max(0, Math.min(p.score, wager)));
        this._broadcastState(room);
        if (engine.state === STATES.FINAL_JEOPARDY_ANSWER) {
          this._scheduleBotFinalAnswers(room);
        }
      }, 900);
    }
  }

  _scheduleBotFinalAnswers(room) {
    const { engine } = room;
    for (const id of engine.finalJeopardy.eligiblePlayerIds) {
      const p = engine.players.get(id);
      if (!p?.isBot) continue;
      this._setTimer(room, () => {
        if (engine.state !== STATES.FINAL_JEOPARDY_ANSWER) return;
        const clue = engine.pack.final;
        const getsRight = Math.random() < (p.botPersona?.accuracy || 0.75);
        engine.submitFinalAnswer(p.id, {
          phrasing: clue.accepted_phrasing[0],
          answerText: getsRight ? clue.answer : 'Ancient Scroll',
        });
        this._broadcastState(room);
      }, 1500);
    }
  }

  _handleDisconnect(conn) {
    const meta = this.socketMeta.get(conn.id);
    if (!meta) return;
    this.socketMeta.delete(conn.id);
    const room = this.rooms.get(meta.roomCode);
    if (!room) return;
    room.sockets.delete(meta.playerId);
    const player = room.engine.players.get(meta.playerId);
    if (player) player.connected = false;

    const anyConnectedHuman = Array.from(room.engine.players.values()).some(
      (p) => !p.isBot && p.connected
    );
    if (!anyConnectedHuman) {
      this._clearTimers(room);
      this.rooms.delete(room.code);
    } else {
      this._broadcastState(room);
    }
  }

  _setTimer(room, fn, ms) {
    const t = setTimeout(() => {
      room.timers.delete(t);
      fn();
    }, ms);
    room.timers.add(t);
    return t;
  }

  _clearTimers(room) {
    for (const t of room.timers) clearTimeout(t);
    room.timers.clear();
  }

  _broadcast(room, payload) {
    const str = JSON.stringify(payload);
    for (const sock of room.sockets.values()) {
      sock.send(str);
    }
  }

  _broadcastState(room) {
    this._broadcast(room, { type: 'STATE_UPDATE', state: room.engine.getPublicState() });
  }
}
