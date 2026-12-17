'use strict';

(() => {
  const { SIZE, TRIES, pickWord, newRound, submitGuess, revealHint, emptyStats, recordResult, shareResult } = GuessWord;
  const dictionary = new Set(GUESS_WORDS);
  const answers = ANSWER_WORDS.filter(word => dictionary.has(word));
  const byId = id => document.getElementById(id);
  const board = byId('board');
  const keyboard = byId('keyboard');
  const marks = { correct: ['✓', 'correct spot'], present: ['~', 'wrong spot'], absent: ['×', 'no match left'] };
  const rank = { absent: 1, present: 2, correct: 3 };
  const STORAGE_KEY = 'guess-word-stats-v1';
  const keyButtons = new Map();
  let stats = loadStats();
  let round;
  let rows = [];
  let focusIndex = 0;

  function loadStats() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      const integer = n => Number.isSafeInteger(n) && n >= 0;
      const valid = saved && ['played', 'wins', 'streak', 'best'].every(key => integer(saved[key])) &&
        saved.wins <= saved.played && saved.streak <= saved.best && saved.best <= saved.wins &&
        Array.isArray(saved.distribution) && saved.distribution.length === TRIES &&
        saved.distribution.every(integer) && saved.distribution.reduce((sum, count) => sum + count, 0) === saved.wins;
      if (valid) return saved;
    } catch { /* Play still works without storage. */ }
    return emptyStats();
  }

  function message(text, state = '') {
    const node = byId('message');
    node.className = state ? `message ${state}` : 'message';
    if (node.textContent !== text) node.textContent = text;
  }

  function buildBoard() {
    rows = Array.from({ length: TRIES }, (_, rowIndex) => {
      const row = document.createElement('li');
      row.className = 'guess-row';
      row.setAttribute('aria-label', `Guess ${rowIndex + 1}`);
      return { row, cells: Array.from({ length: SIZE }, (_, index) => {
        const tile = document.createElement('div');
        const input = document.createElement('input');
        const value = document.createElement('span');
        const mark = document.createElement('span');
        tile.className = 'tile';
        input.type = 'text';
        input.inputMode = 'none';
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.dataset.index = index;
        input.setAttribute('aria-label', `Guess ${rowIndex + 1}, letter ${index + 1}`);
        mark.className = 'tile-mark';
        mark.setAttribute('aria-hidden', 'true');
        tile.append(input, value, mark);
        row.append(tile);
        return { tile, input, value, mark };
      }) };
    });
    board.replaceChildren(...rows.map(({ row }) => row));
  }

  function buildKeyboard() {
    for (const letters of ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM⌫']) {
      const row = document.createElement('div');
      row.className = 'key-row';
      for (const key of letters) {
        const button = document.createElement('button');
        button.className = key === '⌫' ? 'key erase' : 'key';
        button.type = 'button';
        button.dataset.key = key;
        if (key === '⌫') button.setAttribute('aria-label', 'Delete letter');
        button.textContent = key;
        keyButtons.set(key, button);
        row.append(button);
      }
      keyboard.append(row);
    }
  }

  function renderBoard() {
    const playing = round.outcome === 'playing';
    rows.forEach(({ row, cells }, rowIndex) => {
      const submitted = round.rows[rowIndex];
      const active = playing && rowIndex === round.rows.length;
      row.classList.toggle('is-active', active);
      cells.forEach(({ tile, input, value, mark }, index) => {
        const state = submitted?.marks[index];
        input.disabled = !active;
        input.hidden = !active;
        if (active && input.value !== round.draft[index]) input.value = round.draft[index];
        if (state) {
          tile.dataset.state = state;
          value.textContent = submitted.guess[index];
          const label = document.createElement('span');
          label.textContent = `, ${marks[state][1]}`;
          label.className = 'sr-only';
          value.append(label);
          mark.textContent = marks[state][0];
        } else {
          delete tile.dataset.state;
          value.textContent = '';
          mark.textContent = '';
        }
      });
    });
    byId('attempt').textContent = playing ? `TRY ${round.rows.length + 1} OF ${TRIES}` : round.outcome === 'won' ? 'SOLVED' : 'ROUND OVER';
    byId('hint-count').textContent = `(${round.hints})`;
    byId('hint').disabled = !playing || round.hints === 0 || round.draft.every(Boolean);
    byId('hint').hidden = byId('check').hidden = !playing;
    byId('again').hidden = byId('share').hidden = playing;
  }

  function renderKeyboard() {
    const known = new Map();
    for (const { guess, marks: states } of round.rows) {
      [...guess].forEach((letter, i) => {
        if (!known.has(letter) || rank[states[i]] > rank[known.get(letter)]) known.set(letter, states[i]);
      });
    }
    for (const [key, button] of keyButtons) {
      const state = known.get(key);
      button.disabled = round.outcome !== 'playing';
      if (key === '⌫') continue;
      button.textContent = key;
      if (state) {
        button.dataset.state = state;
        const symbol = document.createElement('span');
        symbol.className = 'key-symbol';
        symbol.setAttribute('aria-hidden', 'true');
        symbol.textContent = marks[state][0];
        const content = document.createElement('span');
        content.append(key, symbol);
        button.replaceChildren(content);
        button.setAttribute('aria-label', `${key}, ${marks[state][1]}`);
      } else {
        delete button.dataset.state;
        button.removeAttribute('aria-label');
      }
    }
  }

  function renderStats() {
    byId('played').textContent = stats.played;
    byId('win-rate').textContent = `${stats.played ? Math.round(100 * stats.wins / stats.played) : 0}%`;
    byId('streak').textContent = stats.streak;
    byId('best').textContent = stats.best;
    byId('bars').replaceChildren(...stats.distribution.map((count, i) => {
      const row = document.createElement('li');
      const bar = document.createElement('meter');
      bar.max = Math.max(1, ...stats.distribution);
      bar.value = count;
      bar.setAttribute('aria-label', `Wins in ${i + 1} ${i === 0 ? 'guess' : 'guesses'}`);
      row.append(`${i + 1}`, bar, `${count}`);
      return row;
    }));
  }

  function focusCell(index) {
    focusIndex = Math.max(0, Math.min(SIZE - 1, index));
    const input = rows[round.rows.length]?.cells[focusIndex].input;
    input?.focus({ preventScroll: true });
    input?.select();
  }

  function start(shouldFocus = false) {
    round = newRound(pickWord(answers, round?.answer));
    focusIndex = 0;
    byId('share-text').hidden = true;
    renderBoard();
    renderKeyboard();
    renderStats();
    message('Type or tap a letter to start.');
    if (shouldFocus) focusCell(0);
  }

  function put(text, index, shouldFocus = true) {
    if (round.outcome !== 'playing') return;
    const letters = text.toUpperCase().replace(/[^A-Z]/g, '').slice(0, SIZE);
    if (!letters) return;
    const start = letters.length === SIZE ? 0 : index;
    [...letters].slice(0, SIZE - start).forEach((letter, i) => { round.draft[start + i] = letter; });
    focusIndex = Math.min(SIZE - 1, start + letters.length);
    renderBoard();
    message('');
    if (shouldFocus) focusCell(focusIndex);
  }

  function erase(shouldFocus = true) {
    if (round.outcome !== 'playing') return;
    if (!round.draft[focusIndex] && focusIndex > 0) focusIndex--;
    round.draft[focusIndex] = '';
    renderBoard();
    message('');
    if (shouldFocus) focusCell(focusIndex);
  }

  function check() {
    const { round: next, error } = submitGuess(round, dictionary);
    if (error) {
      message(error, 'error');
      board.classList.remove('shake');
      void board.offsetWidth;
      board.classList.add('shake');
      const empty = round.draft.indexOf('');
      focusCell(empty < 0 ? 0 : empty);
      return;
    }
    if (next === round) return;
    round = next;
    renderBoard();
    renderKeyboard();
    if (round.outcome === 'playing') {
      const summary = round.rows.at(-1).marks.map((mark, i) => `${i + 1}: ${marks[mark][1]}`).join(', ');
      message('Guess checked. Next row is ready.');
      byId('message').append(Object.assign(document.createElement('span'), { className: 'sr-only', textContent: ` ${summary}.` }));
      focusCell(0);
      return;
    }
    const won = round.outcome === 'won';
    stats = recordResult(stats, won, round.rows.length);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); } catch { /* Keep stats for this session. */ }
    renderStats();
    message(won ? `You got ${round.answer} in ${round.rows.length} ${round.rows.length === 1 ? 'try' : 'tries'}!` : `The word was ${round.answer}. Try another round?`, won ? 'win' : '');
    byId('again').focus({ preventScroll: true });
  }

  byId('hint').addEventListener('click', () => {
    const next = revealHint(round);
    if (next === round) return;
    const revealed = next.draft.findIndex((letter, i) => letter !== round.draft[i]);
    round = next;
    renderBoard();
    message(`Hint: letter ${revealed + 1} is ${round.draft[revealed]}.`);
    const empty = round.draft.indexOf('');
    focusCell(empty < 0 ? revealed : empty);
  });
  byId('check').addEventListener('click', check);
  byId('again').addEventListener('click', () => start(true));
  byId('share').addEventListener('click', async () => {
    const sharedRound = round;
    const field = byId('share-text');
    const text = shareResult(sharedRound.rows, sharedRound.outcome === 'won', 2 - sharedRound.hints, location.origin + location.pathname);
    try {
      await navigator.clipboard.writeText(text);
      if (round === sharedRound) message('Result copied.');
    } catch {
      if (round !== sharedRound) return;
      field.value = text;
      field.hidden = false;
      field.focus();
      field.select();
      message('Select and copy your result.');
    }
  });

  keyboard.addEventListener('click', event => {
    const key = event.target.closest('button[data-key]')?.dataset.key;
    if (!key) return;
    if (key === '⌫') erase(false);
    else put(key, focusIndex, false);
  });
  board.addEventListener('focusin', event => {
    if (event.target.matches('input')) focusIndex = Number(event.target.dataset.index);
  });
  board.addEventListener('input', event => {
    if (!event.target.matches('input') || event.isComposing) return;
    const input = event.target;
    const index = Number(input.dataset.index);
    if (!input.value) { round.draft[index] = ''; renderBoard(); }
    else if (/[a-z]/i.test(input.value)) put(input.value.slice(-SIZE), index);
    else input.value = round.draft[index];
  });
  document.addEventListener('keydown', event => {
    if (round.outcome !== 'playing' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    const inBoard = board.contains(event.target);
    if (event.key === 'Enter' && (inBoard || event.target === document.body)) { event.preventDefault(); check(); }
    else if (event.key === 'Backspace') { event.preventDefault(); erase(inBoard); }
    else if (inBoard && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      focusCell(focusIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    } else if (/^[a-z]$/i.test(event.key)) { event.preventDefault(); put(event.key, focusIndex, inBoard); }
  });
  document.addEventListener('paste', event => {
    if (round.outcome !== 'playing') return;
    const text = event.clipboardData?.getData('text').trim();
    if (!text || !/^[a-z]{1,6}$/i.test(text)) return;
    event.preventDefault();
    put(text, focusIndex);
  });

  buildBoard();
  buildKeyboard();
  start();
  document.querySelector('main').hidden = false;
})();
