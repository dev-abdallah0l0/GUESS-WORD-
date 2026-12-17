

# Guess Word

A six-letter word game by Abdallah. Find the hidden English word in six tries, then start another round without reloading.

[Play Guess Word](https://dev-abdallah0l0.github.io/GUESS-WORD-/)

![Guess Word showing a round in progress with marked tiles, an on-screen keyboard, and a rules panel](screenshot.webp)

## How to play

- Type, paste, or tap the on-screen keyboard, then check your guess. Complete six-letter guesses are scored even if they are outside the answer list.
- **✓** means the letter is in the correct spot, **~** means it belongs elsewhere, and **×** means there is no match left for that letter. Repeated letters are scored only as often as they appear in the answer.
- You have two hints per round. A hint fills an empty tile in the current guess.
- Copy a spoiler-free grid after the round. Wins, streaks, and guess distribution are stored in your browser.

## Run and test

Open `index.html` in a browser, or serve the repository root with a static web server. No install, account, or build step is needed to play. Run `npm test` with Node.js 20 or newer; the tests use Node's built-in test runner.

`game.js` contains the pure game rules. `main.js` connects those rules to the board, keyboard, and local browser stats. `words.js` contains 285 common answers and 15,232 accepted guesses; it ships with the game, so no dictionary request or API key is needed.

## Word-list credit

Accepted guesses are the six-letter ASCII subset of ENABLE (Enhanced North American Benchmark LExicon), compiled by Alan Beale, M. Cooper, and contributors and released into the public domain. The answer set is selected from the same list. See the [ENABLE release notice](https://github.com/BartMassey/wordlists/blob/main/README-enable2k.txt) and the [source snapshot](https://github.com/dolph/dictionary/blob/233d25a56b9ac8bef906916ccf091a976995cce0/enable1.txt).
