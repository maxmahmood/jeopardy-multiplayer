import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { RoomManager } from '../server/room-manager.mjs';
import { JeopardyEngine, getDailyDoubleMaxWager, evaluateResponse } from '../shared/engine.mjs';
import { STATES, ROUNDS, PHRASING_MODES } from '../shared/constants.mjs';
import { parseCustomPackCSV } from '../shared/trivia-pack.mjs';

test('Engine enforces Strict vs Assisted "Who/What is/are" phrasing rules', () => {
  const clue = {
    answer: 'Tim Berners-Lee',
    aliases: ['berners-lee'],
    accepted_phrasing: ['Who is'],
  };

  const strictWrongPhrasing = evaluateResponse({
    phrasing: 'What is',
    answerText: 'Tim Berners-Lee',
    clue,
    phrasingMode: PHRASING_MODES.STRICT,
  });
  assert.equal(strictWrongPhrasing.isCorrect, false);

  const strictCorrect = evaluateResponse({
    phrasing: 'Who is',
    answerText: 'Tim Berners-Lee',
    clue,
    phrasingMode: PHRASING_MODES.STRICT,
  });
  assert.equal(strictCorrect.isCorrect, true);

  const assistedBonus = evaluateResponse({
    phrasing: 'Who is',
    answerText: 'berners-lee',
    clue,
    phrasingMode: PHRASING_MODES.ASSISTED,
  });
  assert.equal(assistedBonus.isCorrect, true);
  assert.equal(assistedBonus.bonusMultiplier, 1.2);
});

test('Engine enforces Daily Double max wager & Final Jeopardy Friendly Mode', () => {
  const engine = new JeopardyEngine({ config: { friendlyFinalMode: true } });
  engine.addPlayer({ id: 'p1', name: 'Alice', isHost: true });
  engine.addPlayer({ id: 'p2', name: 'Bob' });
  engine.startGame();

  assert.equal(getDailyDoubleMaxWager(0, ROUNDS.SINGLE, engine.board), 1000);
  assert.equal(getDailyDoubleMaxWager(3500, ROUNDS.DOUBLE, engine.board), 3500);

  engine.skipToNextRound(); // Double
  engine.skipToNextRound(); // Final
  assert.equal(engine.state, STATES.FINAL_JEOPARDY_WAGER);
  assert.equal(engine.players.get('p1').score, 1000);
  assert.equal(engine.players.get('p2').score, 1000);
});

test('Host Pro CSV parser builds custom trivia pack cleanly', () => {
  const csv = [
    'round,category,value,clue,phrasing,answer,aliases,daily_double',
    'single,NYC TECH,200,This borough is home to JFK Airport.,What is,Queens,queens ny,false',
    'final,BONUS,0,This river flows past Manhattan.,What is,Hudson River,hudson,false',
  ].join('\n');
  const pack = parseCustomPackCSV(csv, 'NYC Custom');
  assert.equal(pack.title, 'NYC Custom');
  assert.equal(pack.single[0].title, 'NYC TECH');
  assert.equal(pack.final.answer, 'Hudson River');
});

test('RoomManager multiplayer flow: create room, join by code, early-buzz 250ms lockout, buzz & score sync', async () => {
  class MockConn extends EventEmitter {
    constructor(id) {
      super();
      this.id = id;
      this.inbox = [];
      this.waiters = [];
    }
    send(payload) {
      const msg = typeof payload === 'string' ? JSON.parse(payload) : payload;
      const idx = this.waiters.findIndex((w) => w.predicate(msg));
      if (idx >= 0) {
        const [w] = this.waiters.splice(idx, 1);
        w.resolve(msg);
      } else {
        this.inbox.push(msg);
      }
    }
    clientSend(obj) {
      this.emit('message', JSON.stringify(obj));
    }
    waitFor(predicate, timeoutMs = 2000) {
      const idx = this.inbox.findIndex(predicate);
      if (idx >= 0) return Promise.resolve(this.inbox.splice(idx, 1)[0]);
      return new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('Timed out waiting for message')), timeoutMs);
        this.waiters.push({
          predicate,
          resolve: (m) => {
            clearTimeout(t);
            resolve(m);
          },
        });
      });
    }
  }

  const manager = new RoomManager();
  const host = new MockConn('conn-host');
  const guest = new MockConn('conn-guest');
  manager.handleConnection(host);
  manager.handleConnection(guest);

  // 1. Host creates room
  host.clientSend({
    type: 'CREATE_ROOM',
    name: 'Max',
    avatarId: 'cyber-owl',
    config: { clueReadMs: 120, earlyBuzzLockoutMs: 250 },
  });
  const created = await host.waitFor((m) => m.type === 'ROOM_JOINED');
  assert.equal(created.roomCode.length, 4);

  // 2. Guest joins by 4-letter code
  guest.clientSend({
    type: 'JOIN_ROOM',
    roomCode: created.roomCode,
    name: 'Alex',
    avatarId: 'dramatic-cat',
  });
  const joined = await guest.waitFor((m) => m.type === 'ROOM_JOINED');
  assert.equal(joined.roomCode, created.roomCode);

  // 3. Start game & pick clue ($200 AI & FUTURE TECH -> "AI")
  host.clientSend({ type: 'START_GAME' });
  await host.waitFor((m) => m.type === 'STATE_UPDATE' && m.state.state === STATES.BOARD);

  host.clientSend({ type: 'SELECT_CLUE', catIndex: 0, clueIndex: 0 });
  await guest.waitFor((m) => m.type === 'STATE_UPDATE' && m.state.state === STATES.CLUE_REVEAL);

  // 4. Guest buzzes early -> 250ms lockout
  guest.clientSend({ type: 'BUZZ' });
  const rejected = await guest.waitFor((m) => m.type === 'BUZZ_REJECTED');
  assert.equal(rejected.lockedOut, true);
  assert.equal(rejected.lockoutMs, 250);

  // 5. Wait for BUZZ_OPEN, Host buzzes and answers correctly
  await host.waitFor((m) => m.type === 'STATE_UPDATE' && m.state.state === STATES.BUZZ_OPEN);
  host.clientSend({ type: 'BUZZ' });
  const accepted = await host.waitFor((m) => m.type === 'BUZZ_ACCEPTED');
  assert.equal(accepted.playerId, created.playerId);

  host.clientSend({
    type: 'SUBMIT_ANSWER',
    phrasing: 'What is',
    answerText: 'AI',
  });
  const resMsg = await guest.waitFor((m) => m.type === 'ANSWER_RESULT');
  assert.equal(resMsg.result.isCorrect, true);
  assert.equal(resMsg.result.delta, 200);

  host.emit('close');
  guest.emit('close');
});
