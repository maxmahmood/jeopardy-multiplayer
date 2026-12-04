import {
  STATES,
  ROUNDS,
  PHRASING_OPTIONS,
  PHRASING_MODES,
  THEMES,
  AVATARS,
  BOT_PERSONAS,
} from '/shared/constants.mjs';
import { evaluateResponse } from '/shared/engine.mjs';
import { sound } from '/js/audio.js';
import { JeopardyWSClient } from '/js/ws-client.js';

const appEl = document.getElementById('app');
const toastRoot = document.getElementById('toast-root');

const localState = {
  theme: localStorage.getItem('jeopardy_theme') || 'ios-clean',
  playerName: localStorage.getItem('jeopardy_name') || '',
  avatarId: localStorage.getItem('jeopardy_avatar') || AVATARS[0].id,
  joinCode: new URLSearchParams(window.location.search).get('room') || '',
  isSpectator: false,
  wsStatus: 'connecting',
  playerId: null,
  roomCode: null,
  game: null,
  selectedPhrasing: 'What is',
  answerInput: '',
  wagerInput: 200,
  finalWagerInput: 0,
  lockoutBanner: '',
  showHostPro: false,
  showDailyDrop: false,
  dailyDrop: null,
  dailyIndex: 0,
  dailyResults: [],
  dailyPhrasing: 'What is',
  dailyAnswerInput: '',
  dailyScore: 0,
  muted: false,
};

document.body.dataset.theme = localState.theme;

