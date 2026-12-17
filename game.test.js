'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const game = require('./game.js');
const dictionary = new Set(['PLANET', 'ORANGE', 'SPRING']);
const draft = (round, word) => ({ ...round, draft: [...word] });

test('exact matches take priority over repeated letters', () => {
  assert.deepEqual(game.evaluateGuess('LETTER', 'LITTLE'), ['correct','present','correct','correct','absent','absent']);
});
test('an unmatched letter is consumed at most once', () => {
  assert.deepEqual(game.evaluateGuess('BANANA', 'ANCHOR'), ['absent','present','present','absent','absent','absent']);
});
test('answers are six letters and do not repeat back to back', () => {
  assert.equal(game.pickWord(['FIVE','ORANGE','PLANET'], 'ORANGE', () => 0), 'PLANET');
  assert.throws(() => game.pickWord(['FIVE']), /No valid answers/);
});
test('short and unknown guesses leave the original round untouched', () => {
  for (const word of ['SHORT', 'QQQQQQ']) {
    const round = draft(game.newRound('PLANET'), word);
    const result = game.submitGuess(round, dictionary);
    assert.ok(result.error);
    assert.equal(result.round, round);
    assert.equal(round.rows.length, 0);
  }
});
test('hints reveal an empty tile, never spend on a full row, and stop at zero', () => {
  const round = game.newRound('PLANET');
  const full = draft(round, 'ORANGE');
  assert.equal(game.revealHint(full), full);
  const hint = game.revealHint(round, () => 0);
  assert.deepEqual(hint.draft, ['P','','','','','']);
  assert.equal(hint.hints, 1);
  const none = game.revealHint(hint, () => 0);
  assert.equal(none.hints, 0);
  assert.equal(game.revealHint(none), none);
});
test('a round can be won in six guesses and cannot be submitted again', () => {
  let round = game.newRound('PLANET');
  for (let i = 0; i < 5; i++) round = game.submitGuess(draft(round, 'SPRING'), dictionary).round;
  round = game.submitGuess(draft(round, 'PLANET'), dictionary).round;
  assert.equal(round.outcome, 'won');
  assert.equal(round.rows.length, 6);
  assert.equal(game.submitGuess(round, dictionary).round, round);
});
test('a sixth incorrect guess ends the round', () => {
  let round = game.newRound('PLANET');
  for (let i = 0; i < 6; i++) round = game.submitGuess(draft(round, 'ORANGE'), dictionary).round;
  assert.equal(round.outcome, 'lost');
  assert.equal(round.rows.length, 6);
});
test('stats count wins by guess and reset only the current streak on loss', () => {
  let stats = game.recordResult(game.emptyStats(), true, 2);
  stats = game.recordResult(stats, true, 5);
  stats = game.recordResult(stats, false, 6);
  assert.deepEqual(stats, {played:3, wins:2, streak:0, best:2, distribution:[0,1,0,0,1,0]});
});
test('sharing shows scores and tiles, not either word', () => {
  const row = {guess:'ORANGE', marks:game.evaluateGuess('ORANGE','PLANET')};
  const output = game.shareResult([row], false, 1, 'https://example.com/');
  assert.match(output, /Guess Word X\/6 · 1 hint/);
  assert.doesNotMatch(output, /ORANGE|PLANET/);
});
test('the shipped dictionary and answer list are unique valid six-letter lists', () => {
  const source = fs.readFileSync(path.join(__dirname, 'words.js'), 'utf8');
  const lists = vm.runInNewContext(source + '\n({ answers: ANSWER_WORDS, guesses: GUESS_WORDS });');
  const guesses = new Set(lists.guesses);
  assert.ok(lists.answers.length >= 100 && lists.answers.length <= 300);
  assert.ok(guesses.size >= 3000);
  assert.equal(guesses.size, lists.guesses.length);
  assert.equal(new Set(lists.answers).size, lists.answers.length);
  assert.ok(lists.guesses.every(word => /^[A-Z]{6}$/.test(word)));
  assert.ok(lists.answers.every(word => guesses.has(word)));
});
