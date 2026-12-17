'use strict';

const GuessWord = (() => {
  const SIZE = 6;
  const TRIES = 6;
  const isWord = value => typeof value === 'string' && /^[A-Z]{6}$/.test(value);

  function evaluateGuess(guess, answer) {
    if (!isWord(guess) || !isWord(answer)) throw new RangeError('Expected two six-letter words');
    const marks = Array(SIZE).fill('absent');
    const unused = new Map();
    for (let i = 0; i < SIZE; i++) {
      if (guess[i] === answer[i]) marks[i] = 'correct';
      else unused.set(answer[i], (unused.get(answer[i]) || 0) + 1);
    }
    for (let i = 0; i < SIZE; i++) {
      if (marks[i] === 'correct') continue;
      const count = unused.get(guess[i]) || 0;
      if (count) {
        marks[i] = 'present';
        unused.set(guess[i], count - 1);
      }
    }
    return marks;
  }

  function pickWord(words, previous, random = Math.random) {
    const candidates = [...new Set(words.filter(isWord))];
    if (candidates.length === 0) throw new RangeError('No valid answers');
    const available = candidates.length > 1 ? candidates.filter(word => word !== previous) : candidates;
    const value = random();
    const index = Number.isFinite(value) ? Math.max(0, Math.min(available.length - 1, Math.floor(value * available.length))) : 0;
    return available[index];
  }

  function validateGuess(guess, dictionary) {
    if (!isWord(guess)) return 'Enter all six letters.';
    return '';
  }

  const emptyDraft = () => Array(SIZE).fill('');
  const newRound = answer => ({ answer, draft: emptyDraft(), rows: [], hints: 2, outcome: 'playing' });

  function submitGuess(round, dictionary) {
    if (round.outcome !== 'playing' || round.rows.length >= TRIES) return { round, error: '' };
    const guess = round.draft.join('');
    const error = validateGuess(guess, dictionary);
    if (error) return { round, error };
    const rows = [...round.rows, { guess, marks: evaluateGuess(guess, round.answer) }];
    const outcome = guess === round.answer ? 'won' : rows.length === TRIES ? 'lost' : 'playing';
    return { round: { ...round, draft: emptyDraft(), rows, outcome }, error: '' };
  }

  function revealHint(round, random = Math.random) {
    const empty = round.draft.flatMap((letter, index) => letter ? [] : [index]);
    if (round.outcome !== 'playing' || round.hints <= 0 || empty.length === 0) return round;
    const draft = [...round.draft];
    const value = random();
    const choice = Number.isFinite(value) ? Math.max(0, Math.min(empty.length - 1, Math.floor(value * empty.length))) : 0;
    const index = empty[choice];
    draft[index] = round.answer[index];
    return { ...round, draft, hints: round.hints - 1 };
  }

  const emptyStats = () => ({ played: 0, wins: 0, streak: 0, best: 0, distribution: Array(TRIES).fill(0) });

  function recordResult(stats, won, tries) {
    if (!Number.isInteger(tries) || tries < 1 || tries > TRIES) throw new RangeError('Invalid guess count');
    const streak = won ? stats.streak + 1 : 0;
    return {
      played: stats.played + 1,
      wins: stats.wins + Number(won),
      streak,
      best: Math.max(streak, stats.best),
      distribution: stats.distribution.map((count, i) => count + Number(won && i === tries - 1))
    };
  }

  function shareResult(rows, won, hintsUsed, url) {
    const marks = { correct: '🟩', present: '🟨', absent: '⬛' };
    const title = `Guess Word ${won ? rows.length : 'X'}/${TRIES} · ${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'}`;
    return [title, ...rows.map(row => row.marks.map(mark => marks[mark]).join('')), url].join('\n');
  }

  return { SIZE, TRIES, evaluateGuess, pickWord, validateGuess, newRound, submitGuess, revealHint, emptyStats, recordResult, shareResult };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = GuessWord;