function showToast(message, tone = 'info') {
  const el = document.createElement('div');
  el.className = `toast-item toast-${tone}`;
  el.textContent = message;
  toastRoot.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function showFloatingEmote(name, emote) {
  const el = document.createElement('div');
  el.className = 'floating-emote glass-card';
  el.innerHTML = `<div style="padding:10px 18px;font-weight:700;font-size:1.1rem;">${emote} <span style="font-size:0.85rem;opacity:0.8">${escapeHtml(name)}</span></div>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1650);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMoney(n) {
  const num = Number(n) || 0;
  return num < 0 ? `-$${Math.abs(num).toLocaleString()}` : `$${num.toLocaleString()}`;
}

const wsClient = new JeopardyWSClient(
  (msg) => {
    switch (msg.type) {
      case 'ROOM_JOINED':
        localState.playerId = msg.playerId;
        localState.roomCode = msg.roomCode;
        localState.game = msg.state;
        const url = new URL(window.location.href);
        url.searchParams.set('room', msg.roomCode);
        window.history.replaceState({}, '', url.toString());
        showToast(`Joined room ${msg.roomCode}`, 'success');
        render();
        break;
      case 'STATE_UPDATE': {
        const prevState = localState.game?.state;
        localState.game = msg.state;
        if (prevState !== msg.state.state) {
          if (msg.state.state === STATES.CLUE_REVEAL) {
            sound.clueReveal();
            localState.selectedPhrasing = 'What is';
            localState.answerInput = '';
            localState.lockoutBanner = '';
          } else if (msg.state.state === STATES.BUZZ_OPEN) {
            sound.buzzOpen();
          } else if (msg.state.state === STATES.DAILY_DOUBLE) {
            sound.dailyDoubleFanfare();
            localState.wagerInput = Math.min(400, msg.state.dailyDouble?.maxWager || 400);
          } else if (msg.state.state === STATES.PODIUM) {
            sound.podiumWin();
          }
        }
        render();
        break;
      }
      case 'BUZZ_ACCEPTED':
        sound.buzzLock();
        localState.lockoutBanner = '';
        render();
        break;
      case 'BUZZ_REJECTED':
        if (msg.lockedOut) {
          sound.lockoutError();
          localState.lockoutBanner = msg.reason;
          setTimeout(() => {
            localState.lockoutBanner = '';
            render();
          }, msg.lockoutMs || 350);
          render();
        } else {
          showToast(msg.reason, 'warn');
        }
        break;
      case 'ANSWER_RESULT':
        if (msg.result?.isCorrect) sound.correctChime();
        else sound.wrongBuzz();
        break;
      case 'PLAYER_EMOTE':
        showFloatingEmote(msg.playerName, msg.emote);
        break;
      case 'TOAST':
        showToast(msg.message, 'info');
        break;
      case 'ERROR':
        showToast(msg.message, 'error');
        break;
    }
  },
  (status) => {
    localState.wsStatus = status;
    render();
  }
);

wsClient.connect();

// Global keyboard shortcuts: Space to buzz, 1-4 for phrasing
window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  const g = localState.game;
  if (!g) return;
  if (e.code === 'Space' && (g.state === STATES.BUZZ_OPEN || g.state === STATES.CLUE_REVEAL)) {
    e.preventDefault();
    sound.unlock();
    wsClient.send({ type: 'BUZZ' });
  }
  if (g.state === STATES.PHRASING_ANSWER && g.activeBuzzer?.playerId === localState.playerId) {
    const idx = Number(e.key) - 1;
    if (idx >= 0 && idx < PHRASING_OPTIONS.length) {
      localState.selectedPhrasing = PHRASING_OPTIONS[idx];
      render();
    }
  }
});

async function openDailyDrop() {
  try {
    const res = await fetch('/api/daily-drop');
    localState.dailyDrop = await res.json();
    localState.dailyIndex = 0;
    localState.dailyResults = [];
    localState.dailyScore = 0;
    localState.dailyPhrasing = 'What is';
    localState.dailyAnswerInput = '';
    localState.showDailyDrop = true;
    render();
  } catch {
    showToast('Could not load Daily Jeopardy Drop.', 'error');
  }
}

function submitDailyDropAnswer(answerOverride = null) {
  const clue = localState.dailyDrop.clues[localState.dailyIndex];
  const answerText = answerOverride !== null ? answerOverride : localState.dailyAnswerInput;
  const evalRes = evaluateResponse({
    phrasing: localState.dailyPhrasing,
    answerText,
    clue,
    phrasingMode: PHRASING_MODES.ASSISTED,
  });
  if (evalRes.isCorrect) {
    sound.correctChime();
    localState.dailyScore += Math.round(clue.value * evalRes.bonusMultiplier);
  } else {
    sound.wrongBuzz();
  }
  localState.dailyResults.push({
    correct: evalRes.isCorrect,
    phrasingCorrect: evalRes.phrasingCorrect,
    answer: `${clue.accepted_phrasing[0]} ${clue.answer}?`,
  });
  localState.dailyIndex += 1;
  localState.dailyAnswerInput = '';
  localState.dailyPhrasing = 'What is';

  if (localState.dailyIndex >= localState.dailyDrop.clues.length) {
    const today = localState.dailyDrop.date;
    const saved = JSON.parse(localStorage.getItem('jeopardy_daily_streak') || '{"streak":0,"lastDate":""}');
    if (saved.lastDate !== today) {
      saved.streak = (saved.streak || 0) + 1;
      saved.lastDate = today;
      localStorage.setItem('jeopardy_daily_streak', JSON.stringify(saved));
    }
  }
  render();
}

function shareDailyScorecard() {
  const saved = JSON.parse(localStorage.getItem('jeopardy_daily_streak') || '{"streak":1}');
  const squares = localState.dailyResults
    .map((r) => (r.correct && r.phrasingCorrect ? '🟦' : r.correct ? '🟨' : '⬛'))
    .join('');
  const text = `Jeopardy Daily Drop (${localState.dailyDrop.date})\n${squares}\nScore: ${formatMoney(localState.dailyScore)} | Streak: ${saved.streak}🔥`;
  navigator.clipboard?.writeText(text).then(
    () => showToast('Spoiler-free scorecard copied!', 'success'),
    () => showToast(text, 'info')
  );
}

function setTheme(themeId) {
  localState.theme = themeId;
  document.body.dataset.theme = themeId;
  localStorage.setItem('jeopardy_theme', themeId);
  render();
}

function renderHeader() {
  const g = localState.game;
  const brand = g?.config?.brandTitle || 'JEOPARDY STUDIO';
  const statusDot =
    localState.wsStatus === 'connected'
      ? '<span class="status-dot online"></span>Live'
      : '<span class="status-dot offline"></span>Connecting';

  return `
    <header class="top-bar glass-card">
      <div class="top-bar-left">
        <div class="brand-badge font-display">${escapeHtml(brand)}</div>
        ${g ? `<span class="room-pill font-mono">ROOM ${escapeHtml(g.roomCode)}</span>` : ''}
        <span class="status-pill">${statusDot}</span>
      </div>
      <div class="top-bar-right">
        <div class="theme-switcher" role="group" aria-label="Theme Switcher">
          ${THEMES.map(
            (t) => `<button class="theme-chip ${localState.theme === t.id ? 'active' : ''}" data-action="set-theme" data-theme="${t.id}" title="${t.desc}">${t.label}</button>`
          ).join('')}
        </div>
        <button class="btn-ghost icon-btn" data-action="toggle-mute" aria-label="Toggle Sound">
          ${localState.muted ? '🔇' : '🔊'}
        </button>
      </div>
    </header>
  `;
}

function renderLanding() {
  const streakData = JSON.parse(localStorage.getItem('jeopardy_daily_streak') || '{"streak":0}');
  return `
    <main class="container-main landing-grid">
      <section class="glass-card panel-pad">
        <div class="eyebrow">REAL-TIME MULTIPLAYER TRIVIA</div>
        <h1 class="hero-title font-display">Buzz in. Phrase it right. Own the board.</h1>
        <p class="muted-copy">
          Play live across phones and laptops with 4-letter room codes, authentic <strong>Who / What is / are</strong> phrasing rules, Daily Doubles, Smart AI Bots, and 4 instant themes.
        </p>

        <div class="field-group">
          <label class="field-label" for="player-name">Your Contestant Name</label>
          <input id="player-name" class="text-input" placeholder="e.g. Max" maxlength="20" value="${escapeHtml(localState.playerName)}" />
        </div>

        <div class="field-group">
          <span class="field-label">Choose Your Avatar</span>
          <div class="avatar-grid">
            ${AVATARS.map(
              (a) => `
              <button class="avatar-card ${localState.avatarId === a.id ? 'selected' : ''}" data-action="pick-avatar" data-avatar="${a.id}" type="button">
                <span class="avatar-emoji">${a.emoji}</span>
                <span class="avatar-name">${a.name}</span>
              </button>`
            ).join('')}
          </div>
        </div>

        <div class="action-row">
          <button class="btn-primary flex-1" data-action="create-room">Host New Room</button>
          <button class="btn-ghost" data-action="open-daily-drop">
            Daily Drop ${streakData.streak ? `(${streakData.streak}🔥)` : ''}
          </button>
        </div>
      </section>

      <section class="glass-card panel-pad join-panel">
        <div class="eyebrow">JOIN FRIENDS ON ANY DEVICE</div>
        <h2 class="section-title font-display">Enter 4-Letter Room Code</h2>
        <p class="muted-copy">Joining a live game? Enter the code shown on the host's screen or open their invite link.</p>

        <div class="field-group">
          <label class="field-label" for="join-code">Room Code</label>
          <input id="join-code" class="text-input code-input font-mono" placeholder="ABCD" maxlength="4" value="${escapeHtml(localState.joinCode)}" />
        </div>

        <label class="toggle-row">
          <input type="checkbox" id="spectator-toggle" ${localState.isSpectator ? 'checked' : ''} />
          <span>Join as Spectator / Audience (watch live without buzzing)</span>
        </label>

        <button class="btn-primary full-width" data-action="join-room">Join Room</button>

        <div class="feature-highlights">
          <div class="mini-stat"><strong>250ms</strong><span>Early-Buzz Lockout</span></div>
          <div class="mini-stat"><strong>Strict / Assisted</strong><span>Who/What Phrasing</span></div>
          <div class="mini-stat"><strong>Host Pro</strong><span>CSV Pack Importer</span></div>
        </div>
      </section>
    </main>
  `;
}

function renderRoomLobby(g) {
  const isHost = g.hostId === localState.playerId;
  const inviteUrl = `${window.location.origin}/?room=${g.roomCode}`;

  return `
    <main class="container-main lobby-grid">
      <section class="glass-card panel-pad">
        <div class="room-code-banner">
          <div>
            <div class="eyebrow">SHARE THIS ROOM CODE</div>
            <div class="giant-code font-mono">${escapeHtml(g.roomCode)}</div>
          </div>
          <button class="btn-ghost" data-action="copy-invite" data-url="${escapeHtml(inviteUrl)}">Copy Invite Link</button>
        </div>

        <h2 class="section-title font-display" style="margin-top:20px;">Contestants (${g.players.length})</h2>
        <div class="player-list">
          ${g.players
            .map(
              (p) => `
            <div class="player-row elevated-card">
              <div class="player-id">
                <span class="avatar-emoji-sm">${p.avatar.emoji}</span>
                <div>
                  <strong>${escapeHtml(p.name)}</strong>
                  <div class="player-meta">
                    ${p.id === g.hostId ? 'Host · ' : ''}${p.isBot ? 'Smart AI Bot' : p.isSpectator ? 'Spectator' : 'Player'}
                  </div>
                </div>
              </div>
              ${
                isHost && p.isBot
                  ? `<button class="btn-ghost sm-btn" data-action="remove-bot" data-bot="${p.id}">Remove</button>`
                  : `<span class="badge-ready">${p.connected ? 'Ready' : 'Offline'}</span>`
              }
            </div>`
            )
            .join('')}
        </div>

        ${
          isHost
            ? `
          <div class="bot-bar">
            <span class="field-label">Add Smart AI Opponents</span>
            <div class="bot-chips">
              ${BOT_PERSONAS.map(
                (b) => `<button class="btn-ghost sm-btn" data-action="add-bot" data-persona="${b.id}">+ ${b.name}</button>`
              ).join('')}
            </div>
          </div>
          <button class="btn-primary full-width" style="margin-top:18px;" data-action="start-game">Start Jeopardy Match</button>
        `
            : `<p class="muted-copy" style="margin-top:16px;">Waiting for the host to start the match...</p>`
        }
      </section>

      <section class="glass-card panel-pad">
        <div class="eyebrow">GAME RULES & HOST PRO</div>
        <h2 class="section-title font-display">Match Settings</h2>
        <p class="muted-copy">Active Pack: <strong>${escapeHtml(g.packTitle)}</strong></p>

        <div class="settings-stack">
          <label class="setting-item">
            <div>
              <strong>Phrasing Rule Mode</strong>
              <div class="player-meta">Strict deducts points on wrong "Who/What is/are"; Assisted gives +20% bonus.</div>
            </div>
            <select id="phrasing-mode-select" class="select-input" ${isHost ? '' : 'disabled'}>
              <option value="${PHRASING_MODES.STRICT}" ${g.config.phrasingMode === PHRASING_MODES.STRICT ? 'selected' : ''}>Strict Mode</option>
              <option value="${PHRASING_MODES.ASSISTED}" ${g.config.phrasingMode === PHRASING_MODES.ASSISTED ? 'selected' : ''}>Assisted (+20%)</option>
            </select>
          </label>

          <label class="toggle-row">
            <input type="checkbox" id="friendly-final-toggle" ${g.config.friendlyFinalMode ? 'checked' : ''} ${isHost ? '' : 'disabled'} />
            <span>Friendly Final Jeopardy ($1,000 comeback stake for $0/negative players)</span>
          </label>

          <label class="toggle-row">
            <input type="checkbox" id="easy-timers-toggle" ${g.config.easyTimers ? 'checked' : ''} ${isHost ? '' : 'disabled'} />
            <span>Easy / Accessible Timers (1.5x slower countdowns)</span>
          </label>
        </div>

        ${
          isHost
            ? `
          <div class="host-pro-box elevated-card">
            <div class="eyebrow">HOST PRO STUDIO</div>
            <div class="field-group">
              <label class="field-label" for="brand-title-input">Custom Room Branding</label>
              <div class="inline-row">
                <input id="brand-title-input" class="text-input" value="${escapeHtml(g.config.brandTitle)}" placeholder="e.g. NYC Tech Trivia Night" />
                <button class="btn-ghost sm-btn" data-action="save-brand">Save</button>
              </div>
            </div>
            <div class="field-group">
              <label class="field-label" for="csv-pack-input">Import Custom Trivia Pack (CSV)</label>
              <textarea id="csv-pack-input" class="text-input csv-area font-mono" rows="4" placeholder="round,category,value,clue,phrasing,answer,aliases,daily_double&#10;single,CUSTOM TECH,200,This company makes the iPhone.,What is,Apple,apple inc,false"></textarea>
              <button class="btn-ghost sm-btn" style="margin-top:8px;" data-action="import-csv">Load CSV Pack</button>
            </div>
          </div>
        `
            : ''
        }
      </section>
    </main>
  `;
}

function renderTelemetryHUD(g) {
  const contestants = g.players.filter((p) => !p.isSpectator);
  return `
    <section class="telemetry-strip">
      ${contestants
        .map((p) => {
          const isControl = g.boardControlPlayerId === p.id;
          const isBuzzing = g.activeBuzzer?.playerId === p.id;
          const deltaText = p.lastDelta ? `${p.lastDelta > 0 ? '+' : ''}${formatMoney(p.lastDelta)}` : '';
          return `
            <div class="telemetry-card glass-card ${isBuzzing ? 'ring-buzz' : isControl ? 'ring-control' : ''}">
              <div class="tele-top">
                <span class="avatar-emoji-sm">${p.avatar.emoji}</span>
                <div class="tele-name">
                  <strong>${escapeHtml(p.name)}</strong>
                  ${isControl ? '<span class="control-dot" title="Board Control">★</span>' : ''}
                </div>
                <button class="emote-btn" data-action="send-emote" data-emote="${p.avatar.emote}" title="Send Victory Emote">✨</button>
              </div>
              <div class="tele-score font-display ${p.score < 0 ? 'neg' : ''}">${formatMoney(p.score)}
                ${deltaText ? `<span class="tele-delta ${p.lastDelta > 0 ? 'pos' : 'neg'}">${deltaText}</span>` : ''}
              </div>
              <div class="tele-metrics font-mono">
                <span>🎯 ${p.accuracyPct}%</span>
                <span>🔥 ${p.streak}</span>
                <span>⚡ ${p.avgBuzzMs !== null ? `${p.avgBuzzMs}ms` : '--'}</span>
              </div>
            </div>
          `;
        })
        .join('')}
    </section>
  `;
}

function renderBoard(g) {
  const isHost = g.hostId === localState.playerId;
  const hasControl = g.boardControlPlayerId === localState.playerId;
  const controller = g.players.find((p) => p.id === g.boardControlPlayerId);

  return `
    <main class="container-main">
      ${renderTelemetryHUD(g)}
      <div class="board-meta">
        <div>
          <span class="round-pill font-display">${g.round === ROUNDS.DOUBLE ? 'DOUBLE JEOPARDY' : 'SINGLE JEOPARDY'}</span>
          <span class="muted-copy" style="margin-left:10px;">
            Board Control: <strong>${escapeHtml(controller?.name || 'Host')}</strong>
          </span>
        </div>
        ${
          isHost
            ? `<button class="btn-ghost sm-btn" data-action="skip-round">Advance Round →</button>`
            : ''
        }
      </div>

      <div class="jeopardy-board" style="--cols:${g.board.length}">
        ${g.board
          .map(
            (cat) => `
          <div class="board-col">
            <div class="category-header glass-card font-display">${escapeHtml(cat.title)}</div>
            ${cat.clues
              .map(
                (clue) => `
              <button
                class="clue-tile ${clue.used ? 'used' : ''}"
                data-action="select-clue"
                data-cat="${clue.catIndex}"
                data-clue="${clue.clueIndex}"
                ${clue.used || (!isHost && !hasControl) ? 'disabled' : ''}
              >
                ${clue.used ? '' : `$${clue.value}`}
              </button>`
              )
              .join('')}
          </div>`
          )
          .join('')}
      </div>
    </main>
  `;
}

function renderClueStage(g) {
  const clue = g.activeClue;
  const me = g.players.find((p) => p.id === localState.playerId);
  const isSpectator = me?.isSpectator;
  const isMyTurnToAnswer = g.state === STATES.PHRASING_ANSWER && g.activeBuzzer?.playerId === localState.playerId;
  const activePlayer = g.players.find((p) => p.id === g.activeBuzzer?.playerId);
  const ddPlayer = g.players.find((p) => p.id === g.dailyDouble?.playerId);

  return `
    <main class="container-main">
      ${renderTelemetryHUD(g)}

      <section class="clue-stage glass-card panel-pad">
        <div class="clue-stage-header">
          <span class="round-pill">${escapeHtml(clue.category)}</span>
          <span class="value-badge font-display">${clue.isDailyDouble ? '⭐ DAILY DOUBLE' : formatMoney(clue.value)}</span>
        </div>

        ${
          g.state === STATES.DAILY_DOUBLE
            ? `
          <div class="daily-double-box">
            <h2 class="hero-title font-display">DAILY DOUBLE!</h2>
            <p class="muted-copy"><strong>${escapeHtml(ddPlayer?.name)}</strong> sets the wager ($5 to ${formatMoney(g.dailyDouble.maxWager)}).</p>
            ${
              g.dailyDouble.playerId === localState.playerId
                ? `
              <div class="wager-controls">
                <input id="dd-wager-input" type="number" class="text-input font-mono" min="5" max="${g.dailyDouble.maxWager}" value="${localState.wagerInput}" />
                <div class="quick-wagers">
                  <button class="btn-ghost sm-btn" data-action="set-wager" data-val="500">$500</button>
                  <button class="btn-ghost sm-btn" data-action="set-wager" data-val="${Math.max(5, Math.floor(g.dailyDouble.maxWager / 2))}">Half</button>
                  <button class="btn-ghost sm-btn" data-action="set-wager" data-val="${g.dailyDouble.maxWager}">True Daily Double (${formatMoney(g.dailyDouble.maxWager)})</button>
                </div>
                <button class="btn-primary full-width" data-action="submit-dd-wager">Lock In Wager</button>
              </div>
            `
                : `<p class="muted-copy">Waiting for ${escapeHtml(ddPlayer?.name)} to wager...</p>`
            }
          </div>
        `
            : `
          <div class="clue-text font-display">${escapeHtml(clue.clue)}</div>
        `
        }

        ${
          g.lastResult && g.state === STATES.BUZZ_OPEN
            ? `<div class="rebound-banner">Rebound! ${escapeHtml(g.lastResult.playerName)} missed (${escapeHtml(g.lastResult.reason)}). Buzzers open!</div>`
            : ''
        }

        ${
          g.state === STATES.CLUE_REVEAL || g.state === STATES.BUZZ_OPEN
            ? `
          <div class="thumb-zone">
            ${localState.lockoutBanner ? `<div class="lockout-alert">${escapeHtml(localState.lockoutBanner)}</div>` : ''}
            ${
              !isSpectator
                ? `
              <button
                class="buzzer-btn full-width ${localState.lockoutBanner ? 'locked' : g.state === STATES.BUZZ_OPEN ? 'open' : 'waiting'}"
                data-action="buzz"
                ${clue.attemptedPlayerIds.includes(localState.playerId) ? 'disabled' : ''}
              >
                ${
                  clue.attemptedPlayerIds.includes(localState.playerId)
                    ? 'ALREADY ATTEMPTED'
                    : localState.lockoutBanner
                      ? 'LOCKED OUT (250ms)'
                      : g.state === STATES.BUZZ_OPEN
                        ? '⚡ BUZZ IN NOW! (SPACE)'
                        : 'READ CLUE... WAIT FOR GREEN'
                }
              </button>
            `
                : `<div class="muted-copy">Spectator Mode — watching buzzers live</div>`
            }
          </div>
        `
            : ''
        }

        ${
          g.state === STATES.PHRASING_ANSWER
            ? `
          <div class="thumb-zone">
            <div class="buzzer-winner-banner">
              ${activePlayer?.avatar.emoji || '⚡'} <strong>${escapeHtml(activePlayer?.name)}</strong> buzzed in
              ${g.activeBuzzer.buzzTimeMs ? `<span class="font-mono">(${g.activeBuzzer.buzzTimeMs}ms)</span>` : ''}
            </div>

            ${
              isMyTurnToAnswer
                ? `
              <div class="phrasing-box">
                <span class="field-label">1. Select Phrasing (${g.config.phrasingMode === PHRASING_MODES.STRICT ? 'Strict Mode' : 'Assisted +20% Bonus'})</span>
                <div class="phrasing-grid">
                  ${PHRASING_OPTIONS.map(
                    (opt, idx) => `
                    <button class="phrasing-pill ${localState.selectedPhrasing === opt ? 'active' : ''}" data-action="pick-phrasing" data-phrasing="${opt}">
                      <span class="hotkey">${idx + 1}</span> ${opt}...
                    </button>`
                  ).join('')}
                </div>

                <span class="field-label" style="margin-top:12px;">2. Pick or Type Your Answer</span>
                ${
                  clue.choices
                    ? `
                  <div class="choices-grid">
                    ${clue.choices
                      .map(
                        (ch) => `<button class="btn-ghost choice-btn" data-action="submit-choice" data-choice="${escapeHtml(ch)}">${escapeHtml(localState.selectedPhrasing)} ${escapeHtml(ch)}?</button>`
                      )
                      .join('')}
                  </div>
                `
                    : ''
                }
                <div class="inline-row" style="margin-top:10px;">
                  <input id="answer-input" class="text-input" placeholder="Or type exact answer..." value="${escapeHtml(localState.answerInput)}" />
                  <button class="btn-primary sm-btn" data-action="submit-typed-answer">Submit</button>
                </div>
              </div>
            `
                : `<p class="muted-copy">Waiting for ${escapeHtml(activePlayer?.name)} to phrase their response...</p>`
            }
          </div>
        `
            : ''
        }

        ${
          g.state === STATES.RESULT && g.lastResult
            ? `
          <div class="result-card elevated-card ${g.lastResult.isCorrect ? 'res-correct' : 'res-wrong'}">
            <div class="result-headline font-display">
              ${g.lastResult.isCorrect ? '✅ ' : '❌ '}${escapeHtml(g.lastResult.playerName)}: ${escapeHtml(g.lastResult.reason)}
              ${g.lastResult.delta ? `(${g.lastResult.delta > 0 ? '+' : ''}${formatMoney(g.lastResult.delta)})` : ''}
            </div>
            <div class="correct-reveal">Correct Response: <strong>${escapeHtml(g.lastResult.correctAnswer)}</strong></div>
            <button class="btn-primary full-width" style="margin-top:14px;" data-action="advance-result">Back to Board</button>
          </div>
        `
            : ''
        }
      </section>
    </main>
  `;
}

function renderFinalJeopardy(g) {
  const fj = g.finalJeopardy;
  const me = g.players.find((p) => p.id === localState.playerId);
  const eligible = fj.eligiblePlayerIds.includes(localState.playerId);
  const hasWagered = fj.wageredPlayerIds.includes(localState.playerId);
  const hasAnswered = fj.answeredPlayerIds.includes(localState.playerId);

  return `
    <main class="container-main">
      ${renderTelemetryHUD(g)}
      <section class="clue-stage glass-card panel-pad">
        <div class="eyebrow">FINAL JEOPARDY</div>
        <h2 class="hero-title font-display">${escapeHtml(fj.category)}</h2>

        ${
          g.state === STATES.FINAL_JEOPARDY_WAGER
            ? eligible && !hasWagered
              ? `
            <p class="muted-copy">Lock in your secret wager ($0 to ${formatMoney(me?.score || 0)}).</p>
            <div class="wager-controls">
              <input id="final-wager-input" type="number" class="text-input font-mono" min="0" max="${me?.score || 0}" value="${localState.finalWagerInput}" />
              <button class="btn-primary full-width" data-action="submit-final-wager">Lock Final Wager</button>
            </div>
          `
              : `<p class="muted-copy">${eligible ? 'Wager locked! Waiting for other finalists...' : 'You are watching Final Jeopardy from the audience.'}</p>`
            : ''
        }

        ${
          g.state === STATES.FINAL_JEOPARDY_ANSWER
            ? `
          <div class="clue-text font-display">${escapeHtml(fj.clue)}</div>
          ${
            eligible && !hasAnswered
              ? `
            <div class="phrasing-box">
              <div class="phrasing-grid">
                ${PHRASING_OPTIONS.map(
                  (opt) => `<button class="phrasing-pill ${localState.selectedPhrasing === opt ? 'active' : ''}" data-action="pick-phrasing" data-phrasing="${opt}">${opt}...</button>`
                ).join('')}
              </div>
              <div class="inline-row" style="margin-top:12px;">
                <input id="final-answer-input" class="text-input" placeholder="Type your Final Jeopardy response..." value="${escapeHtml(localState.answerInput)}" />
                <button class="btn-primary sm-btn" data-action="submit-final-answer">Lock Answer</button>
              </div>
            </div>
          `
              : `<p class="muted-copy">Answer locked! Waiting for other finalists...</p>`
          }
        `
            : ''
        }

        ${
          g.state === STATES.FINAL_JEOPARDY_REVEAL
            ? `
          <div class="correct-reveal" style="margin-bottom:16px;">Correct Response: <strong>${escapeHtml(fj.correctAnswer)}</strong></div>
          <div class="player-list">
            ${fj.results
              .map(
                (r) => `
              <div class="player-row elevated-card">
                <div>
                  <strong>${r.avatar.emoji} ${escapeHtml(r.playerName)}</strong>
                  <div class="player-meta">${escapeHtml(r.phrasing)} ${escapeHtml(r.answerText)} · Wager: ${formatMoney(r.wager)}</div>
                </div>
                <strong class="font-display ${r.isCorrect ? 'pos' : 'neg'}">${r.delta >= 0 ? '+' : ''}${formatMoney(r.delta)} → ${formatMoney(r.finalScore)}</strong>
              </div>`
              )
              .join('')}
          </div>
          <button class="btn-primary full-width" style="margin-top:18px;" data-action="finish-podium">Reveal Podium 🏆</button>
        `
            : ''
        }
      </section>
    </main>
  `;
}

function renderPodium(g) {
  const ranked = [...g.players.filter((p) => !p.isSpectator)].sort((a, b) => b.score - a.score);
  const winner = ranked[0];
  return `
    <main class="container-main">
      <section class="clue-stage glass-card panel-pad" style="text-align:center;">
        <div class="eyebrow">CHAMPION PODIUM</div>
        <div style="font-size:4rem;margin:8px 0;">${winner?.avatar.emote || '🏆'}</div>
        <h1 class="hero-title font-display">${escapeHtml(winner?.name || 'Champion')} Wins!</h1>
        <p class="muted-copy">Final Score: <strong>${formatMoney(winner?.score || 0)}</strong></p>

        <div class="player-list" style="margin:20px 0;text-align:left;">
          ${ranked
            .map(
              (p, idx) => `
            <div class="player-row elevated-card">
              <div>
                <strong>#${idx + 1} ${p.avatar.emoji} ${escapeHtml(p.name)}</strong>
                <div class="player-meta">Accuracy: ${p.accuracyPct}% · Best Streak: ${p.bestStreak} · Avg Buzz: ${p.avgBuzzMs ?? '--'}ms</div>
              </div>
              <strong class="font-display">${formatMoney(p.score)}</strong>
            </div>`
            )
            .join('')}
        </div>

        ${
          g.hostId === localState.playerId
            ? `<button class="btn-primary full-width" data-action="start-game">Play Rematch</button>`
            : `<p class="muted-copy">Waiting for host to start a rematch...</p>`
        }
      </section>
    </main>
  `;
}

function renderDailyDropModal() {
  if (!localState.showDailyDrop || !localState.dailyDrop) return '';
  const done = localState.dailyIndex >= localState.dailyDrop.clues.length;
  const clue = localState.dailyDrop.clues[localState.dailyIndex];

  return `
    <div class="modal-backdrop">
      <div class="modal-card elevated-card panel-pad">
        <div class="top-bar-left" style="justify-content:space-between;width:100%;margin-bottom:12px;">
          <span class="round-pill">DAILY JEOPARDY DROP · ${escapeHtml(localState.dailyDrop.date)}</span>
          <button class="btn-ghost sm-btn" data-action="close-daily-drop">Close</button>
        </div>

        ${
          done
            ? `
          <h2 class="hero-title font-display">Daily Drop Complete!</h2>
          <p class="muted-copy">Total Score: <strong>${formatMoney(localState.dailyScore)}</strong></p>
          <div style="font-size:2rem;margin:14px 0;">
            ${localState.dailyResults.map((r) => (r.correct && r.phrasingCorrect ? '🟦' : r.correct ? '🟨' : '⬛')).join('')}
          </div>
          <button class="btn-primary full-width" data-action="share-daily">Copy Spoiler-Free Scorecard</button>
        `
            : `
          <div class="player-meta">Clue ${localState.dailyIndex + 1} of 6 · ${escapeHtml(clue.category)} · ${formatMoney(clue.value)}</div>
          <div class="clue-text font-display" style="font-size:1.3rem;margin:14px 0;">${escapeHtml(clue.clue)}</div>
          <div class="phrasing-grid">
            ${PHRASING_OPTIONS.map(
              (opt) => `<button class="phrasing-pill ${localState.dailyPhrasing === opt ? 'active' : ''}" data-action="pick-daily-phrasing" data-phrasing="${opt}">${opt}...</button>`
            ).join('')}
          </div>
          <div class="choices-grid" style="margin-top:12px;">
            ${(clue.choices || [])
              .map(
                (ch) => `<button class="btn-ghost choice-btn" data-action="submit-daily-choice" data-choice="${escapeHtml(ch)}">${escapeHtml(localState.dailyPhrasing)} ${escapeHtml(ch)}?</button>`
              )
              .join('')}
          </div>
        `
        }
      </div>
    </div>
  `;
}

function render() {
  const g = localState.game;
  let bodyHtml = '';
  if (!g) {
    bodyHtml = renderLanding();
  } else if (g.state === STATES.LOBBY) {
    bodyHtml = renderRoomLobby(g);
  } else if (g.state === STATES.BOARD) {
    bodyHtml = renderBoard(g);
  } else if (
    [STATES.CLUE_REVEAL, STATES.BUZZ_OPEN, STATES.PHRASING_ANSWER, STATES.DAILY_DOUBLE, STATES.RESULT].includes(
      g.state
    )
  ) {
    bodyHtml = renderClueStage(g);
  } else if (
    [STATES.FINAL_JEOPARDY_WAGER, STATES.FINAL_JEOPARDY_ANSWER, STATES.FINAL_JEOPARDY_REVEAL].includes(g.state)
  ) {
    bodyHtml = renderFinalJeopardy(g);
  } else if (g.state === STATES.PODIUM) {
    bodyHtml = renderPodium(g);
  }

  appEl.innerHTML = `${renderHeader()}${bodyHtml}${renderDailyDropModal()}`;
}

// Delegated click & input handlers
appEl.addEventListener('input', (e) => {
  const id = e.target.id;
  if (id === 'player-name') {
    localState.playerName = e.target.value;
    localStorage.setItem('jeopardy_name', e.target.value);
  } else if (id === 'join-code') {
    localState.joinCode = e.target.value.toUpperCase();
  } else if (id === 'answer-input' || id === 'final-answer-input') {
    localState.answerInput = e.target.value;
  } else if (id === 'dd-wager-input') {
    localState.wagerInput = Number(e.target.value);
  } else if (id === 'final-wager-input') {
    localState.finalWagerInput = Number(e.target.value);
  }
});

appEl.addEventListener('change', (e) => {
  const id = e.target.id;
  if (id === 'spectator-toggle') {
    localState.isSpectator = e.target.checked;
  } else if (id === 'phrasing-mode-select') {
    wsClient.send({ type: 'UPDATE_CONFIG', config: { phrasingMode: e.target.value } });
  } else if (id === 'friendly-final-toggle') {
    wsClient.send({ type: 'UPDATE_CONFIG', config: { friendlyFinalMode: e.target.checked } });
  } else if (id === 'easy-timers-toggle') {
    wsClient.send({ type: 'UPDATE_CONFIG', config: { easyTimers: e.target.checked } });
  }
});

appEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  sound.unlock();
  const action = btn.dataset.action;

  switch (action) {
    case 'set-theme':
      setTheme(btn.dataset.theme);
      break;
    case 'toggle-mute':
      localState.muted = sound.toggleMute();
      render();
      break;
    case 'pick-avatar':
      localState.avatarId = btn.dataset.avatar;
      localStorage.setItem('jeopardy_avatar', localState.avatarId);
      render();
      break;
    case 'create-room':
      wsClient.send({
        type: 'CREATE_ROOM',
        name: localState.playerName.trim() || 'Host',
        avatarId: localState.avatarId,
      });
      break;
    case 'join-room':
      if (!localState.joinCode.trim()) return showToast('Enter a 4-letter Room Code first.', 'warn');
      wsClient.send({
        type: 'JOIN_ROOM',
        roomCode: localState.joinCode.trim(),
        name: localState.playerName.trim() || 'Player',
        avatarId: localState.avatarId,
        isSpectator: localState.isSpectator,
      });
      break;
    case 'copy-invite':
      navigator.clipboard?.writeText(btn.dataset.url).then(() => showToast('Invite link copied!', 'success'));
      break;
    case 'add-bot':
      wsClient.send({ type: 'ADD_BOT', personaId: btn.dataset.persona });
      break;
    case 'remove-bot':
      wsClient.send({ type: 'REMOVE_BOT', botId: btn.dataset.bot });
      break;
    case 'save-brand': {
      const val = document.getElementById('brand-title-input')?.value?.trim();
      if (val) wsClient.send({ type: 'UPDATE_CONFIG', config: { brandTitle: val } });
      showToast('Room branding updated!', 'success');
      break;
    }
    case 'import-csv': {
      const csvText = document.getElementById('csv-pack-input')?.value?.trim();
      if (!csvText) return showToast('Paste a CSV trivia pack first.', 'warn');
      wsClient.send({ type: 'IMPORT_CSV_PACK', csvText, title: 'Custom Host Pro Pack' });
      break;
    }
    case 'start-game':
      wsClient.send({ type: 'START_GAME' });
      break;
    case 'select-clue':
      wsClient.send({
        type: 'SELECT_CLUE',
        catIndex: Number(btn.dataset.cat),
        clueIndex: Number(btn.dataset.clue),
      });
      break;
    case 'set-wager':
      localState.wagerInput = Number(btn.dataset.val);
      render();
      break;
    case 'submit-dd-wager':
      wsClient.send({ type: 'SUBMIT_DD_WAGER', wager: localState.wagerInput });
      break;
    case 'buzz':
      wsClient.send({ type: 'BUZZ' });
      break;
    case 'pick-phrasing':
      localState.selectedPhrasing = btn.dataset.phrasing;
      render();
      break;
    case 'submit-choice':
      wsClient.send({
        type: 'SUBMIT_ANSWER',
        phrasing: localState.selectedPhrasing,
        answerText: btn.dataset.choice,
      });
      break;
    case 'submit-typed-answer':
      wsClient.send({
        type: 'SUBMIT_ANSWER',
        phrasing: localState.selectedPhrasing,
        answerText: localState.answerInput,
      });
      break;
    case 'advance-result':
      wsClient.send({ type: 'ADVANCE_RESULT' });
      break;
    case 'skip-round':
      wsClient.send({ type: 'SKIP_ROUND' });
      break;
    case 'submit-final-wager':
      wsClient.send({ type: 'SUBMIT_FINAL_WAGER', wager: localState.finalWagerInput });
      break;
    case 'submit-final-answer':
      wsClient.send({
        type: 'SUBMIT_FINAL_ANSWER',
        phrasing: localState.selectedPhrasing,
        answerText: localState.answerInput,
      });
      break;
    case 'finish-podium':
      wsClient.send({ type: 'FINISH_PODIUM' });
      break;
    case 'send-emote':
      wsClient.send({ type: 'SEND_EMOTE', emote: btn.dataset.emote });
      break;
    case 'open-daily-drop':
      openDailyDrop();
      break;
    case 'close-daily-drop':
      localState.showDailyDrop = false;
      render();
      break;
    case 'pick-daily-phrasing':
      localState.dailyPhrasing = btn.dataset.phrasing;
      render();
      break;
    case 'submit-daily-choice':
      submitDailyDropAnswer(btn.dataset.choice);
      break;
    case 'share-daily':
      shareDailyScorecard();
      break;
  }
});

render();
